import React from 'react';
import {
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { AppMode, MockWalletAccount } from '../types/voting';
import { shortenAddress } from '../utils/format';

interface DemoControlPanelProps {
  mode: AppMode;
  mockWallets: MockWalletAccount[];
  mockWalletIndex: number;
  onSelectMockWallet: (idx: number) => void;
  onResetMockData: (withSeed: boolean) => void;
  unlockContractRevertTest: boolean;
  onToggleUnlockRevertTest: (val: boolean) => void;
  hasCurrentWalletVoted: boolean;
  lastRevertAlert: string | null;
  onClearRevertAlert: () => void;
  onRefreshData: () => void;
  isLoadingData: boolean;
}

export const DemoControlPanel: React.FC<DemoControlPanelProps> = ({
  mode,
  mockWallets,
  mockWalletIndex,
  onSelectMockWallet,
  onResetMockData,
  unlockContractRevertTest,
  onToggleUnlockRevertTest,
  hasCurrentWalletVoted,
  lastRevertAlert,
  onClearRevertAlert,
  onRefreshData,
  isLoadingData,
}) => {
  return (
    <div className="space-y-3.5">
      {/* Thanh công cụ quản trị & điều khiển thuyết trình Demo */}
      <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-4 sm:px-5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Danh sách Ứng cử viên Biểu quyết
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Mỗi địa chỉ ví Ethereum sở hữu duy nhất 01 phiếu bầu bất biến trên
              Smart Contract
            </p>
          </div>

          <button
            type="button"
            onClick={onRefreshData}
            disabled={isLoadingData}
            title="Đồng bộ lại dữ liệu từ chuỗi khối"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-indigo-400/35 hover:bg-indigo-500/10 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`}
            />
            <span>Làm mới</span>
          </button>
        </div>

        {/* Công tắc: Mở khóa test chặn từ Contract (phục vụ kịch bản thuyết trình) */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 transition ${
              unlockContractRevertTest
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                : 'border-white/[0.08] bg-[#0B1120]/80 text-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {unlockContractRevertTest ? (
                <Unlock className="h-4 w-4 text-amber-400" />
              ) : (
                <Lock className="h-4 w-4 text-slate-400" />
              )}
              <div className="text-left">
                <div className="text-xs font-semibold">
                  Mở khóa test chặn từ Contract
                </div>
                <div className="text-[11px] text-slate-400">
                  {unlockContractRevertTest
                    ? 'Cho phép bấm lần 2 để chứng minh Contract Revert'
                    : hasCurrentWalletVoted
                      ? 'Bật để thử gọi vote() lần 2 lên chuỗi khối'
                      : 'Dùng khi demo kịch bản bỏ phiếu lần 2'}
                </div>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={unlockContractRevertTest}
              onClick={() =>
                onToggleUnlockRevertTest(!unlockContractRevertTest)
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                unlockContractRevertTest ? 'bg-amber-400' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  unlockContractRevertTest ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Thanh chuyển nhanh Ví Demo (chỉ hiển thị trong Chế độ Demo Giả lập Offline) */}
      {mode === 'mock' && (
        <div className="glass-panel flex flex-col justify-between gap-3 rounded-2xl border-amber-400/25 bg-amber-500/[0.06] p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Users className="h-3.5 w-3.5" />
              <span>Chuyển nhanh Ví Giả lập:</span>
            </span>

            {mockWallets.map((w, idx) => {
              const active = idx === mockWalletIndex;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectMockWallet(idx)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-sm shadow-amber-500/30'
                      : 'border border-white/10 bg-black/30 text-slate-300 hover:border-amber-400/40 hover:text-white'
                  }`}
                >
                  Ví #{idx + 1} ({shortenAddress(w.address)})
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onResetMockData(false)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Đặt lại 0 phiếu</span>
            </button>
            <button
              type="button"
              onClick={() => onResetMockData(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <span>Khôi phục mẫu</span>
            </button>
          </div>
        </div>
      )}

      {/* Băng rôn minh chứng Smart Contract đã chủ động Revert khi cố bỏ phiếu lần 2 */}
      {lastRevertAlert && (
        <div className="glass-panel relative overflow-hidden rounded-2xl border-rose-500/40 bg-gradient-to-r from-rose-500/20 via-rose-500/[0.08] to-transparent p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/20 text-rose-300">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-rose-200 sm:text-base">
                    Minh chứng Bảo mật On-Chain: Giao dịch lần 2 đã bị Smart
                    Contract từ chối (REVERT)!
                  </h4>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="h-3 w-3" />
                    Số phiếu được bảo toàn
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/90 sm:text-sm">
                  {lastRevertAlert}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-rose-300/80">
                  Điều kiện chặn tại Voting.sol:{' '}
                  <code>
                    require(!hasVoted[msg.sender], &quot;Ban da thuc hien bo
                    phieu roi!&quot;);
                  </code>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClearRevertAlert}
              className="rounded-lg p-1 text-rose-300/70 transition hover:bg-white/10 hover:text-white"
              aria-label="Đóng thông báo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
