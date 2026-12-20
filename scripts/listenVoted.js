import { ethers } from "ethers";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_RPC_URL = "http://127.0.0.1:8545";
const DEFAULT_CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

/**
 * Đọc địa chỉ contract theo thứ tự ưu tiên:
 * 1. Tham số dòng lệnh: node scripts/listenVoted.js 0x...
 * 2. Biến môi trường VITE_CONTRACT_ADDRESS
 * 3. File frontend/.env.local (do scripts/deploy.js tự động ghi sau khi deploy)
 * 4. Địa chỉ mặc định lần deploy đầu tiên trên Hardhat Localhost
 */
function resolveConfig() {
  let rpcUrl = process.env.VITE_RPC_URL || DEFAULT_RPC_URL;
  let contractAddress =
    process.argv[2] || process.env.VITE_CONTRACT_ADDRESS || "";

  const envLocalPath = path.resolve("./frontend/.env.local");
  if (fs.existsSync(envLocalPath)) {
    const content = fs.readFileSync(envLocalPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim();
      if (key === "VITE_CONTRACT_ADDRESS" && !contractAddress) {
        contractAddress = val;
      }
      if (key === "VITE_RPC_URL" && !process.env.VITE_RPC_URL && val) {
        rpcUrl = val;
      }
    }
  }

  return {
    rpcUrl,
    contractAddress: contractAddress || DEFAULT_CONTRACT_ADDRESS,
  };
}

function formatTime(ms = Date.now()) {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(ms));
}

async function main() {
  const { rpcUrl, contractAddress } = resolveConfig();

  if (!ethers.isAddress(contractAddress)) {
    throw new Error(`Dia chi contract khong hop le: ${contractAddress}`);
  }

  const artifactPath = path.resolve("./artifacts/contracts/Voting.sol/Voting.json");
  if (!fs.existsSync(artifactPath)) {
    throw new Error(
      "Khong tim thay artifact Voting.json. Hay chay 'npx hardhat compile' truoc.",
    );
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  provider.pollingInterval = 1000;

  const bytecode = await provider.getCode(contractAddress);
  if (!bytecode || bytecode === "0x") {
    provider.destroy();
    throw new Error(
      `Chua co Smart Contract nao duoc deploy tai ${contractAddress}. Hay chay 'npx hardhat node' va 'node scripts/deploy.js' truoc.`,
    );
  }

  const voting = new ethers.Contract(contractAddress, artifact.abi, provider);

  const printSummary = async () => {
    const candidates = await voting.getAllCandidates();
    let total = 0n;
    for (const c of candidates) total += c.voteCount;
    console.log("------------------------------------------");
    console.log(`Bang kiem phieu hien tai (Tong: ${total.toString()} phieu):`);
    for (const c of candidates) {
      console.log(
        `  #${c.id.toString().padStart(2, "0")} | ${c.name.padEnd(16)} | ${c.voteCount.toString()} phieu`,
      );
    }
    console.log("------------------------------------------");
    return new Map(candidates.map((c) => [Number(c.id), String(c.name)]));
  };

  console.log("==========================================");
  console.log("VOTE ON CHAIN — LANG NGHE SU KIEN VOTED REAL-TIME");
  console.log("RPC URL         :", rpcUrl);
  console.log("Contract Address:", contractAddress);
  console.log("==========================================");

  const candidateNames = await printSummary();
  const seenEventIds = new Set();

  // 1. In lịch sử sự kiện Voted đã phát trước thời điểm chạy script
  const pastLogs = await voting.queryFilter(voting.filters.Voted(), 0, "latest");
  if (pastLogs.length > 0) {
    console.log(`Lich su da ghi nhan (${pastLogs.length} su kien Voted):`);
    for (const log of pastLogs) {
      if (!("args" in log)) continue;
      const eventId = `${log.transactionHash}-${log.index}`;
      seenEventIds.add(eventId);
      const voter = String(log.args[0]);
      const candidateId = Number(log.args[1]);
      const name = candidateNames.get(candidateId) || `Ung vien #${candidateId}`;
      console.log(
        `  [Block #${log.blockNumber}] ${voter} -> #${candidateId} (${name}) | Tx: ${log.transactionHash}`,
      );
    }
  } else {
    console.log("Chua co su kien Voted nao trong lich su.");
  }

  console.log(
    `\n[${formatTime()}] Dang lang nghe su kien Voted truc tiep... (Nhan Ctrl+C de dung)\n`,
  );

  // 2. Đăng ký lắng nghe sự kiện Voted theo thời gian thực (xếp hàng tuần tự để log không bị xen kẽ)
  let logQueue = Promise.resolve();
  const handleVoted = (voter, candidateIdBig, payload) => {
    const txHash = payload?.log?.transactionHash || "";
    const logIndex = payload?.log?.index ?? 0;
    const blockNumber = payload?.log?.blockNumber ?? "?";
    const eventId = txHash ? `${txHash}-${logIndex}` : `${voter}-${candidateIdBig}-${Date.now()}`;

    if (seenEventIds.has(eventId)) return;
    seenEventIds.add(eventId);

    const candidateId = Number(candidateIdBig);
    const name = candidateNames.get(candidateId) || `Ung vien #${candidateId}`;
    const receivedAt = formatTime();

    logQueue = logQueue.then(async () => {
      console.log(`[${receivedAt}] [REAL-TIME VOTED]`);
      console.log(`  Vi bo phieu  : ${voter}`);
      console.log(`  Ung cu vien  : #${candidateId} - ${name}`);
      console.log(`  Block / Tx   : Block #${blockNumber} | ${txHash}`);

      await printSummary();
    });
  };

  await voting.on("Voted", handleVoted);

  // 3. Dọn dẹp listener đúng cách khi người dùng dừng tiến trình (Ctrl+C)
  const cleanup = async () => {
    console.log("\nDang dong listener su kien Voted...");
    await voting.off("Voted", handleVoted);
    provider.destroy();
    process.exit(0);
  };

  process.on("SIGINT", () => void cleanup());
  process.on("SIGTERM", () => void cleanup());
}

main().catch((error) => {
  console.error("Loi khi chay listener Voted:", error.message || error);
  process.exitCode = 1;
});
