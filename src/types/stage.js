/**
 * Stage Configuration and Score Types
 */

export interface StageConfig {
  id: string;
  name: string;
  description?: string;
  weight: number;
  maxScore: number;
  order?: number;
  isOpen?: boolean;
}

export interface UserScore {
  userId: string;
  stageId: string;
  score: number;
  averageScore: number;
}

export interface StageSummary {
  stageId: string;
  stageName: string;
  totalUsers: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
}