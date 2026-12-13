import { useState } from 'react';
import { Wallet, Coins, LoaderCircle } from 'lucide-react';
import { ethers } from 'ethers';
import type { AppMode } from '../types/voting';

interface Props {
  account: string | null;
  balanceEth: string;
  chainId: number | null;
  mode: AppMode;
  onRefresh: () => void;
}

export function LocalFaucet({
  account,
  balanceEth,
  chainId,
  mode,
  onRefresh,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const canFund =
    !!account &&
    mode === 'onchain' &&
    chainId === 31337;

  async function fundWallet() {
    if (!canFund || !account) return;

    try {
      setLoading(true);
      setMessage('');
      setIsError(false);

      // Chỉ kết nối Hardhat trên máy local
      const provider = new ethers.JsonRpcProvider(
        'http://127.0.0.1:8545'
      );

      const network = await provider.getNetwork();

      if (network.chainId !== 31337n) {
        throw new Error('Không phải mạng Hardhat Local!');
      }

      const address = ethers.getAddress(account);
      const oldBalance = await provider.getBalance(address);

      const targetBalance = ethers.parseEther('100');

      if (oldBalance >= targetBalance) {
        setMessage('Ví đã có đủ 100 ETH thử nghiệm.');
        onRefresh();
        return;
      }

      await provider.send('hardhat_setBalance', [
        address,
        ethers.toQuantity(targetBalance),
      ]);
      await provider.send('evm_mine', []);

      const newBalance = await provider.getBalance(address);

      setMessage(
        `Cấp ETH thành công! Số dư: ${
          ethers.formatEther(newBalance)
        } ETH`
      );

      onRefresh();
    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : 'Không thể cấp ETH thử nghiệm.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-panel rounded-2xl border border-white/10 p-5">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-emerald-500/15 p-3 text-emerald-300">
          <Wallet className="h-6 w-6" />
        </div>

        <div>
          <h3 className="font-bold text-white">
            Local ETH Faucet
          </h3>

          <p className="text-xs text-slate-400">
            Cấp ETH thử nghiệm cho ví
          </p>
        </div>
      </div>

      <div className="my-5 rounded-xl bg-black/20 p-4">
        <p className="text-xs text-slate-400">
          Số dư hiện tại
        </p>

        <p className="mt-1 text-2xl font-bold text-emerald-300">
          {account ? Number(balanceEth).toFixed(4) : '0.00'} ETH
        </p>
      </div>

      <button
        type="button"
        disabled={!canFund || loading}
        onClick={() => void fundWallet()}
        className="flex w-full items-center justify-center
          gap-2 rounded-xl bg-emerald-600 px-4 py-3
          text-sm font-semibold text-white
          hover:bg-emerald-500 disabled:cursor-not-allowed
          disabled:opacity-40"
      >
        {loading ? (
          <LoaderCircle className="h-4 w-4 animate-spin" />
        ) : (
          <Coins className="h-4 w-4" />
        )}

        {loading ? 'Đang cấp ETH...' : 'Nhận 100 ETH test'}
      </button>

      {!canFund && (
        <p className="mt-3 text-xs text-amber-300">
          Vui lòng kết nối ví trên mạng Hardhat Local.
        </p>
      )}

      {message && (
        <p
          className={`mt-3 break-all text-xs ${
            isError ? 'text-red-400' : 'text-emerald-400'
          }`}
        >
          {message}
        </p>
      )}

      <p className="mt-3 text-[11px] text-slate-500">
        Chỉ dành cho mạng thử nghiệm. Không sử dụng tiền thật.
      </p>
    </div>
  );
}