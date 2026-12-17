import { ethers } from "ethers";
import fs from "node:fs";

async function main() {
  // 1. Kết nối trực tiếp tới Hardhat Node local đang chạy ở port 8545
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

  // 2. Lấy tài khoản ví đầu tiên trong Hardhat Node để deploy
  const signer = await provider.getSigner(0);

  // 3. Đọc trực tiếp file Artifact đã compile
  const artifactPath = "./artifacts/contracts/Voting.sol/Voting.json";
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  console.log("Dang deploy contract Voting...");

  // 4. Khởi tạo ContractFactory và deploy
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const initialCandidates = ["Nguyen Van A", "Tran Thi B", "Le Van C"];

  const voting = await factory.deploy(initialCandidates);
  await voting.waitForDeployment();

  const contractAddress = await voting.getAddress();

  console.log("==========================================");
  console.log("DEPLOY THANH CONG 100%!");
  console.log("Contract Address:", contractAddress);
  console.log("==========================================");

  // 5. Ghi địa chỉ vào frontend/.env.local để giao diện tự dùng địa chỉ mới
  const envPath = "./frontend/.env.local";
  fs.writeFileSync(
    envPath,
    `VITE_CONTRACT_ADDRESS=${contractAddress}\nVITE_RPC_URL=http://127.0.0.1:8545\nVITE_CHAIN_ID=31337\n`
  );
  console.log("Da ghi dia chi vao", envPath, "(khoi dong lai frontend de nhan dia chi moi)");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});