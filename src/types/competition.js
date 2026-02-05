/**
 * Competition Types
 * Defines interfaces and data structures for competitions
 * Based on DESIGN.md data model
 */

// Participant - A user who joined with a nickname (or guest)
export interface Participant {
  id: string;
  nickname: string | null;  // null for guests
  joinedAt: Date;
  isGuest: boolean;
}

// Stage - A weighted category where participants receive scores
export interface Stage {
  id: string;
  name: string;
  weight: number;  // Raw weight (normalized on calculation)
  order: number;   // For display ordering
  type: 'normal' | 'ranking' | 'matchmaking';  // Stage scoring mechanism
  allowParticipantScoring: boolean;  // If false, only creator can edit scores
}

// Vote - A numeric score (0-100) given by a user/guest to a participant
export interface Vote {
  id: string;
  stageId: string;
  voterId: string;   // Who gave the score
  targetId: string;  // Who received the score
  score: number;     // 0-100
  createdAt: Date;
}

// Competition status
export type CompetitionStatus = 'lobby' | 'active' | 'archived';

// Competition - A scoring event with multiple stages and participants
export interface Competition {
  id: string;          // Unique identifier (URL-safe)
  name: string;
  description?: string; // Optional description of the competition
  createdBy: string;   // Creator's participant ID
  createdAt: Date;
  status: CompetitionStatus;  // 'lobby' | 'active' | 'archived'
  stages: Stage[];
  participants: Participant[];
  votes: Vote[];
}

// Stage score result for a participant
export interface StageScoreResult {
  stageId: string;
  stageName: string;
  score: number | null;  // null if no votes
  voteCount: number;
  weight: number;        // Normalized weight
}

// Final score result for a participant
export interface ParticipantResult {
  participantId: string;
  nickname: string | null;
  isGuest: boolean;
  finalScore: number | null;
  totalVotes: number;
  stageScores: StageScoreResult[];
  joinedAt: Date;
  rank?: number;
}

// Leaderboard entry
export interface LeaderboardEntry {
  rank: number;
  participantId: string;
  nickname: string | null;
  isGuest: boolean;
  finalScore: number | null;
  totalVotes: number;
  stageScores: StageScoreResult[];
}

// Legacy types for backwards compatibility
export interface User {
  id: string;
  nickname: string;
  joinedAt?: string;
  email?: string;
}

export interface VoteResult {
  targetUserId: string;
  averageScore: number;
  stageId: string;
  votes: number;
}
