export interface ParsedWeb3Error {
  title: string;
  description: string;
  isUserRejected: boolean;
  isContractRevert: boolean;
}

function extractRawErrorText(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error;

  if (typeof error === 'object') {
    const err = error as Record<string, unknown>;
    const parts: string[] = [];

    if (typeof err.reason === 'string') parts.push(err.reason);
    if (typeof err.shortMessage === 'string') parts.push(err.shortMessage);
    if (typeof err.message === 'string') parts.push(err.message);

    if (err.info && typeof err.info === 'object') {
      const info = err.info as Record<string, unknown>;
      if (info.error && typeof info.error === 'object') {
        const inner = info.error as Record<string, unknown>;
        if (typeof inner.message === 'string') parts.push(inner.message);
        if (inner.data && typeof inner.data === 'object') {
          const innerData = inner.data as Record<string, unknown>;
          if (typeof innerData.message === 'string') {
            parts.push(innerData.message);
          }
        }
      }
    }

    if (err.error && typeof err.error === 'object') {
      const nested = err.error as Record<string, unknown>;
      if (typeof nested.message === 'string') parts.push(nested.message);
    }

    return parts.join(' | ');
  }

  return String(error);
}

export function parseWeb3Error(
  error: unknown,
  fallbackRevertReason?: string
): ParsedWeb3Error {
  const errObj =
    error && typeof error === 'object'
      ? (error as Record<string, unknown>)
      : {};
  const code = errObj.code;
  const rawText = `${extractRawErrorText(error)} ${fallbackRevertReason || ''}`;
  const lower = rawText.toLowerCase();

  // 1. Người dùng bấm Hủy / Từ chối trên cửa sổ MetaMask
  if (
    code === 'ACTION_REJECTED' ||
    code === 4001 ||
    lower.includes('user rejected') ||
    lower.includes('user denied') ||
    lower.includes('rejected the request')
  ) {
    return {
      title: 'Đã hủy xác nhận giao dịch',
      description:
        'Bạn đã bấm Từ chối trên cửa sổ MetaMask. Phiếu bầu chưa được gửi lên Blockchain.',
      isUserRejected: true,
      isContractRevert: false,
    };
  }

  // 2. Smart Contract revert: Ví đã bỏ phiếu rồi (Voting.sol dòng 37)
  if (
    lower.includes('ban da thuc hien bo phieu roi') ||
    lower.includes('already voted')
  ) {
    return {
      title: 'Smart Contract từ chối (Revert)',
      description:
        'Hợp đồng thông minh đã chặn giao dịch với lý do: "Bạn đã thực hiện bỏ phiếu rồi!" (hasVoted[msg.sender] == true). Mỗi địa chỉ ví chỉ được bỏ phiếu duy nhất 1 lần.',
      isUserRejected: false,
      isContractRevert: true,
    };
  }

  // 3. Smart Contract revert: Ứng cử viên không hợp lệ (Voting.sol dòng 38)
  if (lower.includes('ung cu vien khong hop le')) {
    return {
      title: 'Ứng cử viên không hợp lệ (Revert)',
      description:
        'Smart Contract từ chối giao dịch: Mã số ứng cử viên không tồn tại trên chuỗi khối.',
      isUserRejected: false,
      isContractRevert: true,
    };
  }

  // 4. Lỗi lệch Nonce trên MetaMask sau khi khởi động lại Hardhat Node
  if (
    code === 'NONCE_EXPIRED' ||
    lower.includes('nonce too high') ||
    lower.includes('nonce has already been used') ||
    lower.includes('invalid account nonce')
  ) {
    return {
      title: 'Lệch bộ đếm Nonce trên MetaMask',
      description:
        'Hardhat Node vừa được khởi động lại khiến Nonce trên MetaMask bị lệch. Vui lòng mở MetaMask → Cài đặt → Nâng cao → "Xóa dữ liệu tab hoạt động" (Clear activity tab data) rồi thử lại.',
      isUserRejected: false,
      isContractRevert: false,
    };
  }

  // 5. Không đủ ETH trả phí Gas
  if (code === 'INSUFFICIENT_FUNDS' || lower.includes('insufficient funds')) {
    return {
      title: 'Số dư ETH không đủ phí Gas',
      description:
        'Ví hiện tại không đủ ETH để thanh toán phí thực thi giao dịch. Hãy dùng một trong các tài khoản ví mặc định của Hardhat (10,000 ETH).',
      isUserRejected: false,
      isContractRevert: false,
    };
  }

  // 6. Mất kết nối RPC Localhost
  if (
    code === 'NETWORK_ERROR' ||
    lower.includes('failed to fetch') ||
    lower.includes('network error') ||
    lower.includes('econnrefused') ||
    lower.includes('could not coalesce') && lower.includes('fetch')
  ) {
    return {
      title: 'Mất kết nối tới Hardhat Node',
      description:
        'Không thể kết nối tới RPC http://127.0.0.1:8545. Hãy đảm bảo Terminal 1 đang chạy lệnh "npx hardhat node" hoặc chuyển sang Chế độ Demo Giả lập.',
      isUserRejected: false,
      isContractRevert: false,
    };
  }

  // 7. Các lỗi Revert khác từ EVM / Smart Contract
  if (
    code === 'CALL_EXCEPTION' ||
    lower.includes('execution reverted') ||
    lower.includes('reverted') ||
    lower.includes('vm exception')
  ) {
    const customReason =
      typeof errObj.reason === 'string' && errObj.reason.trim()
        ? errObj.reason.trim()
        : fallbackRevertReason;

    return {
      title: 'Giao dịch bị Smart Contract từ chối (Revert)',
      description: customReason
        ? `Smart Contract đã hoàn tác giao dịch với thông báo: "${customReason}".`
        : 'Giao dịch không thỏa mãn điều kiện kiểm tra require(...) trong Smart Contract và đã bị hoàn tác an toàn.',
      isUserRejected: false,
      isContractRevert: true,
    };
  }

  // 8. Đang có yêu cầu chờ trên MetaMask (-32002)
  if (code === -32002 || lower.includes('already pending')) {
    return {
      title: 'Đang chờ xử lý trên MetaMask',
      description:
        'Một yêu cầu kết nối hoặc xác nhận đang mở sẵn trong tiện ích MetaMask. Hãy bấm vào biểu tượng cáo MetaMask trên trình duyệt để tiếp tục.',
      isUserRejected: false,
      isContractRevert: false,
    };
  }

  return {
    title: 'Không thể hoàn tất thao tác',
    description:
      'Đã xảy ra sự cố khi giao tiếp với ví hoặc chuỗi khối. Vui lòng kiểm tra kết nối MetaMask và mạng Hardhat Localhost (31337).',
    isUserRejected: false,
    isContractRevert: false,
  };
}
