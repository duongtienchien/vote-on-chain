import React from 'react';
import {
  Award,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Lock,
  Vote,
  Wallet,
} from 'lucide-react';
import { ActiveVoteState, Candidate } from '../types/voting';
import { shortenTxHash } from '../utils/format';

interface CandidateCardProps {
  candidate: Candidate;
  totalVotes: number;
  isLeading: boolean;
  account: string | null;
  isWrongNetwork: boolean;
  hasCurrentWalletVoted: boolean;
  unlockContractRevertTest: boolean;
  activeVote: ActiveVoteState;
  onCastVote: (candidateId: number) => void;
  onConnectWallet: () => void;
  onSwitchNetwork: () => void;
}

const AVATAR_GRADIENTS = [
  'from-indigo-500 via-blue-500 to-cyan-400',
  'from-emerald-500 via-teal-500 to-cyan-500',
  'from-violet-500 via-purple-500 to-fuchsia-500',
  'from-amber-500 via-orange-500 to-rose-500',
];

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'UV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  totalVotes,
  isLeading,
  account,
  isWrongNetwork,
  hasCurrentWalletVoted,
  unlockContractRevertTest,
  activeVote,
  onCastVote,
  onConnectWallet,
  onSwitchNetwork,
}) => {
  const percentage =
    totalVotes > 0 ? (candidate.voteCount / totalVotes) * 100 : 0;
  const formattedPct = percentage.toFixed(1);

  const isTargetCard = activeVote.candidateId === candidate.id;
  const isAnyTxBusy =
    activeVote.phase === 'awaiting_wallet' || activeVote.phase === 'mining';

  const avatarGradient =
    AVATAR_GRADIENTS[(candidate.id - 1) % AVATAR_GRADIENTS.length];

  const renderVoteActionButton = () => {
    // 1. Chưa kết nối ví
    if (!account) {
      return (
        <button
          type="button"
          onClick={onConnectWallet}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-3 text-sm font-semibold text-indigo-200 transition hover:border-indigo-400/60 hover:bg-indigo-500/25 hover:text-white"
        >
          <Wallet className="h-4 w-4" />
          <span>Kết nối ví để bỏ phiếu</span>
        </button>
      );
    }

    // 2. Sai mạng Blockchain
    if (isWrongNetwork) {
      return (
        <button
          type="button"
          onClick={onSwitchNetwork}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/25"
        >
          <span>Chuyển sang mạng Hardhat (31337)</span>
        </button>
      );
    }

    // 3. Đang chờ xác nhận trên MetaMask (cho ứng viên này)
    if (isTargetCard && activeVote.phase === 'awaiting_wallet') {
      return (
        <button
          type="button"
          disabled
          className="inline-flex w-full cursor-wait items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/20 px-4 py-3 text-sm font-semibold text-amber-200"
        >
          <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
          <span>Đang chờ xác nhận trên MetaMask...</span>
        </button>
      );
    }

    // 4. Đang ghi giao dịch lên Blockchain (tx.wait)
    if (isTargetCard && activeVote.phase === 'mining') {
      return (
        <div className="space-y-1.5">
          <button
            type="button"
            disabled
            className="inline-flex w-full cursor-wait items-center justify-center gap-2 rounded-xl border border-indigo-400/45 bg-indigo-600/30 px-4 py-3 text-sm font-semibold text-indigo-100"
          >
            <Loader2 className="h-4 w-4 animate-spin text-indigo-300" />
            <span>Đang ghi lên Blockchain...</span>
          </button>
          {activeVote.txHash && (
            <p className="text-center font-mono text-[11px] text-indigo-300/80">
              Tx: {shortenTxHash(activeVote.txHash)}
            </p>
          )}
        </div>
      );
    }

    // 5. Vừa bỏ phiếu thành công cho ứng viên này
    if (isTargetCard && activeVote.phase === 'success') {
      return (
        <button
          type="button"
          disabled
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/25 px-4 py-3 text-sm font-bold text-emerald-200 shadow-lg shadow-emerald-500/15"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <span>Bỏ phiếu thành công!</span>
        </button>
      );
    }

    // Khóa các thẻ ứng viên khác khi đang có 1 giao dịch đang ký / đang đào block
    if (isAnyTxBusy) {
      return (
        <button
          type="button"
          disabled
          className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm font-medium text-slate-500"
        >
          <Lock className="h-4 w-4" />
          <span>Đang xử lý giao dịch...</span>
        </button>
      );
    }

    // 6. Ví hiện tại đã bỏ phiếu rồi
    if (hasCurrentWalletVoted) {
      // Nếu bật công tắc "Mở khóa test chặn từ Contract" -> Cho phép bấm lần 2 để chứng minh Contract Revert
      if (unlockContractRevertTest) {
        return (
          <button
            type="button"
            onClick={() => onCastVote(candidate.id)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-500/20 to-rose-500/20 px-4 py-3 text-sm font-bold text-amber-200 transition hover:border-amber-300/70 hover:from-amber-500/30 hover:to-rose-500/30 active:scale-[0.99]"
          >
            <FlaskConical className="h-4 w-4 text-amber-300" />
            <span>Thử vote lần 2 (Test Contract Revert)</span>
          </button>
        );
      }

      return (
        <button
          type="button"
          disabled
          className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-slate-800/60 px-3.5 py-3 text-xs font-semibold text-slate-400 sm:text-sm"
        >
          <Lock className="h-4 w-4 shrink-0 text-slate-500" />
          <span>Ví này đã bỏ phiếu — Không thể vote lần 2</span>
        </button>
      );
    }

    // 7. Sẵn sàng bỏ phiếu
    return (
      <button
        type="button"
        onClick={() => onCastVote(candidate.id)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-indigo-400 hover:shadow-indigo-500/40 active:scale-[0.99]"
      >
        <Vote className="h-4 w-4" />
        <span>Bỏ phiếu ngay</span>
      </button>
    );
  };

  return (
    <article
      className={`glass-panel glass-panel-hover relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 ${
        isLeading && totalVotes > 0
          ? 'ring-1 ring-emerald-400/35'
          : ''
      }`}
    >
      {/* Thanh viền phát sáng nhẹ cho ứng viên dẫn đầu */}
      {isLeading && totalVotes > 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent" />
      )}

      <div>
        {/* Hàng nhãn Mã số ID & Huy hiệu dẫn đầu */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-lg border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 font-mono text-xs font-bold text-indigo-300 tabular-nums">
            ID #{String(candidate.id).padStart(2, '0')}
          </span>

          {isLeading && totalVotes > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              <Award className="h-3.5 w-3.5" />
              <span>Đang dẫn đầu</span>
            </span>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              {candidate.roleTag}
            </span>
          )}
        </div>

        {/* Avatar chữ viết tắt & Tên ứng viên + Mô tả */}
        <div className="mt-5 flex items-center gap-3.5">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${avatarGradient} text-base font-extrabold text-white shadow-lg`}
          >
            {getInitials(candidate.name)}
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-xl font-extrabold tracking-tight text-white">
              {candidate.name}
            </h3>
            <p className="truncate text-xs font-medium text-indigo-300/90">
              {candidate.roleTag}
            </p>
          </div>
        </div>

        <p className="mt-3.5 line-clamp-3 text-sm leading-relaxed text-slate-300/90">
          {candidate.description}
        </p>
      </div>

      {/* Bộ đếm số phiếu & Thanh tỷ lệ phần trăm động */}
      <div className="mt-6 space-y-5 border-t border-white/[0.07] pt-5">
        <div>
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="font-mono text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                {candidate.voteCount.toLocaleString('vi-VN')}
              </span>
              <span className="ml-1.5 text-xs font-medium text-slate-400 sm:text-sm">
                phiếu bầu
              </span>
            </div>

            <span
              className={`font-mono text-base font-bold tabular-nums sm:text-lg ${
                isLeading && totalVotes > 0
                  ? 'text-emerald-300'
                  : 'text-indigo-300'
              }`}
            >
              {formattedPct}%
            </span>
          </div>

          {/* Animated Progress Bar */}
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 p-[1px]">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                isLeading && totalVotes > 0
                  ? 'bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400'
                  : 'bg-gradient-to-r from-indigo-600 to-indigo-400'
              }`}
              style={{
                width: `${Math.max(percentage, candidate.voteCount > 0 ? 4 : 0)}%`,
              }}
            />
          </div>
        </div>

        {/* Nút Bỏ phiếu 5 trạng thái */}
        {renderVoteActionButton()}
      </div>
    </article>
  );
};
