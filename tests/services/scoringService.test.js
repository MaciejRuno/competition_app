import { describe, it, expect } from 'vitest';
import {
    calculateStageScore,
    calculateFinalScore,
    getLeaderboard,
    getParticipantVoteCount,
    getVotingProgress
} from '@/services/scoringService';

describe('scoringService', () => {
    describe('calculateStageScore', () => {
        it('should calculate weighted average for stage scores', () => {
            const votes = [
                { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 80 },
                { stageId: 'stage-1', voterId: 'user-3', targetId: 'user-2', score: 90 }
            ];
            const participants = [
                { id: 'user-1', isGuest: false },
                { id: 'user-3', isGuest: false }
            ];
            
            const result = calculateStageScore(votes, participants, 'stage-1', 'user-2');
            
            expect(result.score).toBe(85); // (80 + 90) / 2
            expect(result.voteCount).toBe(2);
        });

        it('should apply 0.5 weight for guest votes', () => {
            const votes = [
                { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-3', score: 80 },
                { stageId: 'stage-1', voterId: 'guest-1', targetId: 'user-3', score: 90 }
            ];
            const participants = [
                { id: 'user-1', isGuest: false },
                { id: 'guest-1', isGuest: true }
            ];
            
            const result = calculateStageScore(votes, participants, 'stage-1', 'user-3');
            
            // (80*1.0 + 90*0.5) / (1.0 + 0.5) = (80 + 45) / 1.5 = 83.33
            expect(result.score).toBeCloseTo(83.33, 1);
            expect(result.voteCount).toBe(2);
        });

        it('should return null score when no votes exist', () => {
            const votes = [];
            const participants = [];
            
            const result = calculateStageScore(votes, participants, 'stage-1', 'user-1');
            
            expect(result.score).toBeNull();
            expect(result.voteCount).toBe(0);
        });
    });

    describe('calculateFinalScore', () => {
        it('should calculate weighted sum of stage scores', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Presentation', weight: 40, order: 0 },
                    { id: 'stage-2', name: 'Creativity', weight: 60, order: 1 }
                ],
                participants: [
                    { id: 'user-1', isGuest: false },
                    { id: 'user-2', isGuest: false }
                ],
                votes: [
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 80 },
                    { stageId: 'stage-2', voterId: 'user-1', targetId: 'user-2', score: 90 }
                ]
            };
            
            const result = calculateFinalScore(competition, 'user-2');
            
            // Stage 1: 80, Stage 2: 90
            // Total weight = 40 + 60 = 100
            // Final = 80 * (40/100) + 90 * (60/100) = 32 + 54 = 86
            expect(result.finalScore).toBe(86);
            expect(result.totalVotes).toBe(2);
        });

        it('should normalize stage weights', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Stage 1', weight: 50, order: 0 },
                    { id: 'stage-2', name: 'Stage 2', weight: 50, order: 1 }
                ],
                participants: [
                    { id: 'user-1', isGuest: false }
                ],
                votes: [
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 100 },
                    { stageId: 'stage-2', voterId: 'user-1', targetId: 'user-2', score: 0 }
                ]
            };
            
            const result = calculateFinalScore(competition, 'user-2');
            
            // Each stage weight = 50/100 = 0.5
            // Final = 100 * 0.5 + 0 * 0.5 = 50
            expect(result.finalScore).toBe(50);
        });

        it('should return null finalScore when no votes', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Stage 1', weight: 50, order: 0 }
                ],
                participants: [],
                votes: []
            };
            
            const result = calculateFinalScore(competition, 'user-1');
            
            expect(result.finalScore).toBeNull();
        });
    });

    describe('getLeaderboard', () => {
        it('should sort participants by final score descending', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Stage 1', weight: 100, order: 0 }
                ],
                participants: [
                    { id: 'user-1', nickname: 'Alice', isGuest: false, joinedAt: new Date() },
                    { id: 'user-2', nickname: 'Bob', isGuest: false, joinedAt: new Date() },
                    { id: 'user-3', nickname: 'Charlie', isGuest: false, joinedAt: new Date() }
                ],
                votes: [
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 50 },
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-3', score: 90 },
                    { stageId: 'stage-1', voterId: 'user-2', targetId: 'user-3', score: 100 }
                ]
            };
            
            const leaderboard = getLeaderboard(competition);
            
            expect(leaderboard[0].participantId).toBe('user-3'); // 95 average
            expect(leaderboard[1].participantId).toBe('user-2'); // 50 average
            expect(leaderboard[2].participantId).toBe('user-1'); // No votes
        });

        it('should break ties by vote count', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Stage 1', weight: 100, order: 0 }
                ],
                participants: [
                    { id: 'user-1', nickname: 'Alice', isGuest: false, joinedAt: new Date() },
                    { id: 'user-2', nickname: 'Bob', isGuest: false, joinedAt: new Date() }
                ],
                votes: [
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 80 },
                    { stageId: 'stage-1', voterId: 'user-2', targetId: 'user-1', score: 80 },
                    { stageId: 'stage-1', voterId: 'user-3', targetId: 'user-1', score: 80 }
                ]
            };
            
            const leaderboard = getLeaderboard(competition);
            
            // Both have score 80, Alice has 2 votes, Bob has 1
            expect(leaderboard[0].participantId).toBe('user-1');
            expect(leaderboard[1].participantId).toBe('user-2');
        });

        it('should break ties by nickname alphabetically', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Stage 1', weight: 100, order: 0 }
                ],
                participants: [
                    { id: 'user-1', nickname: 'Bob', isGuest: false, joinedAt: new Date() },
                    { id: 'user-2', nickname: 'Alice', isGuest: false, joinedAt: new Date() }
                ],
                votes: [
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 50 },
                    { stageId: 'stage-1', voterId: 'user-2', targetId: 'user-1', score: 50 }
                ]
            };
            
            const leaderboard = getLeaderboard(competition);
            
            // Same score (50), same vote count (1), Alice comes before Bob
            expect(leaderboard[0].participantId).toBe('user-2'); // Alice
            expect(leaderboard[1].participantId).toBe('user-1'); // Bob
        });

        it('should assign correct ranks', () => {
            const competition = {
                stages: [
                    { id: 'stage-1', name: 'Stage 1', weight: 100, order: 0 }
                ],
                participants: [
                    { id: 'user-1', nickname: 'Alice', isGuest: false, joinedAt: new Date() },
                    { id: 'user-2', nickname: 'Bob', isGuest: false, joinedAt: new Date() }
                ],
                votes: [
                    { stageId: 'stage-1', voterId: 'user-1', targetId: 'user-2', score: 100 }
                ]
            };
            
            const leaderboard = getLeaderboard(competition);
            
            expect(leaderboard[0].rank).toBe(1);
            expect(leaderboard[1].rank).toBe(2);
        });
    });

    describe('getParticipantVoteCount', () => {
        it('should count votes received by a participant', () => {
            const votes = [
                { targetId: 'user-1', score: 80 },
                { targetId: 'user-1', score: 90 },
                { targetId: 'user-2', score: 70 }
            ];
            
            const count = getParticipantVoteCount(votes, 'user-1');
            
            expect(count).toBe(2);
        });
    });

    describe('getVotingProgress', () => {
        it('should calculate voting completion percentage', () => {
            const stages = [
                { id: 'stage-1', name: 'Stage 1', weight: 50 },
                { id: 'stage-2', name: 'Stage 2', weight: 50 }
            ];
            const participants = [
                { id: 'user-1' },
                { id: 'user-2' },
                { id: 'user-3' }
            ];
            const votes = [
                { voterId: 'user-1', targetId: 'user-2', stageId: 'stage-1' },
                { voterId: 'user-1', targetId: 'user-3', stageId: 'stage-1' }
            ];
            
            const progress = getVotingProgress(votes, 'user-1', stages, participants);
            
            // 2 stages * 2 other participants = 4 possible votes
            // User has cast 2 votes = 50%
            expect(progress.votesCast).toBe(2);
            expect(progress.totalPossibleVotes).toBe(4);
            expect(progress.percentage).toBe(50);
            expect(progress.isComplete).toBe(false);
        });

        it('should mark as complete when all votes cast', () => {
            const stages = [{ id: 'stage-1', name: 'Stage 1' }];
            const participants = [{ id: 'user-1' }, { id: 'user-2' }];
            const votes = [
                { voterId: 'user-1', targetId: 'user-2', stageId: 'stage-1' }
            ];
            
            const progress = getVotingProgress(votes, 'user-1', stages, participants);
            
            expect(progress.isComplete).toBe(true);
        });
    });
});
