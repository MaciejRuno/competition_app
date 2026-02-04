import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import VoteService from '../../src/services/voteService';

describe('VoteService', () => {
    beforeEach(() => {
        global.fetch = vi.fn();
        VoteService.resetRateLimit();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('submitVote', () => {
        it('submits vote successfully', async () => {
            const voteData = {
                competitionId: 'comp1',
                voterId: 'user1',
                stageId: 'stage1',
                score: 8
            };
            const mockResponse = { id: 'vote1', ...voteData };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await VoteService.submitVote(voteData);
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/votes',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify(voteData)
                })
            );
            expect(result).toEqual(mockResponse);
        });

        it('throws error with rate limit message', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                status: 429,
                json: async () => ({ message: 'Too many requests' })
            });

            await expect(VoteService.submitVote({})).rejects.toThrow('Rate limited');
        });

        it('throws error with response message', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                status: 400,
                json: async () => ({ message: 'Invalid vote' })
            });

            await expect(VoteService.submitVote({})).rejects.toThrow('Invalid vote');
        });
    });

    describe('deleteVote', () => {
        it('deletes vote by id', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ id: 'vote1', deleted: true })
            });

            const result = await VoteService.deleteVote('vote1');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/votes/vote1',
                expect.objectContaining({ method: 'DELETE' })
            );
        });
    });

    describe('getVotesByCompetition', () => {
        it('fetches votes by competition', async () => {
            const mockVotes = [{ id: 'v1', score: 8 }];
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockVotes
            });

            const result = await VoteService.getVotesByCompetition('comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/votes?competitionId=comp1'),
                expect.any(Object)
            );
            expect(result).toEqual(mockVotes);
        });

        it('includes optional filters in query', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getVotesByCompetition('comp1', {
                userId: 'user1',
                stageId: 'stage1',
                dateRange: 'today'
            });
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('userId=user1'),
                expect.any(Object)
            );
        });
    });

    describe('getUserVotes', () => {
        it('fetches user votes', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getUserVotes('user1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('userId=user1'),
                expect.any(Object)
            );
        });

        it('includes competition filter when provided', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getUserVotes('user1', 'comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('competitionId=comp1'),
                expect.any(Object)
            );
        });
    });

    describe('getUserVotesForCompetition', () => {
        it('fetches user votes for specific competition', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getUserVotesForCompetition('user1', 'comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('userId=user1'),
                expect.any(Object)
            );
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('competitionId=comp1'),
                expect.any(Object)
            );
        });
    });

    describe('getVotesByStage', () => {
        it('fetches votes by stage', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getVotesByStage('stage1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('stageId=stage1'),
                expect.any(Object)
            );
        });
    });

    describe('getVotesByTarget', () => {
        it('fetches votes for target user', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getVotesByTarget('target1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('targetUserId=target1'),
                expect.any(Object)
            );
        });
    });

    describe('calculateUserScore', () => {
        it('calculates user score', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ score: 8.5 })
            });

            const result = await VoteService.calculateUserScore('user1', 'comp1', { stage1: 0.5 });
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/votes/calculate',
                expect.objectContaining({
                    method: 'POST',
                    body: expect.stringContaining('user1')
                })
            );
            expect(result).toBe(8.5);
        });
    });

    describe('calculateAllScores', () => {
        it('calculates all user scores', async () => {
            const mockScores = { user1: 8.5, user2: 9.0 };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockScores
            });

            const result = await VoteService.calculateAllScores('comp1', { stage1: 0.5 });
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/votes/all-scores',
                expect.objectContaining({ method: 'POST' })
            );
            expect(result).toEqual(mockScores);
        });
    });

    describe('getVotingStatistics', () => {
        it('fetches voting statistics', async () => {
            const mockStats = { totalVotes: 100, averageScore: 7.5 };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockStats
            });

            const result = await VoteService.getVotingStatistics('comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/votes/statistics?competitionId=comp1'),
                expect.any(Object)
            );
            expect(result).toEqual(mockStats);
        });
    });

    describe('getUniqueVoters', () => {
        it('fetches unique voters', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => []
            });

            await VoteService.getUniqueVoters('target1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/votes/unique-voters'),
                expect.any(Object)
            );
        });
    });

    describe('hasUserVoted', () => {
        it('checks if user has voted', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ hasVoted: true })
            });

            const result = await VoteService.hasUserVoted('user1', 'target1', 'comp1', 'stage1');
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('userId=user1'),
                expect.any(Object)
            );
            expect(result).toBe(true);
        });
    });

    describe('rate limiting', () => {
        it('checks rate limit status', () => {
            expect(VoteService.isRateLimited(0, 60)).toBe(false);
            expect(VoteService.isRateLimited(60, 60)).toBe(true);
            expect(VoteService.isRateLimited(61, 60)).toBe(true);
        });

        it('increments rate limit counter', () => {
            VoteService.incrementRateLimit();
            VoteService.incrementRateLimit();
            expect(VoteService.isRateLimited(VoteService.currentMinuteRequests)).toBe(false);
        });

        it('resets rate limit counter', () => {
            VoteService.incrementRateLimit();
            VoteService.incrementRateLimit();
            VoteService.resetRateLimit();
            expect(VoteService.currentMinuteRequests).toBe(0);
        });
    });
});
