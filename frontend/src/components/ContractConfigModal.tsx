import React, { useEffect, useState } from 'react';
import { isAddress } from 'ethers';
import {
  Check,
  FileCode2,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import { CONTRACT_ABI } from '../config/contract';

interface ContractConfigModalProps {
  isOpen: boolean;
  currentAddress: string;
  defaultConfigAddress: string;
  onClose: () => void;
  onSaveAddress: (addr: string) => void;
}

export const ContractConfigModal: React.FC<ContractConfigModalProps> = ({
  isOpen,
  currentAddress,
  defaultConfigAddress,
  onClose,
  onSaveAddress,
}) => {
  const [draftAddress, setDraftAddress] = useState(currentAddress);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setDraftAddress(currentAddress);
    setValidationError(null);
  }, [currentAddress, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftAddress.trim();
    if (!isAddress(trimmed)) {
      setValidationError(
        'Địa chỉ Ethereum không hợp lệ. Vui lòng nhập địa chỉ bắt đầu bằng 0x gồm 40 ký tự thập lục phân.'
      );
      return;
    }
    setValidationError(null);
    onSaveAddress(trimmed);
    onClose();
  };

  const handleRestoreDefault = () => {
    setDraftAddress(defaultConfigAddress);
    setValidationError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-modal-title"
    >
      <div className="glass-panel w-full max-w-2xl overflow-hidden rounded-2xl border-white/15 bg-[#0D1424]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300">
              <FileCode2 className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="contract-modal-title"
                className="text-base font-bold text-white"
              >
                Cấu hình Smart Contract & ABI (Voting.sol)
              </h3>
              <p className="text-xs text-slate-400">
                Đồng bộ từ{' '}
                <code className="font-mono text-indigo-300">
                  frontend/src/config/contract.ts
                </code>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="contract-address-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Địa chỉ Smart Contract đang kết nối (Contract Address)
            </label>
            <p className="mt-1 text-xs text-slate-400">
              Nếu thành viên phụ trách Smart Contract deploy lại lần 2 và có địa
              chỉ mới, bạn có thể dán trực tiếp tại đây hoặc sửa trong{' '}
              <code className="font-mono text-slate-200">
                src/config/contract.ts
              </code>
              .
            </p>

            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="contract-address-input"
                type="text"
                value={draftAddress}
                onChange={(e) => {
                  setDraftAddress(e.target.value);
                  setValidationError(null);
                }}
                placeholder="0x5FbDB2315678afecb367f032d93F642f64180aa3"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleRestoreDefault}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Mặc định</span>
              </button>
            </div>

            {validationError && (
              <p className="mt-2 text-xs font-medium text-rose-400">
                {validationError}
              </p>
            )}
          </div>

          {/* Tóm tắt Interface đã đồng bộ từ artifacts/contracts/Voting.sol/Voting.json */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Chuẩn Interface ABI đã đồng bộ ({CONTRACT_ABI.length} mục)
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                Khớp 100% Voting.sol
              </span>
            </div>

            <div className="mt-2 space-y-1.5 rounded-xl border border-white/[0.08] bg-black/40 p-3.5 font-mono text-xs text-slate-300">
              <div>
                <span className="text-indigo-400">function</span>{' '}
                getAllCandidates() <span className="text-slate-500">view returns</span>{' '}
                (Candidate[] memory)
              </div>
              <div>
                <span className="text-indigo-400">function</span> vote(uint256
                _candidateId) <span className="text-slate-500">public</span>
              </div>
              <div>
                <span className="text-indigo-400">function</span>{' '}
                hasVoted(address voter){' '}
                <span className="text-slate-500">view returns</span> (bool)
              </div>
              <div>
                <span className="text-emerald-400">event</span> Voted(address{' '}
                <span className="text-amber-300">indexed</span> voter, uint256
                candidateId)
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.1]"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              <Save className="h-4 w-4" />
              <span>Áp dụng địa chỉ Contract</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
