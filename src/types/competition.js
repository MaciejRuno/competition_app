/**
 * Competition Types
 * Defines interfaces and data structures for competitions
 */

export interface User {
  id: string;
  nickname: string;
  joinedAt?: string;
  email?: string;
}

export interface Stage {
  id: string;
  name: string;
  description?: string;
  weight: number;
  maxScore: number;
  averageScore?: number;
  results?: {
    targetUserId: number;
    averageScore: number;
  };
}

export interface Vote {
  id?: string;
  voterId: string;
  targetUserId: string;
  stageId: string;
  score: number;
  createdAt?: string;
}

export interface Competition {
  id: string;
  name: string;
  description: string;
  type: 'public' | 'private' | 'tournament';
  stages: Stage[];
  users: User[];
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VoteResult {
  targetUserId: string;
  averageScore: number;
  stageId: string;
  votes: number;
}