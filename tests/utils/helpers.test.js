import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    debounce,
    throttle,
    formatScore,
    formatRelativeDate,
    formatDate,
    formatLargeNumber,
    generateId,
    calculateWeightedScore,
    groupBy,
    shuffleArray,
    isEmpty,
    safeJsonParse,
    calculateRank,
    canVote
} from '../../src/utils/helpers';

describe('debounce', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('delays function execution', () => {
        const func = vi.fn();
        const debouncedFunc = debounce(func, 100);
        
        debouncedFunc();
        expect(func).not.toHaveBeenCalled();
        
        vi.advanceTimersByTime(100);
        expect(func).toHaveBeenCalledTimes(1);
    });

    it('resets timer on multiple calls', () => {
        const func = vi.fn();
        const debouncedFunc = debounce(func, 100);
        
        debouncedFunc();
        vi.advanceTimersByTime(50);
        debouncedFunc();
        vi.advanceTimersByTime(50);
        expect(func).not.toHaveBeenCalled();
        
        vi.advanceTimersByTime(50);
        expect(func).toHaveBeenCalledTimes(1);
    });

    it('passes arguments to debounced function', () => {
        const func = vi.fn();
        const debouncedFunc = debounce(func, 100);
        
        debouncedFunc('arg1', 'arg2');
        vi.advanceTimersByTime(100);
        expect(func).toHaveBeenCalledWith('arg1', 'arg2');
    });
});

describe('throttle', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('executes function immediately', () => {
        const func = vi.fn();
        const throttledFunc = throttle(func, 100);
        
        throttledFunc();
        expect(func).toHaveBeenCalledTimes(1);
    });

    it('ignores calls during throttle period', () => {
        const func = vi.fn();
        const throttledFunc = throttle(func, 100);
        
        throttledFunc();
        throttledFunc();
        throttledFunc();
        expect(func).toHaveBeenCalledTimes(1);
    });

    it('allows execution after throttle period', () => {
        const func = vi.fn();
        const throttledFunc = throttle(func, 100);
        
        throttledFunc();
        vi.advanceTimersByTime(100);
        throttledFunc();
        expect(func).toHaveBeenCalledTimes(2);
    });
});

describe('formatScore', () => {
    it('formats score with default precision', () => {
        expect(formatScore(8.5)).toBe('8.50');
    });

    it('formats score with custom precision', () => {
        expect(formatScore(8.5555, 3)).toBe('8.556');
        expect(formatScore(8.5, 0)).toBe('9');
    });

    it('handles zero', () => {
        expect(formatScore(0)).toBe('0.00');
    });
});

describe('formatRelativeDate', () => {
    it('returns "Just now" for recent dates', () => {
        const now = new Date().toISOString();
        expect(formatRelativeDate(now)).toBe('Just now');
    });

    it('returns minutes ago', () => {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60000).toISOString();
        expect(formatRelativeDate(fiveMinutesAgo)).toBe('5m ago');
    });

    it('returns hours ago', () => {
        const twoHoursAgo = new Date(Date.now() - 2 * 3600000).toISOString();
        expect(formatRelativeDate(twoHoursAgo)).toBe('2h ago');
    });

    it('returns days ago', () => {
        const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString();
        expect(formatRelativeDate(threeDaysAgo)).toBe('3d ago');
    });
});

describe('formatDate', () => {
    it('formats date to readable string', () => {
        const date = '2024-01-15T00:00:00Z';
        const result = formatDate(date);
        expect(result).toContain('January');
        expect(result).toContain('15');
        expect(result).toContain('2024');
    });
});

describe('formatLargeNumber', () => {
    it('formats thousands with K', () => {
        expect(formatLargeNumber(1500)).toBe('1.5K');
        expect(formatLargeNumber(1000)).toBe('1.0K');
    });

    it('formats millions with M', () => {
        expect(formatLargeNumber(1500000)).toBe('1.5M');
        expect(formatLargeNumber(1000000)).toBe('1.0M');
    });

    it('returns number as string for small numbers', () => {
        expect(formatLargeNumber(999)).toBe('999');
        expect(formatLargeNumber(0)).toBe('0');
    });
});

