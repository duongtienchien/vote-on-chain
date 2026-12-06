import React from 'react';
import {
  AlertOctagon,
  ArrowRightLeft,
  RefreshCw,
  Settings2,
  Sparkles,
  Terminal,
  WifiOff,
} from 'lucide-react';
import { HARDHAT_CHAIN_ID_DEC, HARDHAT_RPC_URL } from '../config/contract';
import { ChainConnectionStatus } from '../hooks/useVotingDApp';
import { shortenAddress } from '../utils/format';

interface WrongNetworkBannerProps {
  isWrongNetwork: boolean;
  currentChainId: number | null;
  isSwitchingNetwork: boolean;
  onSwitchNetwork: () => void;
  chainStatus: ChainConnectionStatus;
  isOnChainMode: boolean;
  contractAddress: string;
  onRetryConnection: () => void;
  onSwitchToMockMode: () => void;
  onOpenContractModal: () => void;
}

export const WrongNetworkBanner: React.FC<WrongNetworkBannerProps> = ({
  isWrongNetwork,
  currentChainId,
  isSwitchingNetwork,
  onSwitchNetwork,
  chainStatus,
  isOnChainMode,
  contractAddress,
  onRetryConnection,
  onSwitchToMockMode,
  onOpenContractModal,
}) => {
  return (
    <div className="space-y-4">
      {/* Cảnh báo sai mạng trên MetaMask + Nút chuyển 1 chạm */}
      {isWrongNetwork && (
        <div className="glass-panel relative overflow-hidden rounded-2xl border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-amber-500/[0.07] to-transparent p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/20 text-amber-300">
                <AlertOctagon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-200 sm:text-base">
                  Ví MetaMask đang kết nối sai mạng Blockchain (Chain ID:{' '}
                  <span className="font-mono tabular-nums">
                    {currentChainId}
                  </span>
                  )
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/80 sm:text-sm">
                  Smart Contract <strong>Voting</strong> hoạt động trên mạng cục
                  bộ <strong>Hardhat Localhost</strong> (Chain ID:{' '}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">
                    {HARDHAT_CHAIN_ID_DEC}
                  </code>{' '}
                  • RPC:{' '}
                  <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">
                    {HARDHAT_RPC_URL}
                  </code>
                  ). Bấm nút bên cạnh để tự động thêm và chuyển mạng ngay.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSwitchNetwork}
              disabled={isSwitchingNetwork}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 disabled:opacity-60"
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span>
                {isSwitchingNetwork
                  ? 'Đang chuyển mạng...'
                  : `Chuyển sang mạng Hardhat Localhost (${HARDHAT_CHAIN_ID_DEC})`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Trạng thái chưa bật Hardhat Node hoặc chưa Deploy Contract */}
      {isOnChainMode &&
        (chainStatus === 'rpc_offline' ||
          chainStatus === 'contract_not_deployed' ||
          chainStatus === 'invalid_address') && (
          <div className="glass-panel rounded-2xl border-indigo-400/25 bg-gradient-to-br from-indigo-500/10 via-[#0F172A]/85 to-emerald-500/[0.06] p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
                  {chainStatus === 'rpc_offline' ? (
                    <WifiOff className="h-5 w-5" />
                  ) : (
                    <Terminal className="h-5 w-5" />
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-white">
                    {chainStatus === 'rpc_offline'
                      ? 'Chưa phát hiện mạng Hardhat Node tại 127.0.0.1:8545'
                      : chainStatus === 'invalid_address'
                        ? 'Địa chỉ Smart Contract không hợp lệ'
                        : `Chưa tìm thấy Smart Contract tại địa chỉ ${shortenAddress(contractAddress)}`}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    {chainStatus === 'rpc_offline' ? (
                      <>
                        Hãy chạy{' '}
                        <code className="rounded border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-xs text-indigo-300">
                          npx hardhat node
                        </code>{' '}
                        ở Terminal 1 và{' '}
                        <code className="rounded border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-xs text-emerald-300">
                          node scripts/deploy.js
                        </code>{' '}
                        ở Terminal 2 — hoặc bật{' '}
                        <strong className="text-amber-300">
                          Chế độ Demo Giả lập
                        </strong>{' '}
                        để chạy thử toàn bộ giao diện ngay lập tức!
                      </>
                    ) : (
                      <>
                        Hardhat Node đang hoạt động nhưng chưa có bytecode tại{' '}
                        <code className="rounded border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-xs text-indigo-300">
                          {contractAddress}
                        </code>
                        . Hãy chạy{' '}
                        <code className="rounded border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-xs text-emerald-300">
                          node scripts/deploy.js
                        </code>{' '}
                        hoặc cập nhật địa chỉ mới.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onRetryConnection}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.12] sm:text-sm"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Kết nối lại</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenContractModal}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25 sm:text-sm"
                >
                  <Settings2 className="h-4 w-4" />
                  <span>Đổi địa chỉ Contract</span>
                </button>

                <button
                  type="button"
                  onClick={onSwitchToMockMode}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:from-amber-400 hover:to-amber-300 sm:text-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Chạy thử Chế độ Demo Giả lập</span>
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};
