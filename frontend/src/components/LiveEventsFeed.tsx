import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Blocks,
  Check,
  Copy,
  Radio,
  Sparkles,
} from 'lucide-react';
import { VoteEventLog } from '../types/voting';
import {
  formatTimestamp,
  shortenAddress,
  shortenTxHash,
} from '../utils/format';

interface LiveEventsFeedProps {
  events: VoteEventLog[];
  currentAccount: string | null;
  isListening: boolean;
}

export const LiveEventsFeed: React.FC<LiveEventsFeedProps> = ({
  events,
  currentAccount,
  isListening,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyHash = async (id: string, txHash: string) => {
    if (!txHash) return;
    try {
      await navigator.clipboard.writeText(txHash);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Bỏ qua lỗi clipboard
    }
  };

  return (
    <section
      aria-label="Nhật ký bỏ phiếu trực tiếp On-Chain"
      className="glass-panel overflow-hidden rounded-2xl"
    >
      {/* Header bảng sự kiện On-Chain */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-300">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white sm:text-lg">
                Nhật ký bỏ phiếu trực tiếp (On-Chain Events)
              </h2>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-300 tabular-nums">
                {events.length} sự kiện
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Lắng nghe thời gian thực qua{' '}
              <code className="font-mono text-indigo-300">
                contract.on(&quot;Voted&quot;, (voter, candidateId) =&gt; ...)
              </code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 sm:self-auto">
          <Radio
            className={`h-3.5 w-3.5 ${isListening ? 'animate-pulse text-emerald-400' : 'text-slate-400'}`}
          />
          <span>
            {isListening
              ? 'Đang lắng nghe sự kiện Voted trực tiếp'
              : 'Đang chờ kết nối Contract'}
          </span>
        </div>
      </div>

      {/* Danh sách sự kiện Voted */}
      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
            <Blocks className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-200">
            Chưa có sự kiện bỏ phiếu nào được ghi nhận
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-400">
            Ngay khi Ví 1 hoặc Ví 2 thực hiện bỏ phiếu thành công, sự kiện{' '}
            <code className="font-mono text-indigo-300">Voted</code> từ Smart
            Contract sẽ xuất hiện tức thì tại đây mà không cần tải lại trang.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] max-h-[380px] overflow-y-auto">
          {events.map((ev) => {
            const isMine =
              Boolean(currentAccount) &&
              ev.voter.toLowerCase() === currentAccount?.toLowerCase();

            return (
              <div
                key={ev.id}
                className={`flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:px-6 ${
                  ev.isLive ? 'bg-emerald-500/[0.04]' : ''
                }`}
              >
                <div className="flex flex-wrap items-center gap-2.5 text-sm">
                  {ev.isLive && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      <Sparkles className="h-3 w-3" />
                      Real-time
                    </span>
                  )}

                  <span className="rounded-lg border border-white/[0.08] bg-black/30 px-2.5 py-1 font-mono text-xs font-semibold text-slate-200">
                    {shortenAddress(ev.voter)}
                  </span>

                  {isMine && (
                    <span className="rounded-md border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">
                      Ví đang chọn
                    </span>
                  )}

                  <ArrowRight className="h-3.5 w-3.5 text-slate-500" />

                  <span className="text-xs text-slate-400">đã bầu cho</span>

                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-1 text-xs font-bold text-indigo-200">
                    <span className="font-mono text-indigo-300 tabular-nums">
                      #{String(ev.candidateId).padStart(2, '0')}
                    </span>
                    <span>{ev.candidateName}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  {ev.blockNumber !== undefined && (
                    <span className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-1 font-mono tabular-nums text-slate-300">
                      Block #{ev.blockNumber}
                    </span>
                  )}

                  {ev.txHash && (
                    <button
                      type="button"
                      onClick={() => handleCopyHash(ev.id, ev.txHash)}
                      title="Sao chép Transaction Hash"
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-slate-300 transition hover:border-indigo-400/40 hover:text-white"
                    >
                      <span>Tx: {shortenTxHash(ev.txHash)}</span>
                      {copiedId === ev.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                  )}

                  <span className="font-mono tabular-nums text-slate-500">
                    {formatTimestamp(ev.timestamp)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
