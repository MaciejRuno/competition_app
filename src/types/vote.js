/**
 * Vote Types and Interfaces
 */

export interface VoteRequest {
  voterId: string;
  targetUserId?: string;
  stageId: string;
  score: number;
}

export interface VoteUpdate {
  id: string;
  score: number;
}

export type VoteStatus = 'pending' | 'voted' | 'deleted';

export interface UserVote {
  id: string;
  voterId: string;
  competitionId: string;
  stageId: string;
  score: number;
  stageName: string;
  votedAt: string;
}

export const VoteTypes = {
  PENDING: 'pending',
  VOTED: 'voted',
  DELETED: 'deleted'
};