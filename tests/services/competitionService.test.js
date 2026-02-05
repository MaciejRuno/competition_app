import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import CompetitionService from '../../src/services/competitionService';

describe('CompetitionService', () => {
    beforeEach(() => {
        global.fetch = vi.fn();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('getCompetitions', () => {
        it('fetches competitions with default options', async () => {
            const mockCompetitions = [{ id: '1', name: 'Test Competition' }];
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockCompetitions
            });

            const result = await CompetitionService.getCompetitions();
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/competitions'),
                expect.objectContaining({
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' }
                })
            );
            expect(result).toEqual(mockCompetitions);
        });

        it('fetches competitions with custom options', async () => {
            const mockCompetitions = [];
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockCompetitions
            });

            await CompetitionService.getCompetitions({ 
                page: 2, 
                limit: 10, 
                type: 'public', 
                search: 'test' 
            });
            
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('page=2'),
                expect.any(Object)
            );
            expect(fetch).toHaveBeenCalledWith(
                expect.stringContaining('limit=10'),
                expect.any(Object)
            );
        });

        it('throws error when fetch fails', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                statusText: 'Not Found'
            });

            await expect(CompetitionService.getCompetitions()).rejects.toThrow('Failed to fetch competitions');
        });
    });

    describe('getCompetitionById', () => {
        it('fetches competition by id', async () => {
            const mockCompetition = { id: '123', name: 'Test' };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockCompetition
            });

            const result = await CompetitionService.getCompetitionById('123');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/123',
                expect.any(Object)
            );
            expect(result).toEqual(mockCompetition);
        });

        it('throws error when competition not found', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                statusText: 'Not Found'
            });

            await expect(CompetitionService.getCompetitionById('999')).rejects.toThrow('Competition not found');
        });
    });

    describe('createCompetition', () => {
        it('creates competition with data', async () => {
            const mockData = { name: 'New Competition' };
            const mockResponse = { id: '1', ...mockData };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await CompetitionService.createCompetition(mockData);
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify(mockData)
                })
            );
            expect(result).toEqual(mockResponse);
        });

        it('throws error when creation fails', async () => {
            fetch.mockResolvedValueOnce({
                ok: false,
                statusText: 'Bad Request'
            });

            await expect(CompetitionService.createCompetition({})).rejects.toThrow('Failed to create competition');
        });
    });

    describe('joinCompetition', () => {
        it('joins competition with nickname', async () => {
            const mockResponse = { userId: 'user1', competitionId: 'comp1' };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await CompetitionService.joinCompetition('comp1', 'testuser');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1/join',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify({ nickname: 'testuser', isGuest: false, password: null, registeredUserId: null })
                })
            );
            expect(result).toEqual(mockResponse);
        });

        it('joins competition as guest', async () => {
            const mockResponse = { userId: 'user1', competitionId: 'comp1', isGuest: true };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse
            });

            const result = await CompetitionService.joinCompetition('comp1', 'guestuser', true);
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1/join',
                expect.objectContaining({
                    method: 'POST',
                    body: JSON.stringify({ nickname: 'guestuser', isGuest: true, password: null, registeredUserId: null })
                })
            );
            expect(result).toEqual(mockResponse);
        });
    });

    describe('leaveCompetition', () => {
        it('leaves competition', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true })
            });

            await CompetitionService.leaveCompetition('comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1/leave',
                expect.objectContaining({ method: 'DELETE' })
            );
        });
    });

    describe('deleteCompetition', () => {
        it('deletes competition', async () => {
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true })
            });

            await CompetitionService.deleteCompetition('comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1',
                expect.objectContaining({ method: 'DELETE' })
            );
        });
    });

    describe('updateCompetition', () => {
        it('updates competition data', async () => {
            const updateData = { name: 'Updated Name' };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ id: 'comp1', ...updateData })
            });

            const result = await CompetitionService.updateCompetition('comp1', updateData);
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1',
                expect.objectContaining({
                    method: 'PATCH',
                    body: JSON.stringify(updateData)
                })
            );
        });
    });

    describe('getUserCompetitions', () => {
        it('fetches user competitions', async () => {
            const mockCompetitions = [{ id: '1', name: 'My Competition' }];
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockCompetitions
            });

            const result = await CompetitionService.getUserCompetitions();
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/user/competitions',
                expect.any(Object)
            );
            expect(result).toEqual(mockCompetitions);
        });
    });

    describe('calculateFinalScores', () => {
        it('calculates final scores', async () => {
            const mockScores = { user1: 8.5, user2: 9.0 };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockScores
            });

            const result = await CompetitionService.calculateFinalScores('comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1/scores',
                expect.any(Object)
            );
            expect(result).toEqual(mockScores);
        });
    });

    describe('getParticipationStatus', () => {
        it('gets participation status', async () => {
            const mockStatus = { isParticipant: true };
            fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockStatus
            });

            const result = await CompetitionService.getParticipationStatus('comp1');
            
            expect(fetch).toHaveBeenCalledWith(
                '/api/competitions/comp1/participation',
                expect.any(Object)
            );
            expect(result).toEqual(mockStatus);
        });
    });

    describe('handleWithRetry', () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        it('retries on failure and succeeds', async () => {
            fetch
                .mockRejectedValueOnce(new Error('Network error'))
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => []
                });

            const promise = CompetitionService.handleWithRetry(new Error(), 3, 10);
            
            // Wait for all retry attempts
            await vi.runAllTimersAsync();
            
            const result = await promise;
            expect(result).toEqual([]);
        });

        it('throws after max retries', async () => {
            fetch.mockRejectedValue(new Error('Network error'));

            const promise = CompetitionService.handleWithRetry(new Error(), 2, 10).catch(err => err);
            
            // Wait for all retry attempts
            await vi.runAllTimersAsync();
            
            const result = await promise;
            expect(result.message).toBe('Network error');
        });
    });
});
