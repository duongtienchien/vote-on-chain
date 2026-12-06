import { formatEther } from 'ethers';

export function shortenAddress(address?: string | null): string {
  if (!address) return '';
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function shortenTxHash(hash?: string | null): string {
  if (!hash) return '';
  if (hash.length < 16) return hash;
  return `${hash.slice(0, 10)}...${hash.slice(-6)}`;
}

export function formatEthBalance(weiBalance: bigint): string {
  try {
    const ethStr = formatEther(weiBalance);
    const num = Number.parseFloat(ethStr);
    if (Number.isNaN(num)) return '0.0000';
    if (num >= 1000) {
      return num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    });
  } catch {
    return '0.0000';
  }
}

export function formatTimestamp(ts: number): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(ts));
}

const CANDIDATE_PROFILES: Record<
  number,
  { roleTag: string; description: string }
> = {
  1: {
    roleTag: 'Đề xuất Quản trị & Minh bạch',
    description:
      'Tiên phong xây dựng cơ chế biểu quyết mở trên chuỗi khối, công khai ngân sách học thuật và kiểm toán dữ liệu thời gian thực.',
  },
  2: {
    roleTag: 'Đề xuất Hạ tầng & Tối ưu Gas',
    description:
      'Tập trung tối ưu hóa hiệu năng Smart Contract, giảm thiểu chi phí giao dịch và nâng cao trải nghiệm người dùng Web3.',
  },
  3: {
    roleTag: 'Đề xuất Bảo mật & Cộng đồng',
    description:
      'Tăng cường an toàn hợp đồng thông minh, chuẩn hóa quy trình kiểm thử tự động và mở rộng mạng lưới sinh viên nghiên cứu.',
  },
};

export function getCandidateProfile(
  id: number,
  name: string
): { roleTag: string; description: string } {
  if (CANDIDATE_PROFILES[id]) {
    return CANDIDATE_PROFILES[id];
  }
  return {
    roleTag: `Ứng cử viên chính thức #${String(id).padStart(2, '0')}`,
    description: `Ứng cử viên "${name}" tham gia phiên bỏ phiếu phi tập trung minh bạch trên mạng lưới Ethereum / Hardhat.`,
  };
}
