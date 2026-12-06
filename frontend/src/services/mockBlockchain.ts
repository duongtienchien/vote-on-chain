import { Candidate, MockWalletAccount, VoteEventLog } from '../types/voting';
import { getCandidateProfile } from '../utils/format';

export const MOCK_WALLETS: MockWalletAccount[] = [
  {
    id: 'wallet-1',
    label: 'Ví Demo #1 (Hardhat Account 0)',
    address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
    balanceEth: '9,999.9984',
  },
  {
    id: 'wallet-2',
    label: 'Ví Demo #2 (Hardhat Account 1)',
    address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
    balanceEth: '10,000.0000',
  },
  {
    id: 'wallet-3',
    label: 'Ví Demo #3 (Hardhat Account 2)',
    address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
    balanceEth: '10,000.0000',
  },
];

type MockVotedListener = (event: VoteEventLog) => void;

function randomHex(length: number): string {
  const chars = '0123456789abcdef';
  let out = '0x';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

class MockVotingBlockchain {
  private candidates: Candidate[] = [];
  private votedAddresses: Set<string> = new Set();
  private eventLogs: VoteEventLog[] = [];
  private blockNumber = 14;
  private listeners: Set<MockVotedListener> = new Set();

  constructor() {
    this.seedWithSampleData();
  }

  public seedWithSampleData(): void {
    const names = ['Nguyen Van A', 'Tran Thi B', 'Le Van C'];
    const initialVotes = [5, 3, 2];

    this.candidates = names.map((name, idx) => {
      const id = idx + 1;
      const profile = getCandidateProfile(id, name);
      return {
        id,
        name,
        roleTag: profile.roleTag,
        description: profile.description,
        voteCount: initialVotes[idx],
      };
    });

    this.votedAddresses = new Set([
      '0x90f79bf6eb2c4f870365e785982e1f101e93b906',
      '0x15d34aaf54267db7d7c367839aaf71a00a2c6a65',
    ]);

    const now = Date.now();
    this.blockNumber = 14;
    this.eventLogs = [
      {
        id: 'mock-seed-2',
        voter: '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65',
        candidateId: 2,
        candidateName: 'Tran Thi B',
        txHash:
          '0x8f41c7d290a532b918c3b8e4f91b22019de7c6a1284e57b109c3a21d9f0b4e12',
        blockNumber: 13,
        timestamp: now - 48_000,
        isLive: false,
      },
      {
        id: 'mock-seed-1',
        voter: '0x90F79bf6EB2c4f870365E785982E1f101E93b906',
        candidateId: 1,
        candidateName: 'Nguyen Van A',
        txHash:
          '0x3a92e174b8c105f2998e712a4bc9302e5510a7f8c3128d009a1e47f5d2b81c09',
        blockNumber: 11,
        timestamp: now - 125_000,
        isLive: false,
      },
    ];
  }

  public resetToZero(): void {
    const names = ['Nguyen Van A', 'Tran Thi B', 'Le Van C'];
    this.candidates = names.map((name, idx) => {
      const id = idx + 1;
      const profile = getCandidateProfile(id, name);
      return {
        id,
        name,
        roleTag: profile.roleTag,
        description: profile.description,
        voteCount: 0,
      };
    });
    this.votedAddresses.clear();
    this.eventLogs = [];
    this.blockNumber = 1;
  }

  public getCandidates(): Candidate[] {
    return this.candidates.map((c) => ({ ...c }));
  }

  public hasVoted(address: string): boolean {
    if (!address) return false;
    return this.votedAddresses.has(address.toLowerCase());
  }

  public getEventLogs(): VoteEventLog[] {
    return [...this.eventLogs];
  }

  public onVoted(listener: MockVotedListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async simulateVote(
    voterAddress: string,
    candidateId: number,
    onMiningStart?: (txHash: string) => void
  ): Promise<{ txHash: string; blockNumber: number }> {
    // Mô phỏng bước xác nhận trên ví MetaMask (650ms)
    await new Promise((resolve) => setTimeout(resolve, 650));

    // Kiểm tra điều kiện giống hệt Voting.sol:
    // require(!hasVoted[msg.sender], "Ban da thuc hien bo phieu roi!");
    if (this.hasVoted(voterAddress)) {
      const revertErr = new Error(
        'execution reverted: "Ban da thuc hien bo phieu roi!"'
      ) as Error & { code: string; reason: string };
      revertErr.code = 'CALL_EXCEPTION';
      revertErr.reason = 'Ban da thuc hien bo phieu roi!';
      throw revertErr;
    }

    const target = this.candidates.find((c) => c.id === candidateId);
    if (!target) {
      const revertErr = new Error(
        'execution reverted: "Ung cu vien khong hop le!"'
      ) as Error & { code: string; reason: string };
      revertErr.code = 'CALL_EXCEPTION';
      revertErr.reason = 'Ung cu vien khong hop le!';
      throw revertErr;
    }

    const txHash = randomHex(64);
    onMiningStart?.(txHash);

    // Mô phỏng thời gian đào block trên Blockchain (950ms)
    await new Promise((resolve) => setTimeout(resolve, 950));

    this.votedAddresses.add(voterAddress.toLowerCase());
    target.voteCount += 1;
    this.blockNumber += 1;

    const eventItem: VoteEventLog = {
      id: `${txHash}-0`,
      voter: voterAddress,
      candidateId: target.id,
      candidateName: target.name,
      txHash,
      blockNumber: this.blockNumber,
      timestamp: Date.now(),
      isLive: true,
    };

    this.eventLogs = [eventItem, ...this.eventLogs];

    // Phát sự kiện Voted(voter, candidateId) real-time tới mọi listener
    this.listeners.forEach((listener) => listener(eventItem));

    return { txHash, blockNumber: this.blockNumber };
  }
}

export const mockBlockchain = new MockVotingBlockchain();
