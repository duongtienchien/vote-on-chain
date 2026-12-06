/**
 * ============================================================================
 * CẤU HÌNH SMART CONTRACT DUY NHẤT CHO FRONTEND ("VOTE ON CHAIN")
 * ============================================================================
 * Khi thành viên phụ trách Smart Contract (Chiến) deploy lại contract mới và gửi
 * địa chỉ + ABI mới, chỉ cần cập nhật tại file này (hoặc biến VITE_CONTRACT_ADDRESS
 * trong file frontend/.env) là toàn bộ giao diện tự động đồng bộ.
 */

// Địa chỉ mặc định khi deploy lần đầu từ Account #0 trên Hardhat Localhost (nonce = 0)
export const DEFAULT_CONTRACT_ADDRESS =
  '0x5FbDB2315678afecb367f032d93F642f64180aa3';

export const CONTRACT_ADDRESS: string =
  (import.meta.env.VITE_CONTRACT_ADDRESS || '').trim() ||
  DEFAULT_CONTRACT_ADDRESS;

// Cấu hình mạng Hardhat Localhost chuẩn (Chain ID: 31337 / 0x7a69)
export const HARDHAT_CHAIN_ID_DEC = Number(
  import.meta.env.VITE_CHAIN_ID || 31337
);
export const HARDHAT_CHAIN_ID_HEX = `0x${HARDHAT_CHAIN_ID_DEC.toString(16)}`;
export const HARDHAT_RPC_URL =
  (import.meta.env.VITE_RPC_URL || '').trim() || 'http://127.0.0.1:8545';

export const HARDHAT_NETWORK_PARAMS = {
  chainId: HARDHAT_CHAIN_ID_HEX,
  chainName: 'Hardhat Localhost 8545',
  nativeCurrency: {
    name: 'Hardhat ETH',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: [HARDHAT_RPC_URL],
};

/**
 * ABI trích xuất chính xác 100% từ contracts/Voting.sol (Solidity ^0.8.20)
 * Bao gồm:
 *  - constructor(string[] _candidateNames)
 *  - event Voted(address indexed voter, uint256 candidateId)
 *  - candidates(uint256) -> (uint256 id, string name, uint256 voteCount)
 *  - candidatesCount() -> uint256
 *  - getAllCandidates() -> Candidate[]
 *  - hasVoted(address) -> bool
 *  - vote(uint256 _candidateId)
 */
export const CONTRACT_ABI = [
  {
    inputs: [
      {
        internalType: 'string[]',
        name: '_candidateNames',
        type: 'string[]',
      },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'voter',
        type: 'address',
      },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'candidateId',
        type: 'uint256',
      },
    ],
    name: 'Voted',
    type: 'event',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: '',
        type: 'uint256',
      },
    ],
    name: 'candidates',
    outputs: [
      {
        internalType: 'uint256',
        name: 'id',
        type: 'uint256',
      },
      {
        internalType: 'string',
        name: 'name',
        type: 'string',
      },
      {
        internalType: 'uint256',
        name: 'voteCount',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'candidatesCount',
    outputs: [
      {
        internalType: 'uint256',
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getAllCandidates',
    outputs: [
      {
        components: [
          {
            internalType: 'uint256',
            name: 'id',
            type: 'uint256',
          },
          {
            internalType: 'string',
            name: 'name',
            type: 'string',
          },
          {
            internalType: 'uint256',
            name: 'voteCount',
            type: 'uint256',
          },
        ],
        internalType: 'struct Voting.Candidate[]',
        name: '',
        type: 'tuple[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: '',
        type: 'address',
      },
    ],
    name: 'hasVoted',
    outputs: [
      {
        internalType: 'bool',
        name: '',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'uint256',
        name: '_candidateId',
        type: 'uint256',
      },
    ],
    name: 'vote',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;