describe('generateId', () => {
    it('generates unique IDs', () => {
        const id1 = generateId();
        const id2 = generateId();
        expect(id1).not.toBe(id2);
    });

    it('generates string IDs', () => {
        const id = generateId();
        expect(typeof id).toBe('string');
        expect(id.length).toBeGreaterThan(0);
    });
});

describe('calculateWeightedScore', () => {
    it('calculates weighted score correctly', () => {
        const scores = [8, 9, 7];
        const weights = [1, 2, 1];
        // (8*1 + 9*2 + 7*1) / (1+2+1) = 33/4 = 8.25
        expect(calculateWeightedScore(scores, weights)).toBe(8.25);
    });

    it('returns 0 for mismatched arrays', () => {
        expect(calculateWeightedScore([8, 9], [1])).toBe(0);
    });

    it('returns 0 for zero total weight', () => {
        expect(calculateWeightedScore([8, 9], [0, 0])).toBe(0);
    });

    it('handles single score', () => {
        expect(calculateWeightedScore([8], [1])).toBe(8);
    });
});

describe('groupBy', () => {
    it('groups array by key', () => {
        const items = [
            { type: 'a', value: 1 },
            { type: 'b', value: 2 },
            { type: 'a', value: 3 }
        ];
        const result = groupBy(items, 'type');
        expect(result.a).toHaveLength(2);
        expect(result.b).toHaveLength(1);
    });

    it('returns empty object for empty array', () => {
        expect(groupBy([], 'key')).toEqual({});
    });
});

describe('shuffleArray', () => {
    it('returns array of same length', () => {
        const arr = [1, 2, 3, 4, 5];
        const shuffled = shuffleArray(arr);
        expect(shuffled).toHaveLength(5);
    });

    it('contains same elements', () => {
        const arr = [1, 2, 3];
        const shuffled = shuffleArray(arr);
        expect(shuffled.sort()).toEqual([1, 2, 3]);
    });

    it('does not mutate original array', () => {
        const arr = [1, 2, 3];
        shuffleArray(arr);
        expect(arr).toEqual([1, 2, 3]);
    });
});

describe('isEmpty', () => {
    it('returns true for null and undefined', () => {
        expect(isEmpty(null)).toBe(true);
        expect(isEmpty(undefined)).toBe(true);
    });

    it('returns true for empty string', () => {
        expect(isEmpty('')).toBe(true);
        expect(isEmpty('   ')).toBe(true);
    });

    it('returns true for empty array', () => {
        expect(isEmpty([])).toBe(true);
    });

    it('returns true for empty object', () => {
        expect(isEmpty({})).toBe(true);
    });

    it('returns false for non-empty values', () => {
        expect(isEmpty('hello')).toBe(false);
        expect(isEmpty([1])).toBe(false);
        expect(isEmpty({ a: 1 })).toBe(false);
        expect(isEmpty(0)).toBe(false);
    });
});

describe('safeJsonParse', () => {
    it('parses valid JSON', () => {
        expect(safeJsonParse('{"a":1}')).toEqual({ a: 1 });
    });

    it('returns null for invalid JSON', () => {
        expect(safeJsonParse('invalid')).toBeNull();
    });

    it('returns null for empty string', () => {
        expect(safeJsonParse('')).toBeNull();
    });
});

describe('calculateRank', () => {
    it('returns 0 for position 0', () => {
        expect(calculateRank(0)).toBe(0);
    });

    it('returns correct rank for other positions', () => {
        expect(calculateRank(1)).toBe(2);
        expect(calculateRank(5)).toBe(6);
    });

    it('uses default value', () => {
        expect(calculateRank()).toBe(0);
    });
});

describe('canVote', () => {
    it('returns true when user has not voted', () => {
        const userVotes = {};
        expect(canVote('user1', userVotes, 1)).toBe(true);
    });

    it('returns true when user votes are below limit', () => {
        const userVotes = { user1: ['vote1'] };
        expect(canVote('user1', userVotes, 2)).toBe(true);
    });

    it('returns false when user has reached vote limit', () => {
        const userVotes = { user1: ['vote1', 'vote2'] };
        expect(canVote('user1', userVotes, 2)).toBe(false);
    });

    it('uses default maxVotesPerStage', () => {
        const userVotes = { user1: ['vote1'] };
        expect(canVote('user1', userVotes)).toBe(false);
    });
});
