export interface Candidate {
  id: number;
  name: string;
  description: string;
  roleTag: string;
  voteCount: number;
}

export type AppMode = 'onchain' | 'mock';

export type VoteTxPhase =
  | 'idle'
  | 'awaiting_wallet'
  | 'mining'
  | 'success'
  | 'error';

export interface ActiveVoteState {
  phase: VoteTxPhase;
  candidateId: number | null;
  txHash?: string;
  errorMessage?: string;
}

export interface VoteEventLog {
  id: string;
  voter: string;
  candidateId: number;
  candidateName: string;
  txHash: string;
  blockNumber?: number;
  timestamp: number;
  isLive?: boolean;
}

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title: string;
  description: string;
  txHash?: string;
  createdAt: number;
}

export interface MockWalletAccount {
  id: string;
  label: string;
  address: string;
  balanceEth: string;
}
