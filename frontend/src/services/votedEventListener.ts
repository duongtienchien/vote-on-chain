import {
  Contract,
  ContractEventPayload,
  EventLog,
  JsonRpcProvider,
  Provider,
} from 'ethers';
import { CONTRACT_ABI, HARDHAT_RPC_URL } from '../config/contract';
import { VoteEventLog } from '../types/voting';

export interface SubscribeVotedOptions {
  contractAddress: string;
  rpcUrl?: string;
  pollingIntervalMs?: number;
  resolveCandidateName: (candidateId: number) => string;
  onVoted: (event: VoteEventLog) => void;
}

/**
 * Tạo định danh duy nhất cho mỗi sự kiện Voted dựa trên (transactionHash + logIndex)
 * nhằm chống trùng lặp khi kết hợp tải lịch sử (queryFilter) và lắng nghe trực tiếp (contract.on).
 */
export function buildVotedEventId(txHash: string, logIndex: number): string {
  return `${txHash}-${logIndex}`;
}

/**
 * Truy vấn toàn bộ lịch sử sự kiện Voted(address indexed voter, uint256 candidateId)
 * từ Block #0 tới block mới nhất, đồng thời lấy timestamp thực tế của từng Block trên chuỗi khối.
 */
export async function fetchVotedEventHistory(
  contract: Contract,
  provider: Provider,
  candidateNameMap: Map<number, string>
): Promise<VoteEventLog[]> {
  const filter = contract.filters.Voted();
  const rawLogs = await contract.queryFilter(filter, 0, 'latest');
  const eventLogs = rawLogs.filter((log): log is EventLog => 'args' in log);

  // Cache block timestamp để tránh gọi getBlock lặp lại cho các log cùng block
  const blockTimestampCache = new Map<number, number>();
  const uniqueBlockNumbers = Array.from(
    new Set(eventLogs.map((log) => log.blockNumber))
  );

  await Promise.all(
    uniqueBlockNumbers.map(async (blockNum) => {
      try {
        const block = await provider.getBlock(blockNum);
        if (block?.timestamp !== undefined) {
          blockTimestampCache.set(blockNum, Number(block.timestamp) * 1000);
        }
      } catch {
        // Fallback sang thời điểm hiện tại nếu RPC không trả về metadata block
      }
    })
  );

  return eventLogs
    .map((log) => {
      const voter = String(log.args[0]);
      const candidateId = Number(log.args[1]);
      const id = buildVotedEventId(log.transactionHash, log.index);
      const blockTimestamp = blockTimestampCache.get(log.blockNumber);

      return {
        id,
        voter,
        candidateId,
        candidateName:
          candidateNameMap.get(candidateId) || `Ứng cử viên #${candidateId}`,
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        timestamp: blockTimestamp ?? Date.now(),
        isLive: false,
      };
    })
    .reverse();
}

/**
 * Đăng ký lắng nghe sự kiện Voted(voter, candidateId) theo thời gian thực qua contract.on("Voted", ...).
 * Trả về hàm unsubscribe() để dọn dẹp listener (contract.off) và đóng JsonRpcProvider khi unmount.
 */
export function subscribeVotedEvents({
  contractAddress,
  rpcUrl = HARDHAT_RPC_URL,
  pollingIntervalMs = 1000,
  resolveCandidateName,
  onVoted,
}: SubscribeVotedOptions): () => void {
  let isDisposed = false;

  const pollingProvider = new JsonRpcProvider(rpcUrl);
  pollingProvider.pollingInterval = pollingIntervalMs;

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
      ? buildVotedEventId(txHash, logIndex)
      : `${voter}-${candidateId}-${Date.now()}`;

    const liveLog: VoteEventLog = {
      id: eventId,
      voter,
      candidateId,
      candidateName: resolveCandidateName(candidateId),
      txHash,
      blockNumber,
      timestamp: Date.now(),
      isLive: true,
    };

    onVoted(liveLog);
  };

  void eventContract.on('Voted', handleVotedOnChain);

  return () => {
    isDisposed = true;
    void eventContract.off('Voted', handleVotedOnChain);
    pollingProvider.destroy();
  };
}
