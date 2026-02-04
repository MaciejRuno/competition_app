import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    generateId,
    getCompetition,
    saveCompetition,
    deleteCompetition,
    getAllCompetitionIds,
    clearAllCompetitions,
    getStorageInfo
} from '@/services/storageService';

const STORAGE_KEY = 'scoring_app_competitions';

// Mock localStorage
const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn()
};

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true
});

describe('storageService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorageMock.getItem.mockReturnValue(null);
    });

    describe('generateId', () => {
        it('should generate a unique string ID', () => {
            const id1 = generateId();
            const id2 = generateId();
            
            expect(typeof id1).toBe('string');
            expect(typeof id2).toBe('string');
            expect(id1).not.toBe(id2);
            expect(id1.length).toBeGreaterThan(0);
        });
    });

    describe('saveCompetition', () => {
        it('should save a competition to localStorage', () => {
            const competition = {
                id: 'test-id',
                name: 'Test Competition',
                createdBy: 'user-1',
                createdAt: new Date(),
                stages: [],
                participants: [],
                votes: []
            };
            
            saveCompetition(competition);
            
            expect(localStorageMock.setItem).toHaveBeenCalled();
            const callArgs = localStorageMock.setItem.mock.calls[0];
            expect(callArgs[0]).toBe(STORAGE_KEY);
            const savedData = JSON.parse(callArgs[1]);
            expect(savedData['test-id'].name).toBe('Test Competition');
        });

        it('should throw error if competition has no ID', () => {
            const competition = {
                name: 'Test Competition',
                createdBy: 'user-1'
            };
            
            expect(() => saveCompetition(competition)).toThrow('Competition must have an ID');
        });

        it('should handle storage quota exceeded', () => {
            const competition = {
                id: 'test-id',
                name: 'Test Competition',
                createdBy: 'user-1',
                createdAt: new Date(),
                stages: [],
                participants: [],
                votes: []
            };
            
            const quotaError = new Error('Quota exceeded');
            quotaError.name = 'QuotaExceededError';
            localStorageMock.setItem.mockImplementation(() => { throw quotaError; });
            
            expect(() => saveCompetition(competition)).toThrow('Storage quota exceeded');
        });
    });

    describe('getCompetition', () => {
        it('should retrieve a competition by ID', () => {
            const competition = {
                id: 'test-id',
                name: 'Test Competition',
                createdBy: 'user-1',
                createdAt: new Date().toISOString(),
                stages: [{ id: 'stage-1', name: 'Stage 1', weight: 50, order: 0 }],
                participants: [{ id: 'user-1', nickname: 'Test User', joinedAt: new Date().toISOString(), isGuest: false }],
                votes: []
            };
            
            localStorageMock.getItem.mockReturnValue(JSON.stringify({ 'test-id': competition }));
            
            const result = getCompetition('test-id');
            
            expect(result).toBeDefined();
            expect(result.name).toBe('Test Competition');
        });

        it('should return null for non-existent competition', () => {
            localStorageMock.getItem.mockReturnValue(JSON.stringify({}));
            
            const result = getCompetition('non-existent');
            expect(result).toBeNull();
        });

        it('should return null for undefined ID', () => {
            const result = getCompetition(undefined);
            expect(result).toBeNull();
        });
    });

    describe('deleteCompetition', () => {
        it('should delete a competition by ID', () => {
            const competitions = {
                'id-1': { id: 'id-1', name: 'Competition 1' },
                'id-2': { id: 'id-2', name: 'Competition 2' }
            };
            
            localStorageMock.getItem.mockReturnValue(JSON.stringify(competitions));
            
            deleteCompetition('id-1');
            
            // Verify setItem was called to save the updated competitions
            expect(localStorageMock.setItem).toHaveBeenCalled();
        });

        it('should return false for non-existent ID', () => {
            localStorageMock.getItem.mockReturnValue(JSON.stringify({}));
            
            const result = deleteCompetition('non-existent');
            expect(result).toBe(false);
        });
    });

    describe('getAllCompetitionIds', () => {
        it('should return all competition IDs', () => {
            const competitions = {
                'id-1': { id: 'id-1', name: 'Competition 1' },
                'id-2': { id: 'id-2', name: 'Competition 2' }
            };
            
            localStorageMock.getItem.mockReturnValue(JSON.stringify(competitions));
            
            const ids = getAllCompetitionIds();
            
            expect(ids).toContain('id-1');
            expect(ids).toContain('id-2');
            expect(ids.length).toBe(2);
        });

        it('should return empty array when no competitions exist', () => {
            localStorageMock.getItem.mockReturnValue(null);
            
            const ids = getAllCompetitionIds();
            expect(ids).toEqual([]);
        });
    });

    describe('clearAllCompetitions', () => {
        it('should remove all competitions from storage', () => {
            clearAllCompetitions();
            
            expect(localStorageMock.removeItem).toHaveBeenCalledWith(STORAGE_KEY);
        });
    });

    describe('getStorageInfo', () => {
        it('should return storage statistics', () => {
            const competitions = {
                'id-1': { id: 'id-1', name: 'Competition 1' }
            };
            
            localStorageMock.getItem.mockReturnValue(JSON.stringify(competitions));
            
            const info = getStorageInfo();
            
            expect(info.competitionCount).toBe(1);
            expect(info.bytesUsed).toBeGreaterThan(0);
            expect(info.bytesRemaining).toBeGreaterThan(0);
        });
    });
});
