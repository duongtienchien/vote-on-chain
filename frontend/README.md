# Vote on Chain — Giao diện DApp (Frontend)

Giao diện Web3 Governance cho đồ án **Vote on Chain** (Môn Lập trình Blockchain), được phát triển bằng **Vite + React 18 + TypeScript + Tailwind CSS + Ethers.js v6**.

## Tính năng nổi bật

1. **Kết nối MetaMask & Quản lý mạng tự động (`Chain ID: 31337`):**
   - Kết nối / Ngắt kết nối ví MetaMask 1 chạm.
   - Hiển thị địa chỉ rút gọn (`0x1234...5678`) kèm nút sao chép nhanh, số dư ETH (`tabular-nums`) và huy hiệu trạng thái bỏ phiếu (`Chưa bỏ phiếu` / `Đã bỏ phiếu`).
   - Lắng nghe sự kiện `accountsChanged` và `chainChanged` từ `window.ethereum`: khi chuyển đổi giữa **Ví 1** và **Ví 2** trên MetaMask, giao diện tự động đồng bộ ngay lập tức không cần tải lại trang (`F5`).
   - Tự động phát hiện sai mạng và hỗ trợ nút **Chuyển sang mạng Hardhat Localhost (31337)** (`wallet_switchEthereumChain` / `wallet_addEthereumChain`).

2. **Bảng chỉ số KPI & Danh sách ứng cử viên trực quan:**
   - 4 thẻ thống kê tổng quan: Tổng số phiếu toàn hệ thống, Số lượng ứng cử viên, Trạng thái ví hiện tại và Địa chỉ Smart Contract.
   - Thẻ ứng cử viên hiển thị mã số (`ID`), tên, mô tả đề xuất, bộ đếm phiếu `tabular-nums`, huy hiệu `Đang dẫn đầu` và thanh tỷ lệ phần trăm chuyển động mượt.

3. **Xử lý trọn vẹn 5 trạng thái giao dịch & Minh chứng chặn bỏ phiếu lần 2:**
   - Đầy đủ trạng thái nút bấm: `Bỏ phiếu ngay` -> `Đang chờ xác nhận trên MetaMask...` -> `Đang ghi lên Blockchain...` -> `Bỏ phiếu thành công!` -> `Ví này đã bỏ phiếu — Không thể vote lần 2`.
   - Tích hợp công tắc thuyết trình **"Mở khóa test chặn từ Contract"**: cho phép gửi thử giao dịch lần 2 lên chuỗi khối để chứng minh hàm `require(!hasVoted[msg.sender], "Ban da thuc hien bo phieu roi!")` trong `Voting.sol` chủ động `revert` giao dịch.
   - Bắt gọn mọi ngoại lệ (`ACTION_REJECTED`, `CALL_EXCEPTION`, lệch `Nonce` khi khởi động lại Hardhat Node, mất kết nối RPC) và hiển thị thông báo tiếng Việt rõ ràng.

4. **Cập nhật số phiếu thời gian thực (`Real-time Voted Event`):**
   - Lắng nghe trực tiếp sự kiện `Voted(address indexed voter, uint256 candidateId)` trên Smart Contract.
   - Tự động nhảy số phiếu, cập nhật thanh phần trăm và ghi vào **Nhật ký bỏ phiếu trực tiếp (On-Chain Events)** ngay khi có bất kỳ ví nào bỏ phiếu thành công; tự động hủy đăng ký listener khi unmount.

5. **Chế độ Demo Giả lập (Offline Mock) & Tách biệt cấu hình Contract:**
   - Toàn bộ `CONTRACT_ADDRESS` và `CONTRACT_ABI` nằm gọn tại [`src/config/contract.ts`](./src/config/contract.ts) (hỗ trợ cả biến môi trường `VITE_CONTRACT_ADDRESS` trong `.env` và đổi nhanh trên giao diện).
   - Có sẵn công tắc **Demo Giả lập** trên thanh điều hướng để kiểm thử giao diện với 3 ví mẫu ngay cả khi chưa bật Hardhat Node.

---

## Hướng dẫn khởi chạy nhanh (3 Terminal)

### Terminal 1 — Khởi chạy mạng cục bộ Hardhat Node (Thư mục gốc)

```bash
# Cài đặt thư viện lần đầu (dùng --legacy-peer-deps cho bộ plugin Hardhat)
npm install --legacy-peer-deps

# Biên dịch Smart Contract Voting.sol
npx hardhat compile

# Bật mạng Blockchain cục bộ tại http://127.0.0.1:8545 (Chain ID: 31337)
npx hardhat node
```

### Terminal 2 — Triển khai Smart Contract `Voting` (Thư mục gốc)

```bash
node scripts/deploy.js
```

> Lần deploy đầu tiên trên Hardhat Node mới sẽ xuất ra địa chỉ mặc định `0x5FbDB2315678afecb367f032d93F642f64180aa3` (đã được cấu hình sẵn trong `frontend/src/config/contract.ts`). Nếu deploy lại lần 2 có địa chỉ khác, cập nhật vào `frontend/src/config/contract.ts` hoặc bấm nút **ABI** trên giao diện để dán địa chỉ mới.

### Terminal 3 — Chạy Giao diện DApp (Thư mục `frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

## Công cụ hỗ trợ giao dịch và thống kê – Hiếu

### Local ETH Faucet

- Cấp ETH thử nghiệm trực tiếp trên giao diện DApp.
- Đưa số dư ví lên 100 ETH nếu số dư hiện tại thấp hơn 100 ETH.
- Kiểm tra mạng Hardhat Local với Chain ID 31337.
- Sử dụng hardhat_setBalance để cập nhật số dư.
- Tạo block mới bằng evm_mine nhằm hỗ trợ đồng bộ số dư với MetaMask.
- Chỉ phục vụ môi trường phát triển cục bộ.

### Export Voting Results

- Xuất kết quả bình chọn dưới định dạng CSV.
- Bao gồm ID ứng cử viên, tên, số phiếu và tỷ lệ bình chọn.
- Ghi nhận thời gian xuất, địa chỉ Smart Contract và chế độ hoạt động.
- Hỗ trợ UTF-8 BOM để mở bằng Microsoft Excel.
- Phòng ngừa CSV Formula Injection đối với dữ liệu văn bản.

### Transaction Preflight

- Kiểm tra mạng Blockchain trước khi gửi giao dịch.
- Kiểm tra tính hợp lệ bằng staticCall().
- Ước tính gas bằng estimateGas() và bổ sung 20% gas dự phòng.
- Kiểm tra số dư ETH có đủ trả phí giao dịch hay không.
- Đọc nonce và thông tin phí giao dịch phục vụ chẩn đoán lỗi.
- Giữ nguyên chức năng kiểm thử Revert và Event Listener của hệ thống.

### Kết quả kiểm thử

- Xuất kết quả CSV: Thành công.
- Kiểm tra số dư ETH: Thành công.
- Bỏ phiếu qua MetaMask sau khi tích hợp Preflight: Thành công.
- Cập nhật kết quả và sự kiện Voted: Thành công.
- TypeScript Check: Không báo lỗi.
- Production Build: Thành công.

### Lưu ý khi sử dụng

Khi khởi động lại Hardhat Node, dữ liệu bình chọn, số dư và nonce có thể trở về trạng thái ban đầu. Cần triển khai lại Smart Contract và cấp lại ETH thử nghiệm. Nếu MetaMask chưa cập nhật số dư, có thể cần tạo block mới và làm mới kết nối ví.

Local Faucet không được sử dụng trên mạng Blockchain thật.