import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrowserProvider,
  Contract,
  ContractEventPayload,
  EventLog,
  isAddress,
  JsonRpcProvider,
} from 'ethers';
import {
  CONTRACT_ABI,
  CONTRACT_ADDRESS,
  HARDHAT_CHAIN_ID_DEC,
  HARDHAT_CHAIN_ID_HEX,
  HARDHAT_NETWORK_PARAMS,
  HARDHAT_RPC_URL,
} from '../config/contract';
import {
  ActiveVoteState,
  AppMode,
  Candidate,
  ToastMessage,
  ToastVariant,
  VoteEventLog,
} from '../types/voting';
import {
  formatEthBalance,
  getCandidateProfile,
  shortenAddress,
  shortenTxHash,
} from '../utils/format';
import { parseWeb3Error } from '../utils/errorParser';
import { MOCK_WALLETS, mockBlockchain } from '../services/mockBlockchain';
import { prepareVoteTransaction } from '../utils/transaction';
export type ChainConnectionStatus =
  | 'connecting'
  | 'ready'
  | 'rpc_offline'
  | 'contract_not_deployed'
  | 'invalid_address';

export function useVotingDApp() {
  // Chế độ hoạt động: Mặc định kết nối Blockchain thật ('onchain'), hỗ trợ chuyển nhanh sang 'mock'
  const [mode, setMode] = useState<AppMode>('onchain');

  // Địa chỉ contract đang sử dụng (mặc định lấy từ src/config/contract.ts)
  const [contractAddress, setContractAddress] =
    useState<string>(CONTRACT_ADDRESS);

  // Trạng thái ví (On-chain MetaMask & Mock Wallet)
  const [account, setAccount] = useState<string | null>(null);
  const [balanceEth, setBalanceEth] = useState<string>('0.0000');
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnectingWallet, setIsConnectingWallet] = useState<boolean>(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState<boolean>(false);
  const [isManuallyDisconnected, setIsManuallyDisconnected] =
    useState<boolean>(false);
  const [mockWalletIndex, setMockWalletIndex] = useState<number>(0);

  // Dữ liệu Smart Contract & Bầu cử
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [hasCurrentWalletVoted, setHasCurrentWalletVoted] =
    useState<boolean>(false);
  const [eventLogs, setEventLogs] = useState<VoteEventLog[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [chainStatus, setChainStatus] =
    useState<ChainConnectionStatus>('connecting');

  // Trạng thái giao dịch bỏ phiếu & công tắc test chặn từ Contract
  const [activeVote, setActiveVote] = useState<ActiveVoteState>({
    phase: 'idle',
    candidateId: null,
  });
  const [unlockContractRevertTest, setUnlockContractRevertTest] =
    useState<boolean>(false);
  const [lastRevertAlert, setLastRevertAlert] = useState<string | null>(null);

  // Hệ thống thông báo Toast
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Refs tránh stale closure và chống nhân đôi sự kiện Voted
  const seenEventIdsRef = useRef<Set<string>>(new Set());
  const candidatesRef = useRef<Candidate[]>([]);
  const accountRef = useRef<string | null>(null);

  useEffect(() => {
    candidatesRef.current = candidates;
  }, [candidates]);

  useEffect(() => {
    accountRef.current = account;
  }, [account]);

  const hasMetaMask =
    typeof window !== 'undefined' && Boolean(window.ethereum);

  const isWrongNetwork = useMemo(() => {
    if (mode === 'mock') return false;
    if (!account || chainId === null) return false;
    return chainId !== HARDHAT_CHAIN_ID_DEC;
  }, [mode, account, chainId]);

  const totalVotes = useMemo(
    () => candidates.reduce((sum, item) => sum + item.voteCount, 0),
    [candidates]
  );

  // Thêm thông báo Toast tự động ẩn sau 5.5s
  const pushToast = useCallback(
    (
      variant: ToastVariant,
      title: string,
      description: string,
      txHash?: string
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const newToast: ToastMessage = {
        id,
        variant,
        title,
        description,
        txHash,
        createdAt: Date.now(),
      };
      setToasts((prev) => [newToast, ...prev].slice(0, 5));

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Khởi tạo Read Provider ưu tiên kết nối trực tiếp tới Hardhat RPC để tốc độ đọc & bắt event nhanh nhất
  const getReadProvider = useCallback(async () => {
    try {
      const rpcProvider = new JsonRpcProvider(HARDHAT_RPC_URL);
      await rpcProvider.getBlockNumber();
      return rpcProvider;
    } catch {
      if (window.ethereum) {
        const browserProvider = new BrowserProvider(window.ethereum);
        const net = await browserProvider.getNetwork();
        if (Number(net.chainId) === HARDHAT_CHAIN_ID_DEC) {
          return browserProvider;
        }
      }
      throw new Error('RPC_OFFLINE');
    }
  }, []);

  // Tải danh sách ứng viên, trạng thái ví đã vote và lịch sử sự kiện Voted
  const refreshVotingData = useCallback(
    async (options?: { silent?: boolean; targetWallet?: string | null }) => {
      const walletToCheck =
        options?.targetWallet !== undefined ? options.targetWallet : accountRef.current;

      if (!options?.silent) {
        setIsLoadingData(true);
      }

      // Luồng 1: Chế độ Demo Giả lập (Offline Mock)
      if (mode === 'mock') {
        const mockList = mockBlockchain.getCandidates();
        setCandidates(mockList);
        setEventLogs(mockBlockchain.getEventLogs());
        setHasCurrentWalletVoted(
          walletToCheck ? mockBlockchain.hasVoted(walletToCheck) : false
        );
        setChainStatus('ready');
        setIsLoadingData(false);
        return;
      }

      // Luồng 2: Chế độ On-Chain thật
      if (!isAddress(contractAddress)) {
        setChainStatus('invalid_address');
        setCandidates([]);
        setIsLoadingData(false);
        return;
      }

      try {
        const provider = await getReadProvider();
        const bytecode = await provider.getCode(contractAddress);

        if (!bytecode || bytecode === '0x') {
          setChainStatus('contract_not_deployed');
          setCandidates([]);
          setHasCurrentWalletVoted(false);
          setIsLoadingData(false);
          return;
        }

        const contract = new Contract(contractAddress, CONTRACT_ABI, provider);

        // Đọc danh sách ứng cử viên (hỗ trợ cả getAllCandidates và fallback candidatesCount)
        let parsedCandidates: Candidate[] = [];
        try {
          const rawList = await contract.getAllCandidates();
          parsedCandidates = (
            rawList as Array<{ id: bigint; name: string; voteCount: bigint }>
          ).map((item, idx) => {
            const id = Number(item.id ?? idx + 1);
            const name = String(item.name);
            const voteCount = Number(item.voteCount ?? 0n);
            const profile = getCandidateProfile(id, name);
            return {
              id,
              name,
              roleTag: profile.roleTag,
              description: profile.description,
              voteCount,
            };
          });
        } catch {
          const countBig: bigint = await contract.candidatesCount();
          const count = Number(countBig);
          const list: Candidate[] = [];
          for (let i = 0; i < count; i++) {
            const c = await contract.candidates(i);
            const id = Number(c.id ?? i + 1);
            const name = String(c.name);
            const voteCount = Number(c.voteCount ?? 0n);
            const profile = getCandidateProfile(id, name);
            list.push({
              id,
              name,
              roleTag: profile.roleTag,
              description: profile.description,
              voteCount,
            });
          }
          parsedCandidates = list;
        }

        setCandidates(parsedCandidates);

        // Kiểm tra ví hiện tại đã bỏ phiếu chưa & cập nhật số dư ETH
        if (walletToCheck && isAddress(walletToCheck)) {
          const [votedFlag, rawBalance] = await Promise.all([
            contract.hasVoted(walletToCheck) as Promise<boolean>,
            provider.getBalance(walletToCheck),
          ]);
          setHasCurrentWalletVoted(Boolean(votedFlag));
          setBalanceEth(formatEthBalance(rawBalance));
        } else {
          setHasCurrentWalletVoted(false);
        }

        // Tải lịch sử các sự kiện Voted đã phát sinh trên chuỗi khối
        try {
          const filter = contract.filters.Voted();
          const logs = await contract.queryFilter(filter, 0, 'latest');
          const candidateMap = new Map(
            parsedCandidates.map((c) => [c.id, c.name])
          );

          const mappedLogs: VoteEventLog[] = logs
            .filter((log): log is EventLog => 'args' in log)
            .map((log) => {
              const voter = String(log.args[0]);
              const candId = Number(log.args[1]);
              const uniqueId = `${log.transactionHash}-${log.index}`;
              seenEventIdsRef.current.add(uniqueId);
              return {
                id: uniqueId,
                voter,
                candidateId: candId,
                candidateName:
                  candidateMap.get(candId) || `Ứng cử viên #${candId}`,
                txHash: log.transactionHash,
                blockNumber: log.blockNumber,
                timestamp: Date.now() - 1000,
                isLive: false,
              };
            })
            .reverse();

          setEventLogs((prev) => {
            // Giữ nguyên timestamp và cờ isLive của các sự kiện vừa bắt trực tiếp trong phiên
            const existingById = new Map(prev.map((item) => [item.id, item]));
            return mappedLogs.map((item) => {
              const prevItem = existingById.get(item.id);
              return prevItem
                ? {
                    ...item,
                    timestamp: prevItem.timestamp,
                    isLive: prevItem.isLive,
                  }
                : item;
            });
          });
        } catch {
          // Không làm gián đoạn tải ứng viên nếu queryFilter không khả dụng
        }

        setChainStatus('ready');
      } catch {
        setChainStatus('rpc_offline');
      } finally {
        setIsLoadingData(false);
      }
    },
    [mode, contractAddress, getReadProvider]
  );

  // Đồng bộ ví khi chuyển đổi giữa chế độ On-Chain và Mock Demo
  useEffect(() => {
    setLastRevertAlert(null);
    setActiveVote({ phase: 'idle', candidateId: null });

    if (mode === 'mock') {
      const selectedMock = MOCK_WALLETS[mockWalletIndex] || MOCK_WALLETS[0];
      setAccount(selectedMock.address);
      setBalanceEth(selectedMock.balanceEth);
      setChainId(HARDHAT_CHAIN_ID_DEC);
      void refreshVotingData({ targetWallet: selectedMock.address });
      return;
    }

    // Chế độ On-Chain: Tự động kiểm tra phiên ví đã cấp quyền (nếu người dùng chưa chủ động bấm Ngắt kết nối)
    const syncInitialWallet = async () => {
      if (!window.ethereum || isManuallyDisconnected) {
        setAccount(null);
        setBalanceEth('0.0000');
        void refreshVotingData({ targetWallet: null });
        return;
      }

      try {
        const browserProvider = new BrowserProvider(window.ethereum);
        const [accountsHex, chainHex] = await Promise.all([
          window.ethereum.request({ method: 'eth_accounts' }) as Promise<
            string[]
          >,
          window.ethereum.request({ method: 'eth_chainId' }) as Promise<string>,
        ]);

        const parsedChain = Number.parseInt(chainHex, 16);
        setChainId(parsedChain);

        if (accountsHex && accountsHex.length > 0) {
          const activeAddr = accountsHex[0];
          setAccount(activeAddr);
          try {
            const bal = await browserProvider.getBalance(activeAddr);
            setBalanceEth(formatEthBalance(bal));
          } catch {
            setBalanceEth('0.0000');
          }
          await refreshVotingData({ targetWallet: activeAddr });
        } else {
          setAccount(null);
          setBalanceEth('0.0000');
          await refreshVotingData({ targetWallet: null });
        }
      } catch {
        await refreshVotingData({ targetWallet: null });
      }
    };

    void syncInitialWallet();
  }, [mode, mockWalletIndex, isManuallyDisconnected, refreshVotingData]);

  // Lắng nghe sự kiện accountsChanged và chainChanged từ window.ethereum (Tự động đổi Ví 1 <-> Ví 2 không cần F5)
  useEffect(() => {
    if (mode !== 'onchain' || !window.ethereum) return;

    const ethereum = window.ethereum;

    const handleAccountsChanged = (rawAccounts: unknown) => {
      const accounts = Array.isArray(rawAccounts)
        ? (rawAccounts as string[])
        : [];
      setLastRevertAlert(null);
      setActiveVote({ phase: 'idle', candidateId: null });

      if (accounts.length === 0) {
        setAccount(null);
        setBalanceEth('0.0000');
        setHasCurrentWalletVoted(false);
        pushToast(
          'info',
          'Đã ngắt kết nối ví',
          'Không còn tài khoản nào được kết nối từ MetaMask.'
        );
        return;
      }

      const nextAccount = accounts[0];
      setIsManuallyDisconnected(false);
      setAccount(nextAccount);

      // Cập nhật số dư ETH & trạng thái bỏ phiếu của ví mới ngay lập tức
      void (async () => {
        try {
          const browserProvider = new BrowserProvider(ethereum);
          const bal = await browserProvider.getBalance(nextAccount);
          setBalanceEth(formatEthBalance(bal));
        } catch {
          // Tiếp tục gọi refreshVotingData bên dưới
        }
        await refreshVotingData({ silent: true, targetWallet: nextAccount });
      })();

      pushToast(
        'info',
        'Đã chuyển đổi tài khoản ví',
        `Giao diện đã tự động đồng bộ sang ví ${shortenAddress(nextAccount)}.`
      );
    };

    const handleChainChanged = (rawChainId: unknown) => {
      const hex = String(rawChainId || '0x0');
      const nextChainId = Number.parseInt(hex, 16);
      setChainId(nextChainId);
      setLastRevertAlert(null);

      void (async () => {
        if (accountRef.current) {
          try {
            const browserProvider = new BrowserProvider(ethereum);
            const bal = await browserProvider.getBalance(accountRef.current);
            setBalanceEth(formatEthBalance(bal));
          } catch {
            // Bỏ qua nếu mạng mới chưa phản hồi
          }
        }
        await refreshVotingData({
          silent: false,
          targetWallet: accountRef.current,
        });
      })();

      if (nextChainId === HARDHAT_CHAIN_ID_DEC) {
        pushToast(
          'success',
          'Đã kết nối mạng Hardhat Localhost',
          `Đang hoạt động trên Chain ID ${HARDHAT_CHAIN_ID_DEC} (${HARDHAT_RPC_URL}).`
        );
      } else {
        pushToast(
          'warning',
          'Phát hiện sai mạng Blockchain',
          `Ví đang ở Chain ID ${nextChainId}. Vui lòng chuyển sang Hardhat Localhost (${HARDHAT_CHAIN_ID_DEC}).`
        );
      }
    };

    ethereum.on('accountsChanged', handleAccountsChanged);
    ethereum.on('chainChanged', handleChainChanged);

    return () => {
      ethereum.removeListener('accountsChanged', handleAccountsChanged);
      ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [mode, pushToast, refreshVotingData]);

  // Lắng nghe sự kiện Voted(voter, candidateId) REAL-TIME trên Smart Contract & dọn dẹp listener chuẩn xác khi unmount
  useEffect(() => {
    // 1. Lắng nghe sự kiện giả lập trong chế độ Mock Demo
    if (mode === 'mock') {
      const unsubscribeMock = mockBlockchain.onVoted((liveEvent) => {
        setCandidates(mockBlockchain.getCandidates());
        setEventLogs(mockBlockchain.getEventLogs());
        if (
          accountRef.current &&
          liveEvent.voter.toLowerCase() === accountRef.current.toLowerCase()
        ) {
          setHasCurrentWalletVoted(true);
        }
      });
      return unsubscribeMock;
    }

    // 2. Lắng nghe trực tiếp contract.on("Voted", ...) trên Hardhat Node
    if (chainStatus !== 'ready' || !isAddress(contractAddress)) {
      return;
    }

    let isDisposed = false;
    const pollingProvider = new JsonRpcProvider(HARDHAT_RPC_URL);
    pollingProvider.pollingInterval = 1000;

    const eventContract = new Contract(
      contractAddress,
      CONTRACT_ABI,
      pollingProvider
    );

    const handleVotedOnChain = (
      voter: string,
      candidateIdBig: bigint,
      payload: ContractEventPayload
    ) => {
      if (isDisposed) return;

      const candidateId = Number(candidateIdBig);
      const txHash = payload?.log?.transactionHash || '';
      const logIndex = payload?.log?.index ?? 0;
      const blockNumber = payload?.log?.blockNumber;
      const eventId = txHash
        ? `${txHash}-${logIndex}`
        : `${voter}-${candidateId}-${Date.now()}`;

      // Tránh xử lý trùng lặp cùng 1 sự kiện
      if (seenEventIdsRef.current.has(eventId)) {
        return;
      }
      seenEventIdsRef.current.add(eventId);

      const matchedCandidate = candidatesRef.current.find(
        (c) => c.id === candidateId
      );
      const candidateName =
        matchedCandidate?.name || `Ứng cử viên #${candidateId}`;

      // Nhảy số phiếu trực tiếp ngay lập tức trên giao diện
      setCandidates((prev) =>
        prev.map((c) =>
          c.id === candidateId ? { ...c, voteCount: c.voteCount + 1 } : c
        )
      );

      // Bổ sung vào bảng Nhật ký bỏ phiếu trực tiếp (On-Chain Events)
      const liveLog: VoteEventLog = {
        id: eventId,
        voter,
        candidateId,
        candidateName,
        txHash,
        blockNumber,
        timestamp: Date.now(),
        isLive: true,
      };

      setEventLogs((prev) => {
        if (prev.some((e) => e.id === eventId)) return prev;
        return [liveLog, ...prev];
      });

      // Nếu sự kiện đến từ chính ví đang mở hoặc ví khác trên trình duyệt khác, đồng bộ lại trạng thái chuẩn xác
      if (
        accountRef.current &&
        voter.toLowerCase() === accountRef.current.toLowerCase()
      ) {
        setHasCurrentWalletVoted(true);
      } else {
        pushToast(
          'info',
          'Sự kiện Voted mới trên Blockchain!',
          `Ví ${shortenAddress(voter)} vừa bầu cho "${candidateName}". Số phiếu đã tự động cập nhật.`,
          txHash
        );
      }

      void refreshVotingData({ silent: true });
    };

    void eventContract.on('Voted', handleVotedOnChain);

    return () => {
      isDisposed = true;
      void eventContract.off('Voted', handleVotedOnChain);
      pollingProvider.destroy();
    };
  }, [mode, chainStatus, contractAddress, pushToast, refreshVotingData]);

  // Hàm Kết nối ví MetaMask
  const connectWallet = useCallback(async () => {
    if (mode === 'mock') {
      const selectedMock = MOCK_WALLETS[mockWalletIndex] || MOCK_WALLETS[0];
      setAccount(selectedMock.address);
      setBalanceEth(selectedMock.balanceEth);
      setHasCurrentWalletVoted(mockBlockchain.hasVoted(selectedMock.address));
      pushToast(
        'success',
        'Đã kết nối Ví Demo giả lập',
        `Đang sử dụng ${selectedMock.label} (${shortenAddress(selectedMock.address)}).`
      );
      return;
    }

    if (!window.ethereum) {
      pushToast(
        'warning',
        'Chưa cài đặt tiện ích MetaMask',
        'Trình duyệt chưa có MetaMask. Bạn có thể cài đặt MetaMask hoặc bật "Chế độ Demo Giả lập" ở thanh trên cùng để trải nghiệm ngay.'
      );
      return;
    }

    setIsConnectingWallet(true);
    try {
      const accounts = (await window.ethereum.request({
        method: 'eth_requestAccounts',
      })) as string[];

      const chainHex = (await window.ethereum.request({
        method: 'eth_chainId',
      })) as string;

      const connectedChainId = Number.parseInt(chainHex, 16);
      setChainId(connectedChainId);

      if (accounts && accounts.length > 0) {
        const connectedAddr = accounts[0];
        setIsManuallyDisconnected(false);
        setAccount(connectedAddr);

        const browserProvider = new BrowserProvider(window.ethereum);
        const bal = await browserProvider.getBalance(connectedAddr);
        setBalanceEth(formatEthBalance(bal));

        await refreshVotingData({ silent: true, targetWallet: connectedAddr });

        pushToast(
          'success',
          'Kết nối MetaMask thành công',
          `Xin chào ví ${shortenAddress(connectedAddr)}!`
        );
      }
    } catch (err) {
      const parsed = parseWeb3Error(err);
      pushToast('error', parsed.title, parsed.description);
    } finally {
      setIsConnectingWallet(false);
    }
  }, [mode, mockWalletIndex, pushToast, refreshVotingData]);

  // Hàm Ngắt kết nối ví trên giao diện DApp
  const disconnectWallet = useCallback(() => {
    setIsManuallyDisconnected(true);
    setAccount(null);
    setBalanceEth('0.0000');
    setHasCurrentWalletVoted(false);
    setLastRevertAlert(null);
    setActiveVote({ phase: 'idle', candidateId: null });
    pushToast(
      'info',
      'Đã ngắt kết nối ví',
      'Phiên làm việc của ví đã được ngắt khỏi giao diện DApp.'
    );
  }, [pushToast]);

  // Hàm Chuyển mạng 1 chạm sang Hardhat Localhost (Chain ID: 31337)
  const switchToHardhatNetwork = useCallback(async () => {
    if (!window.ethereum) return;
    setIsSwitchingNetwork(true);

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: HARDHAT_CHAIN_ID_HEX }],
      });
    } catch (switchError: unknown) {
      const errObj =
        switchError && typeof switchError === 'object'
          ? (switchError as Record<string, unknown>)
          : {};
      const nestedOriginal =
        errObj.data && typeof errObj.data === 'object'
          ? ((errObj.data as Record<string, unknown>).originalError as
              | Record<string, unknown>
              | undefined)
          : undefined;

      // Mã 4902: Mạng Hardhat 31337 chưa từng được thêm vào MetaMask -> tự động thêm mới
      if (
        errObj.code === 4902 ||
        nestedOriginal?.code === 4902 ||
        String(errObj.message || '').includes('Unrecognized chain ID')
      ) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [HARDHAT_NETWORK_PARAMS],
          });
        } catch (addError) {
          const parsed = parseWeb3Error(addError);
          pushToast('error', parsed.title, parsed.description);
        }
      } else {
        const parsed = parseWeb3Error(switchError);
        pushToast('error', parsed.title, parsed.description);
      }
    } finally {
      setIsSwitchingNetwork(false);
    }
  }, [pushToast]);

  // Hàm Bỏ phiếu cho ứng cử viên (Xử lý trọn vẹn 5 trạng thái + Test Revert từ Contract)
  const castVote = useCallback(
    async (candidateId: number) => {
      setLastRevertAlert(null);

      if (!account) {
        pushToast(
          'warning',
          'Chưa kết nối ví',
          'Vui lòng kết nối ví MetaMask trước khi thực hiện bỏ phiếu.'
        );
        return;
      }

      if (isWrongNetwork) {
        pushToast(
          'warning',
          'Sai mạng Blockchain',
          `Vui lòng chuyển sang mạng Hardhat Localhost (${HARDHAT_CHAIN_ID_DEC}) để bỏ phiếu.`
        );
        return;
      }

      if (hasCurrentWalletVoted && !unlockContractRevertTest) {
        pushToast(
          'warning',
          'Ví này đã bỏ phiếu',
          'Mỗi ví chỉ được phép bỏ phiếu 1 lần. Bật "Mở khóa test chặn từ Contract" nếu bạn muốn demo cảnh Smart Contract tự động revert.'
        );
        return;
      }

      const targetCandidate = candidates.find((c) => c.id === candidateId);

      // LUỒNG A: Bỏ phiếu trong Chế độ Demo Giả lập (Offline Mock)
      if (mode === 'mock') {
        try {
          setActiveVote({ phase: 'awaiting_wallet', candidateId });

          const { txHash } = await mockBlockchain.simulateVote(
            account,
            candidateId,
            (pendingHash) => {
              setActiveVote({
                phase: 'mining',
                candidateId,
                txHash: pendingHash,
              });
            }
          );

          setActiveVote({ phase: 'success', candidateId, txHash });
          setHasCurrentWalletVoted(true);

          pushToast(
            'success',
            'Bỏ phiếu thành công!',
            `Đã ghi nhận phiếu bầu cho "${targetCandidate?.name || `#${candidateId}`}" (Mã GD: ${shortenTxHash(txHash)}).`,
            txHash
          );

          window.setTimeout(() => {
            setActiveVote((prev) =>
              prev.phase === 'success'
                ? { phase: 'idle', candidateId: null }
                : prev
            );
          }, 3500);
        } catch (mockErr) {
          const parsed = parseWeb3Error(mockErr);
          setActiveVote({
            phase: 'error',
            candidateId,
            errorMessage: parsed.description,
          });
          if (parsed.isContractRevert) {
            setLastRevertAlert(parsed.description);
          }
          pushToast('error', parsed.title, parsed.description);
          window.setTimeout(() => {
            setActiveVote({ phase: 'idle', candidateId: null });
          }, 2500);
        }
        return;
      }

      // LUỒNG B: Bỏ phiếu thực tế trên Smart Contract qua MetaMask + ethers v6
      if (!window.ethereum) return;

      try {
        setActiveVote({ phase: 'awaiting_wallet', candidateId });

        const browserProvider = new BrowserProvider(window.ethereum);
        const signer = await browserProvider.getSigner();
        const votingContract = new Contract(
          contractAddress,
          CONTRACT_ABI,
          signer
        );

        // Khi bật công tắc "Mở khóa test chặn từ Contract", truyền gasLimit tường minh để
        // MetaMask mở cửa sổ ký giao dịch thực tế và gửi thẳng lên Hardhat Node nhằm chứng minh
        // Smart Contract tự động revert với thông báo "Ban da thuc hien bo phieu roi!"
const txOverrides =
  hasCurrentWalletVoted && unlockContractRevertTest
    ? { gasLimit: 150000n }
    : await prepareVoteTransaction(
        votingContract,
        signer,
        candidateId
      );
        const tx = await votingContract.vote(BigInt(candidateId), txOverrides);

        setActiveVote({
          phase: 'mining',
          candidateId,
          txHash: tx.hash,
        });

        const receipt = await tx.wait();
        const confirmedHash: string = receipt?.hash || tx.hash;

        setActiveVote({
          phase: 'success',
          candidateId,
          txHash: confirmedHash,
        });
        setHasCurrentWalletVoted(true);

        // Đồng bộ lại dữ liệu ngay lập tức phòng trường hợp polling chưa tới chu kỳ 1s
        await refreshVotingData({ silent: true, targetWallet: account });

        pushToast(
          'success',
          'Bỏ phiếu thành công trên Blockchain!',
          `Phiếu bầu cho "${targetCandidate?.name || `Ứng cử viên #${candidateId}`}" đã được xác nhận trong Block #${receipt?.blockNumber ?? 'mới'} (Hash: ${shortenTxHash(confirmedHash)}).`,
          confirmedHash
        );

        window.setTimeout(() => {
          setActiveVote((prev) =>
            prev.phase === 'success'
              ? { phase: 'idle', candidateId: null }
              : prev
          );
        }, 3800);
      } catch (err) {
          console.error('Voting transaction error:', err);
        // Giải mã chính xác thông báo require(...) từ Hardhat EVM ngay cả khi MetaMask bọc lỗi -32603
        let fallbackRevertReason: string | undefined;
        try {
          const readProvider = await getReadProvider();
          const readContract = new Contract(
            contractAddress,
            CONTRACT_ABI,
            readProvider
          );
          await readContract.vote.staticCall(BigInt(candidateId), {
            from: account,
          });
        } catch (simErr: unknown) {
          if (simErr && typeof simErr === 'object') {
            const simObj = simErr as Record<string, unknown>;
            if (typeof simObj.reason === 'string') {
              fallbackRevertReason = simObj.reason;
            }
          }
        }

        const parsed = parseWeb3Error(err, fallbackRevertReason);

        setActiveVote({
          phase: 'error',
          candidateId,
          errorMessage: parsed.description,
        });

        if (parsed.isContractRevert) {
          setLastRevertAlert(parsed.description);
        }

        pushToast(
          parsed.isUserRejected ? 'warning' : 'error',
          parsed.title,
          parsed.description
        );

        window.setTimeout(() => {
          setActiveVote({ phase: 'idle', candidateId: null });
        }, 2500);
      }
    },
    [
      account,
      isWrongNetwork,
      hasCurrentWalletVoted,
      unlockContractRevertTest,
      candidates,
      mode,
      contractAddress,
      pushToast,
      refreshVotingData,
      getReadProvider,
    ]
  );

  // Chuyển đổi chế độ On-Chain <-> Mock Demo
  const switchAppMode = useCallback(
    (nextMode: AppMode) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      setUnlockContractRevertTest(false);
      setLastRevertAlert(null);

      if (nextMode === 'mock') {
        pushToast(
          'info',
          'Đã bật Chế độ Demo Giả lập (Offline)',
          'Bạn có thể trải nghiệm toàn bộ luồng bỏ phiếu, đổi 3 ví giả lập và test chặn bỏ phiếu lần 2 mà không cần chạy Hardhat Node.'
        );
      } else {
        pushToast(
          'info',
          'Đã chuyển sang Chế độ On-Chain Thật',
          `Đang kết nối trực tiếp tới Smart Contract tại ${shortenAddress(contractAddress)}.`
        );
      }
    },
    [mode, contractAddress, pushToast]
  );

  // Chuyển ví nhanh trong chế độ Mock Demo
  const selectMockWallet = useCallback(
    (index: number) => {
      const nextWallet = MOCK_WALLETS[index];
      if (!nextWallet) return;
      setMockWalletIndex(index);
      setAccount(nextWallet.address);
      setBalanceEth(nextWallet.balanceEth);
      setHasCurrentWalletVoted(mockBlockchain.hasVoted(nextWallet.address));
      setLastRevertAlert(null);
      setActiveVote({ phase: 'idle', candidateId: null });
      pushToast(
        'info',
        `Đã chuyển sang ${nextWallet.label}`,
        `Địa chỉ: ${shortenAddress(nextWallet.address)} — Trạng thái đã tự động cập nhật.`
      );
    },
    [pushToast]
  );

  const resetMockData = useCallback(
    (withSeed: boolean) => {
      if (withSeed) {
        mockBlockchain.seedWithSampleData();
      } else {
        mockBlockchain.resetToZero();
      }
      setLastRevertAlert(null);
      setActiveVote({ phase: 'idle', candidateId: null });
      void refreshVotingData({ targetWallet: accountRef.current });
      pushToast(
        'success',
        withSeed
          ? 'Đã khôi phục dữ liệu mẫu'
          : 'Đã đặt lại toàn bộ số phiếu về 0',
        'Trạng thái bỏ phiếu của tất cả các Ví Demo đã được làm mới để bạn diễn tập lại từ đầu.'
      );
    },
    [pushToast, refreshVotingData]
  );

  // Cập nhật địa chỉ Smart Contract trực tiếp trên UI (hoặc khôi phục mặc định từ contract.ts)
  const updateContractAddress = useCallback(
    (nextAddress: string) => {
      const cleaned = nextAddress.trim();
      setContractAddress(cleaned);
      seenEventIdsRef.current.clear();
      setEventLogs([]);
      setLastRevertAlert(null);
      pushToast(
        'success',
        'Đã cập nhật địa chỉ Smart Contract',
        `Đang đồng bộ dữ liệu từ contract ${shortenAddress(cleaned)}.`
      );
    },
    [pushToast]
  );

  return {
    // Chế độ & cấu hình
    mode,
    switchAppMode,
    contractAddress,
    updateContractAddress,
    defaultConfigAddress: CONTRACT_ADDRESS,

    // Ví & Mạng
    hasMetaMask,
    account,
    balanceEth,
    chainId,
    isWrongNetwork,
    isConnectingWallet,
    isSwitchingNetwork,
    connectWallet,
    disconnectWallet,
    switchToHardhatNetwork,

    // Mock Wallets (khi ở chế độ giả lập)
    mockWallets: MOCK_WALLETS,
    mockWalletIndex,
    selectMockWallet,
    resetMockData,

    // Dữ liệu ứng viên & Sự kiện
    candidates,
    totalVotes,
    hasCurrentWalletVoted,
    eventLogs,
    isLoadingData,
    chainStatus,
    refreshVotingData,

    // Giao dịch bỏ phiếu & Công tắc test chặn từ Contract
    activeVote,
    castVote,
    unlockContractRevertTest,
    setUnlockContractRevertTest,
    lastRevertAlert,
    clearRevertAlert: () => setLastRevertAlert(null),

    // Thông báo Toast
    toasts,
    pushToast,
    dismissToast,
  };
}
