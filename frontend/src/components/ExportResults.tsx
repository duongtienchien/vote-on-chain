import { Download, FileSpreadsheet } from 'lucide-react';
import type { Candidate, AppMode } from '../types/voting';

interface Props {
  candidates: Candidate[];
  totalVotes: number;
  mode: AppMode;
  contractAddress: string;
}

export function ExportResults({
  candidates,
  totalVotes,
  mode,
  contractAddress,
}: Props) {

  function escapeCsv(value: string | number) {
    let text = String(value);

    // Ngăn Excel thực thi công thức từ dữ liệu văn bản
    if (/^[\s]*[=+\-@]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const rows: (string | number)[][] = [
      ['VOTE ON CHAIN - KET QUA BINH CHON'],
      ['Che do', mode === 'onchain' ? 'On-chain' : 'Mock Demo'],
      ['Smart Contract', mode === 'onchain' ? contractAddress : 'N/A'],
      ['Thoi gian', new Date().toISOString()],
      ['Tong so phieu', totalVotes],
      [],
      ['ID', 'Ung cu vien', 'So phieu', 'Ty le (%)'],
    ];

    candidates.forEach((candidate) => {
      const percentage = totalVotes > 0
        ? candidate.voteCount / totalVotes * 100
        : 0;

      rows.push([
        candidate.id,
        candidate.name,
        candidate.voteCount,
        percentage.toFixed(2),
      ]);
    });

    const csv = rows
      .map((row) => row.map(escapeCsv).join(','))
      .join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `voting-results-${mode}-${Date.now()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="glass-panel rounded-2xl border border-white/10 p-5">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-indigo-500/15 p-3 text-indigo-300">
          <FileSpreadsheet className="h-6 w-6" />
        </div>

        <div>
          <h3 className="font-bold text-white">
            Xuất kết quả bình chọn
          </h3>

          <p className="text-xs text-slate-400">
            Tải dữ liệu thống kê dưới dạng CSV
          </p>
        </div>
      </div>

      <div className="my-5 rounded-xl bg-black/20 p-4">
        <p className="text-xs text-slate-400">
          Tổng số phiếu hiện tại
        </p>

        <p className="mt-1 text-2xl font-bold text-indigo-300">
          {totalVotes} phiếu
        </p>
      </div>

      <button
        type="button"
        disabled={candidates.length === 0}
        onClick={exportCsv}
        className="flex w-full items-center justify-center
          gap-2 rounded-xl bg-indigo-600 px-4 py-3
          text-sm font-semibold text-white
          hover:bg-indigo-500 disabled:cursor-not-allowed
          disabled:opacity-40"
      >
        <Download className="h-4 w-4" />
        Xuất file CSV
      </button>

      <p className="mt-3 text-[11px] text-slate-500">
        Nguồn dữ liệu: {
          mode === 'onchain' ? 'Blockchain' : 'Demo giả lập'
        }
      </p>

      <p className="mt-1 text-[11px] text-slate-500">
        Có thể mở bằng Microsoft Excel.
      </p>
    </div>
  );
}