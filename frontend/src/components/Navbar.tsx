import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  LogOut,
  Radio,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { HARDHAT_CHAIN_ID_DEC } from '../config/contract';
import { AppMode } from '../types/voting';
import { shortenAddress } from '../utils/format';

interface NavbarProps {
  mode: AppMode;
  onSwitchMode: (mode: AppMode) => void;
  account: string | null;
  balanceEth: string;
  chainId: number | null;
  isWrongNetwork: boolean;
  hasCurrentWalletVoted: boolean;
  isConnectingWallet: boolean;
  isSwitchingNetwork: boolean;
  onConnectWallet: () => void;
  onDisconnectWallet: () => void;
  onSwitchNetwork: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  mode,
  onSwitchMode,
  account,
  balanceEth,
  chainId,
  isWrongNetwork,
  hasCurrentWalletVoted,
  isConnectingWallet,
  isSwitchingNetwork,
  onConnectWallet,
  onDisconnectWallet,
  onSwitchNetwork,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#090D16]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Cụm thương hiệu Vote on Chain */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-emerald-500 p-[1px] shadow-lg shadow-indigo-500/20">
            <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0B101D]">
              <svg
                className="h-6 w-6"
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6 14.5L11.5 20L22 8.5"
                  stroke="url(#voteGrad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <defs>
                  <linearGradient
                    id="voteGrad"
                    x1="6"
                    y1="8.5"
                    x2="22"
                    y2="20"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#818CF8" />
                    <stop offset="1" stopColor="#34D399" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white sm:text-xl">
                Vote on Chain
              </span>
              <span className="hidden rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300 sm:inline-block">
                Governance
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Hệ thống biểu quyết minh bạch trên Ethereum / Hardhat
            </p>
          </div>
        </div>

        {/* Cụm điều khiển Chế độ + Mạng + Thẻ Ví */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Công tắc Chế độ On-Chain Thật / Demo Giả lập */}
          <div
            className="flex items-center rounded-xl border border-white/[0.08] bg-[#0E1525] p-1"
            role="group"
            aria-label="Chế độ vận hành"
          >
            <button
              type="button"
              onClick={() => onSwitchMode('onchain')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                mode === 'onchain'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>On-Chain Thật</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('mock')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                mode === 'mock'
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Demo Giả lập</span>
            </button>
          </div>

          {/* Huy hiệu Mạng Blockchain */}
          {mode === 'mock' ? (
            <div className="hidden items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 md:flex">
              <Cpu className="h-3.5 w-3.5 text-amber-400" />
              <span>Mạng Giả lập Offline (31337)</span>
            </div>
          ) : isWrongNetwork ? (
            <button
              type="button"
              onClick={onSwitchNetwork}
              disabled={isSwitchingNetwork}
              className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60"
            >
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>
                {isSwitchingNetwork
                  ? 'Đang chuyển mạng...'
                  : `Chuyển sang Hardhat (${HARDHAT_CHAIN_ID_DEC})`}
              </span>
            </button>
          ) : (
            <div className="hidden items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] px-3 py-2 text-xs font-medium text-emerald-300 lg:flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>
                Hardhat Localhost •{' '}
                <strong className="font-mono tabular-nums">
                  {chainId ?? HARDHAT_CHAIN_ID_DEC}
                </strong>
              </span>
            </div>
          )}

          {/* Thẻ Ví đang kết nối hoặc Nút Kết nối MetaMask */}
          {!account ? (
            <button
              type="button"
              onClick={onConnectWallet}
              disabled={isConnectingWallet}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-500 hover:to-indigo-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Wallet className="h-4 w-4" />
              <span>
                {isConnectingWallet
                  ? 'Đang kết nối ví...'
                  : 'Kết nối MetaMask'}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#101829]/90 p-1.5 pl-3 shadow-inner">
              {/* Huy hiệu trạng thái bỏ phiếu của ví */}
              <span
                className={`hidden items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                  hasCurrentWalletVoted
                    ? 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                    : 'border border-sky-400/25 bg-sky-500/15 text-sky-300'
                }`}
              >
                {hasCurrentWalletVoted ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Đã bỏ phiếu</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" />
                    <span>Chưa bỏ phiếu</span>
                  </>
                )}
              </span>

              {/* Số dư ETH */}
              <div className="hidden border-l border-white/[0.08] pl-2.5 pr-1 text-xs font-semibold text-slate-200 md:block">
                <span className="font-mono tabular-nums">{balanceEth}</span>{' '}
                <span className="text-slate-400">ETH</span>
              </div>

              {/* Địa chỉ rút gọn + Copy 1 chạm */}
              <button
                type="button"
                onClick={handleCopyAddress}
                title="Sao chép địa chỉ ví đầy đủ"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs font-medium text-slate-100 transition hover:border-indigo-400/40 hover:bg-indigo-500/10"
              >
                <span>{shortenAddress(account)}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>

              {/* Nút Ngắt kết nối ví */}
              {mode === 'onchain' && (
                <button
                  type="button"
                  onClick={onDisconnectWallet}
                  title="Ngắt kết nối ví khỏi giao diện"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-slate-400 transition hover:border-rose-500/30 hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
