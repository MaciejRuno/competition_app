/**
 * Stage Configuration and Score Types
 */

export interface StageConfig {
  id: string;
  name: string;
  description?: string;
  /** 
   * Weight of the stage in final score calculation.
   * Can be negative (-100 to -1) for penalty stages,
   * zero for informational stages,
   * or positive (1 to 100) for bonus stages.
   */
  weight: number;
  maxScore: 100; // Hardcoded max score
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

/**
 * Stage weight indicator type
 */
export type WeightType = 'penalty' | 'neutral' | 'bonus';

/**
 * Get the weight type based on the weight value
 * @param {number} weight - Stage weight
 * @returns {WeightType} Weight type classification
 */
export function getWeightType(weight: number): WeightType {
  if (weight < 0) return 'penalty';
  if (weight === 0) return 'neutral';
  return 'bonus';
}

/**
 * Format weight for display with sign
 * @param {number} weight - Stage weight
 * @returns {string} Formatted weight with sign
 */
export function formatWeight(weight: number): string {
  if (weight > 0) return `+${weight}`;
  return weight.toString();
}

/**
 * Get color for weight type
 * @param {number} weight - Stage weight
 * @returns {string} Color name for MUI
 */
export function getWeightColor(weight: number): 'error' | 'default' | 'success' {
  if (weight < 0) return 'error';
  if (weight === 0) return 'default';
  return 'success';
}
