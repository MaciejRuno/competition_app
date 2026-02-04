import { describe, it, expect } from 'vitest';
import {
    DEFAULT_STAGE_TYPE,
    DEFAULT_ALLOW_PARTICIPANT_SCORING,
    DEFAULT_RANKING_METHOD,
    DEFAULT_PLACEMENT_POINTS,
    getStageTypeLabel,
    getStageTypeIcon,
    getStageTypeDescription,
    getRankingMethodLabel,
    getRankingMethodDescription,
    calculateRankingScore,
    getPlacementMedal,
    getOrdinalSuffix,
    getWeightType,
    formatWeight,
    getWeightColor
} from '../../src/types/stage';

describe('Stage Types', () => {
    describe('Default Constants', () => {
        it('should have correct default stage type', () => {
            expect(DEFAULT_STAGE_TYPE).toBe('normal');
        });

        it('should have correct default allow participant scoring', () => {
            expect(DEFAULT_ALLOW_PARTICIPANT_SCORING.normal).toBe(true);
            expect(DEFAULT_ALLOW_PARTICIPANT_SCORING.ranking).toBe(false);
            expect(DEFAULT_ALLOW_PARTICIPANT_SCORING.matchmaking).toBe(false);
        });

        it('should have correct default ranking method', () => {
            expect(DEFAULT_RANKING_METHOD).toBe('placement');
        });

        it('should have correct default placement points', () => {
            expect(DEFAULT_PLACEMENT_POINTS).toEqual([25, 18, 15, 12, 10, 8, 6, 4, 2, 1]);
        });
    });

    describe('getStageTypeLabel', () => {
        it('should return correct labels', () => {
            expect(getStageTypeLabel('normal')).toBe('Normal Voting');
            expect(getStageTypeLabel('ranking')).toBe('Ranking / Race');
            expect(getStageTypeLabel('matchmaking')).toBe('Matchmaking / 1v1');
            expect(getStageTypeLabel('unknown')).toBe('Unknown');
        });
    });

    describe('getStageTypeIcon', () => {
        it('should return correct icons', () => {
            expect(getStageTypeIcon('normal')).toBe('🗳️');
            expect(getStageTypeIcon('ranking')).toBe('🏁');
            expect(getStageTypeIcon('matchmaking')).toBe('⚔️');
            expect(getStageTypeIcon('unknown')).toBe('📊');
        });
    });

    describe('getStageTypeDescription', () => {
        it('should return correct descriptions', () => {
            expect(getStageTypeDescription('normal')).toContain('0-100');
            expect(getStageTypeDescription('ranking')).toContain('placement');
            expect(getStageTypeDescription('matchmaking')).toContain('1v1');
            expect(getStageTypeDescription('unknown')).toBe('');
        });
    });

    describe('getRankingMethodLabel', () => {
        it('should return correct labels', () => {
            expect(getRankingMethodLabel('placement')).toBe('Placement-Based (Auto)');
            expect(getRankingMethodLabel('points')).toBe('Points System');
            expect(getRankingMethodLabel('unknown')).toBe('Unknown');
        });
    });

    describe('getRankingMethodDescription', () => {
        it('should return correct descriptions', () => {
            expect(getRankingMethodDescription('placement')).toContain('calculated automatically');
            expect(getRankingMethodDescription('points')).toContain('custom points');
            expect(getRankingMethodDescription('unknown')).toBe('');
        });
    });

    describe('calculateRankingScore', () => {
        it('should calculate dynamic placement-based scores correctly', () => {
            // With 5 participants: step = 100 / 4 = 25
            const config5 = { participantCount: 5 };
            expect(calculateRankingScore(1, 'placement', config5)).toBe(100); // 1st
            expect(calculateRankingScore(2, 'placement', config5)).toBe(75);  // 2nd
            expect(calculateRankingScore(3, 'placement', config5)).toBe(50);  // 3rd
            expect(calculateRankingScore(4, 'placement', config5)).toBe(25);  // 4th
            expect(calculateRankingScore(5, 'placement', config5)).toBe(0);   // 5th (last)
        });

        it('should calculate different step sizes based on participant count', () => {
            // With 3 participants: step = 100 / 2 = 50
            const config3 = { participantCount: 3 };
            expect(calculateRankingScore(1, 'placement', config3)).toBe(100); // 1st
            expect(calculateRankingScore(2, 'placement', config3)).toBe(50);  // 2nd
            expect(calculateRankingScore(3, 'placement', config3)).toBe(0);   // 3rd (last)

            // With 11 participants: step = 100 / 10 = 10
            const config11 = { participantCount: 11 };
            expect(calculateRankingScore(1, 'placement', config11)).toBe(100);  // 1st
            expect(calculateRankingScore(6, 'placement', config11)).toBe(50);   // Middle
            expect(calculateRankingScore(11, 'placement', config11)).toBe(0);   // Last
        });

        it('should handle single participant', () => {
            const config1 = { participantCount: 1 };
            expect(calculateRankingScore(1, 'placement', config1)).toBe(100);
        });

        it('should calculate points-based scores correctly', () => {
            const config = { points: [25, 18, 15, 12, 10] };
            
            expect(calculateRankingScore(1, 'points', config)).toBe(25);
            expect(calculateRankingScore(2, 'points', config)).toBe(18);
            expect(calculateRankingScore(3, 'points', config)).toBe(15);
            expect(calculateRankingScore(6, 'points', config)).toBe(0); // Out of range
        });

        it('should use default points for points method', () => {
            expect(calculateRankingScore(1, 'points')).toBe(25);
            expect(calculateRankingScore(2, 'points')).toBe(18);
            expect(calculateRankingScore(10, 'points')).toBe(1);
        });

        it('should return 0 for invalid placement', () => {
            expect(calculateRankingScore(0, 'placement')).toBe(0);
            expect(calculateRankingScore(-1, 'placement')).toBe(0);
        });

        it('should clamp scores between 0 and 100', () => {
            const config = { participantCount: 5 };
            // Placement beyond participant count should still return valid score
            expect(calculateRankingScore(10, 'placement', config)).toBeGreaterThanOrEqual(0);
            expect(calculateRankingScore(10, 'placement', config)).toBeLessThanOrEqual(100);
        });
    });

    describe('getPlacementMedal', () => {
        it('should return correct medals', () => {
            expect(getPlacementMedal(1)).toBe('🥇');
            expect(getPlacementMedal(2)).toBe('🥈');
            expect(getPlacementMedal(3)).toBe('🥉');
            expect(getPlacementMedal(4)).toBe('4');
            expect(getPlacementMedal(10)).toBe('10');
        });
    });

    describe('getOrdinalSuffix', () => {
        it('should return correct ordinal suffixes', () => {
            expect(getOrdinalSuffix(1)).toBe('1st');
            expect(getOrdinalSuffix(2)).toBe('2nd');
            expect(getOrdinalSuffix(3)).toBe('3rd');
            expect(getOrdinalSuffix(4)).toBe('4th');
            expect(getOrdinalSuffix(11)).toBe('11th');
            expect(getOrdinalSuffix(12)).toBe('12th');
            expect(getOrdinalSuffix(13)).toBe('13th');
            expect(getOrdinalSuffix(21)).toBe('21st');
            expect(getOrdinalSuffix(22)).toBe('22nd');
            expect(getOrdinalSuffix(23)).toBe('23rd');
            expect(getOrdinalSuffix(100)).toBe('100th');
        });
    });

    describe('getWeightType', () => {
        it('should classify weights correctly', () => {
            expect(getWeightType(-10)).toBe('penalty');
            expect(getWeightType(-1)).toBe('penalty');
            expect(getWeightType(0)).toBe('neutral');
            expect(getWeightType(1)).toBe('bonus');
            expect(getWeightType(10)).toBe('bonus');
        });
    });

    describe('formatWeight', () => {
        it('should format weights correctly', () => {
            expect(formatWeight(10)).toBe('+10');
            expect(formatWeight(0)).toBe('0');
            expect(formatWeight(-10)).toBe('-10');
        });
    });

    describe('getWeightColor', () => {
        it('should return correct colors', () => {
            expect(getWeightColor(-10)).toBe('error');
            expect(getWeightColor(0)).toBe('default');
            expect(getWeightColor(10)).toBe('success');
        });
    });
});
