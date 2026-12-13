import { Contract, formatEther, JsonRpcProvider } from 'ethers';
import { HARDHAT_RPC_URL } from '../config/contract';
import type { JsonRpcSigner } from 'ethers';

export async function prepareVoteTransaction(
  contract: Contract,
  signer: JsonRpcSigner,
  candidateId: number
) {
const provider = new JsonRpcProvider(HARDHAT_RPC_URL);
  const address = await signer.getAddress();

  // 1. Kiểm tra mạng Blockchain
  const network = await provider.getNetwork();

  if (network.chainId !== 31337n) {
    throw new Error('Vui lòng chuyển sang mạng Hardhat Local!');
  }

  // 2. Kiểm tra giao dịch có hợp lệ không
  await contract.vote.staticCall(BigInt(candidateId));

  // 3. Ước tính gas cần thiết
  const estimatedGas = await contract.vote.estimateGas(
    BigInt(candidateId)
  );

  // Thêm 20% gas dự phòng
  const gasLimit = estimatedGas * 120n / 100n;

  // 4. Lấy thông tin phí giao dịch
  const feeData = await provider.getFeeData();

  const gasPrice =
    feeData.maxFeePerGas ?? feeData.gasPrice;

  if (gasPrice === null) {
    throw new Error('Không thể xác định phí giao dịch.');
  }

  const estimatedFee = gasLimit * gasPrice;

  // 5. Kiểm tra số dư ETH
  const balance = await provider.getBalance(address);

  if (balance < estimatedFee) {
    throw new Error(
      'Không đủ ETH trả phí giao dịch. ' +
      'Vui lòng sử dụng Local ETH Faucet.'
    );
  }

  // 6. Kiểm tra nonce hiện tại
  const nonce = await provider.getTransactionCount(
    address,
    'pending'
  );

  console.table({
    Wallet: address,
    Balance: formatEther(balance) + ' ETH',
    EstimatedGas: estimatedGas.toString(),
    GasLimit: gasLimit.toString(),
    EstimatedFee: formatEther(estimatedFee) + ' ETH',
    Nonce: nonce,
    ChainId: network.chainId.toString(),
  });

  return {
    gasLimit,
  };
}