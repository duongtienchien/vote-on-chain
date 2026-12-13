import React, { useMemo, useState } from 'react';
import { ShieldCheck, Sparkles, Vote } from 'lucide-react';
import { useVotingDApp } from './hooks/useVotingDApp';
import { Navbar } from './components/Navbar';
import { WrongNetworkBanner } from './components/WrongNetworkBanner';
import { StatsOverview } from './components/StatsOverview';
import { DemoControlPanel } from './components/DemoControlPanel';
import { CandidateCard } from './components/CandidateCard';
import { CandidateSkeleton } from './components/CandidateSkeleton';
import { LiveEventsFeed } from './components/LiveEventsFeed';
import { ContractConfigModal } from './components/ContractConfigModal';
import { ToastContainer } from './components/ToastContainer';
import { LocalFaucet } from './components/LocalFaucet';
import { ExportResults } from './components/ExportResults';
export const App: React.FC = () => {
  const {
    mode,
    switchAppMode,
    contractAddress,
    updateContractAddress,
    defaultConfigAddress,
    account,
    balanceEth,
    chainId,
    isWrongNetwork,
    isConnectingWallet,
    isSwitchingNetwork,
    connectWallet,
    disconnectWallet,
    switchToHardhatNetwork,
    mockWallets,
    mockWalletIndex,
    selectMockWallet,
    resetMockData,
    candidates,
    totalVotes,
    hasCurrentWalletVoted,
    eventLogs,
    isLoadingData,
    chainStatus,
    refreshVotingData,
    activeVote,
    castVote,
    unlockContractRevertTest,
    setUnlockContractRevertTest,
    lastRevertAlert,
    clearRevertAlert,
    toasts,
    dismissToast,
  } = useVotingDApp();

  const [isContractModalOpen, setIsContractModalOpen] = useState(false);

  // Tính số phiếu cao nhất để gắn huy hiệu "Đang dẫn đầu"
  const maxVotes = useMemo(() => {
    if (candidates.length === 0) return 0;
    return Math.max(...candidates.map((c) => c.voteCount));
  }, [candidates]);

  return (
    <div className="bg-governance-mesh min-h-screen flex flex-col text-slate-100">
      {/* Thanh điều hướng & Quản lý Ví MetaMask */}
      <Navbar
        mode={mode}
        onSwitchMode={switchAppMode}
        account={account}
        balanceEth={balanceEth}
        chainId={chainId}
        isWrongNetwork={isWrongNetwork}
        hasCurrentWalletVoted={hasCurrentWalletVoted}
        isConnectingWallet={isConnectingWallet}
        isSwitchingNetwork={isSwitchingNetwork}
        onConnectWallet={connectWallet}
        onDisconnectWallet={disconnectWallet}
        onSwitchNetwork={switchToHardhatNetwork}
      />

      {/* Ngăn xếp thông báo Toast */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Nội dung chính */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Header chuẩn Governance Snapshot / Tally */}
        <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-indigo-950/45 via-[#0D1424]/90 to-emerald-950/30 p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Hợp đồng thông minh bất biến • Solidity ^0.8.20</span>
                {mode === 'mock' && (
                  <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    <Sparkles className="h-3 w-3" />
                    Chế độ Demo Giả lập
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                Phiên Biểu Quyết Phi Tập Trung{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  Vote on Chain
                </span>
              </h1>

              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Mọi phiếu bầu được xác thực bằng chữ ký số qua ví{' '}
                <strong className="text-white">MetaMask</strong>, lưu trữ minh
                bạch trên chuỗi khối và tự động ngăn chặn gian lận bỏ phiếu hai
                lần thông qua cơ chế{' '}
                <code className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-xs text-emerald-300">
                  mapping(address =&gt; bool) hasVoted
                </code>
                .
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 self-start rounded-2xl border border-white/[0.08] bg-black/30 px-4 py-3 lg:self-auto">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                <Vote className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">
                  Quy tắc đồng thuận
                </div>
                <div className="text-sm font-bold text-white">
                  01 Địa chỉ Ví = 01 Phiếu Bầu
                </div>
                <div className="text-[11px] text-emerald-300">
                  Cập nhật sự kiện Voted tức thì
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cảnh báo Sai mạng hoặc Hướng dẫn bật Hardhat Node */}
        <WrongNetworkBanner
          isWrongNetwork={isWrongNetwork}
          currentChainId={chainId}
          isSwitchingNetwork={isSwitchingNetwork}
          onSwitchNetwork={switchToHardhatNetwork}
          chainStatus={chainStatus}
          isOnChainMode={mode === 'onchain'}
          contractAddress={contractAddress}
          onRetryConnection={() => void refreshVotingData()}
          onSwitchToMockMode={() => switchAppMode('mock')}
          onOpenContractModal={() => setIsContractModalOpen(true)}
        />

        {/* 4 Thẻ chỉ số tổng quan KPI */}
        <StatsOverview
          totalVotes={totalVotes}
          candidatesCount={candidates.length}
          account={account}
          hasCurrentWalletVoted={hasCurrentWalletVoted}
          contractAddress={contractAddress}
          mode={mode}
          isLoading={isLoadingData}
          onOpenContractConfig={() => setIsContractModalOpen(true)}
        />
{/* Công cụ hỗ trợ Blockchain - Hiếu */}
<section className="space-y-4">
  <div>
    <h2 className="text-lg font-bold text-white">
      Công cụ hỗ trợ bình chọn
    </h2>

    <p className="mt-1 text-sm text-slate-400">
      Quản lý ETH thử nghiệm và xuất kết quả thống kê.
    </p>
  </div>

  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
    <LocalFaucet
      key={`${mode}-${account}-${chainId}`}
      account={account}
      balanceEth={balanceEth}
      chainId={chainId}
      mode={mode}
      onRefresh={() => void refreshVotingData()}
    />

    <ExportResults
      candidates={candidates}
      totalVotes={totalVotes}
      mode={mode}
      contractAddress={contractAddress}
    />
  </div>
</section>
        {/* Bảng điều khiển Demo & Công tắc test chặn từ Smart Contract */}
        <DemoControlPanel
          mode={mode}
          mockWallets={mockWallets}
          mockWalletIndex={mockWalletIndex}
          onSelectMockWallet={selectMockWallet}
          onResetMockData={resetMockData}
          unlockContractRevertTest={unlockContractRevertTest}
          onToggleUnlockRevertTest={setUnlockContractRevertTest}
          hasCurrentWalletVoted={hasCurrentWalletVoted}
          lastRevertAlert={lastRevertAlert}
          onClearRevertAlert={clearRevertAlert}
          onRefreshData={() => void refreshVotingData()}
          isLoadingData={isLoadingData}
        />

        {/* Danh sách Thẻ ứng cử viên */}
        <section aria-label="Danh sách ứng cử viên">
          {isLoadingData ? (
            <CandidateSkeleton />
          ) : candidates.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {candidates.map((candidate) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  totalVotes={totalVotes}
                  isLeading={
                    maxVotes > 0 && candidate.voteCount === maxVotes
                  }
                  account={account}
                  isWrongNetwork={isWrongNetwork}
                  hasCurrentWalletVoted={hasCurrentWalletVoted}
                  unlockContractRevertTest={unlockContractRevertTest}
                  activeVote={activeVote}
                  onCastVote={(id) => void castVote(id)}
                  onConnectWallet={() => void connectWallet()}
                  onSwitchNetwork={() => void switchToHardhatNetwork()}
                />
              ))}
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-10 text-center">
              <p className="text-base font-bold text-slate-200">
                Chưa tải được danh sách ứng cử viên từ Smart Contract
              </p>
              <p className="mt-1.5 text-sm text-slate-400">
                Hãy kiểm tra kết nối Hardhat Localhost (8545) hoặc bấm chuyển
                sang{' '}
                <button
                  type="button"
                  onClick={() => switchAppMode('mock')}
                  className="font-semibold text-amber-300 underline underline-offset-4 hover:text-amber-200"
                >
                  Chế độ Demo Giả lập
                </button>{' '}
                để xem và thao tác thử ngay lập tức.
              </p>
            </div>
          )}
        </section>

        {/* Bảng Nhật ký bỏ phiếu trực tiếp (On-Chain Events) */}
        <LiveEventsFeed
          events={eventLogs}
          currentAccount={account}
          isListening={mode === 'mock' || chainStatus === 'ready'}
        />
      </main>

      {/* Footer chuẩn đồ án học thuật */}
      <footer className="mt-12 border-t border-white/[0.06] bg-[#070A12]/80 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div>
            <strong className="text-slate-200">Vote on Chain DApp</strong> • Đồ
            án môn Lập trình Blockchain (Hardhat + Ethers.js v6 + React +
            TypeScript)
          </div>
          <div className="font-mono text-[11px] text-slate-500">
            Chain ID: 31337 • Giao diện DApp phát triển bởi Sơn
          </div>
        </div>
      </footer>

      {/* Modal Cấu hình địa chỉ Contract & Kiểm tra ABI */}
      <ContractConfigModal
        isOpen={isContractModalOpen}
        currentAddress={contractAddress}
        defaultConfigAddress={defaultConfigAddress}
        onClose={() => setIsContractModalOpen(false)}
        onSaveAddress={updateContractAddress}
      />
    </div>
  );
};

export default App;
