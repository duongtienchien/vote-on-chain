import React, { useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCode2,
  Settings2,
  Users,
  Wallet,
} from 'lucide-react';
import { AppMode } from '../types/voting';
import { shortenAddress } from '../utils/format';

interface StatsOverviewProps {
  totalVotes: number;
  candidatesCount: number;
  account: string | null;
  hasCurrentWalletVoted: boolean;
  contractAddress: string;
  mode: AppMode;
  isLoading: boolean;
  onOpenContractConfig: () => void;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
  totalVotes,
  candidatesCount,
  account,
  hasCurrentWalletVoted,
  contractAddress,
  mode,
  isLoading,
  onOpenContractConfig,
}) => {
  const [copiedContract, setCopiedContract] = useState(false);

  const handleCopyContract = async () => {
    try {
      await navigator.clipboard.writeText(contractAddress);
      setCopiedContract(true);
      window.setTimeout(() => setCopiedContract(false), 1800);
    } catch {
      // Bỏ qua lỗi clipboard
    }
  };

  return (
    <section
      aria-label="Chỉ số tổng quan hệ thống"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* KPI 1: Tổng số phiếu bầu toàn hệ thống */}
      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Tổng phiếu toàn hệ thống
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/15 text-indigo-300">
            <BarChart3 className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-2.5">
          {isLoading ? (
            <div className="skeleton-shimmer h-9 w-24 rounded-lg" />
          ) : (
            <span className="font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
              {totalVotes.toLocaleString('vi-VN')}
            </span>
          )}
          <span className="text-xs font-medium text-slate-400">phiếu hợp lệ</span>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300/90">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>Tự động nhảy số qua sự kiện Voted</span>
        </div>
      </div>

      {/* KPI 2: Số lượng ứng cử viên */}
      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Số lượng ứng cử viên
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-500/15 text-sky-300">
            <Users className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-2.5">
          {isLoading ? (
            <div className="skeleton-shimmer h-9 w-16 rounded-lg" />
          ) : (
            <span className="font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl">
              {String(candidatesCount).padStart(2, '0')}
            </span>
          )}
          <span className="text-xs font-medium text-slate-400">
            ứng viên chính thức
          </span>
        </div>

        <div className="mt-3 text-xs text-slate-400">
          Khởi tạo bất biến từ Constructor hợp đồng
        </div>
      </div>

      {/* KPI 3: Trạng thái ví hiện tại */}
      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Trạng thái ví hiện tại
          </span>
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
              !account
                ? 'border-slate-500/25 bg-slate-500/10 text-slate-400'
                : hasCurrentWalletVoted
                  ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/25 bg-amber-500/15 text-amber-300'
            }`}
          >
            {!account ? (
              <Wallet className="h-4 w-4" />
            ) : hasCurrentWalletVoted ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>
        </div>

        <div className="mt-3">
          {!account ? (
            <span className="inline-flex items-center rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1 text-base font-bold text-slate-300">
              Chưa kết nối ví
            </span>
          ) : hasCurrentWalletVoted ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-base font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Đã bỏ phiếu</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-base font-bold text-sky-200">
              <Clock className="h-4 w-4" />
              <span>Chưa bỏ phiếu (Còn 1 quyền)</span>
            </span>
          )}
        </div>

        <div className="mt-3 truncate text-xs text-slate-400">
          {account
            ? `Ví đang chọn: ${shortenAddress(account)}`
            : 'Kết nối MetaMask để kiểm tra quyền bầu'}
        </div>
      </div>

      {/* KPI 4: Địa chỉ Smart Contract đang kết nối */}
      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Smart Contract Voting
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/15 text-violet-300">
            <FileCode2 className="h-4 w-4" />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <code className="rounded-lg border border-white/[0.08] bg-black/30 px-2.5 py-1.5 font-mono text-sm font-semibold text-indigo-200">
            {mode === 'mock'
              ? 'MockVoting.sol (Offline)'
              : shortenAddress(contractAddress)}
          </code>

          {mode === 'onchain' && (
            <button
              type="button"
              onClick={handleCopyContract}
              title="Sao chép địa chỉ Smart Contract"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-300 transition hover:border-indigo-400/40 hover:text-white"
            >
              {copiedContract ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenContractConfig}
            title="Xem cấu hình ABI & Đổi địa chỉ Contract"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/40 hover:text-white"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>ABI</span>
          </button>
        </div>

        <div className="mt-3 text-xs text-slate-400">
          Nguồn cấu hình:{' '}
          <code className="font-mono text-slate-300">
            src/config/contract.ts
          </code>
        </div>
      </div>
    </section>
  );
};
