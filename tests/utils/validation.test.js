import { describe, it, expect } from 'vitest';
import {
    isValidEmail,
    isValidNickname,
    isValidScore,
    isValidLength,
    isRequired,
    isStrongPassword,
    isValidUrl,
    isValidCompetitionName,
    isValidStageName,
    isValidDescription,
    isValidCompetitionType,
    validateStageConfig,
    validateVoteData,
    validateAll,
    sanitizeInput
} from '../../src/utils/validation';

describe('isValidEmail', () => {
    it('returns true for valid email', () => {
        expect(isValidEmail('test@example.com')).toBe(true);
        expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
    });

    it('returns false for invalid email', () => {
        expect(isValidEmail('invalid')).toBe(false);
        expect(isValidEmail('@example.com')).toBe(false);
        expect(isValidEmail('test@')).toBe(false);
        expect(isValidEmail('')).toBe(false);
    });
});

describe('isValidNickname', () => {
    it('returns true for valid nickname', () => {
        expect(isValidNickname('user123')).toBe(true);
        expect(isValidNickname('john_doe')).toBe(true);
        expect(isValidNickname('ab')).toBe(true);
    });

    it('returns false for too short nickname', () => {
        expect(isValidNickname('a')).toBe(false);
    });

    it('returns false for too long nickname', () => {
        expect(isValidNickname('a'.repeat(21))).toBe(false);
    });

    it('returns false for invalid characters', () => {
        expect(isValidNickname('user-name')).toBe(false);
        expect(isValidNickname('user@name')).toBe(false);
        expect(isValidNickname('user name')).toBe(false);
    });
});

describe('isValidScore', () => {
    it('returns true for valid score', () => {
        expect(isValidScore(50, 0, 100)).toBe(true);
        expect(isValidScore(0, 0, 100)).toBe(true);
        expect(isValidScore(100, 0, 100)).toBe(true);
    });

    it('returns false for score below minimum', () => {
        expect(isValidScore(-1, 0, 100)).toBe(false);
    });

    it('returns false for score above maximum', () => {
        expect(isValidScore(101, 0, 100)).toBe(false);
    });

    it('returns false for non-number', () => {
        expect(isValidScore('50', 0, 100)).toBe(false);
        expect(isValidScore(null, 0, 100)).toBe(false);
    });

    it('uses default min and max', () => {
        expect(isValidScore(50)).toBe(true);
        expect(isValidScore(101)).toBe(false);
        expect(isValidScore(-1)).toBe(false);
    });
});

describe('isValidLength', () => {
    it('returns true for valid length', () => {
        expect(isValidLength('hello', 1, 10)).toBe(true);
    });

    it('returns false for too short', () => {
        expect(isValidLength('hi', 5, 10)).toBe(false);
    });

    it('returns false for too long', () => {
        expect(isValidLength('hello world', 1, 5)).toBe(false);
    });

    it('returns false for non-string', () => {
        expect(isValidLength(123, 1, 10)).toBe(false);
    });
});

describe('isRequired', () => {
    it('returns true for valid values', () => {
        expect(isRequired('text')).toBe(true);
        expect(isRequired(0)).toBe(true);
        expect(isRequired(false)).toBe(true);
    });

    it('returns false for null and undefined', () => {
        expect(isRequired(null)).toBe(false);
        expect(isRequired(undefined)).toBe(false);
    });

    it('returns false for empty string', () => {
        expect(isRequired('')).toBe(false);
        expect(isRequired('   ')).toBe(false);
    });
});

describe('isStrongPassword', () => {
    it('returns true for strong password', () => {
        expect(isStrongPassword('Password123')).toBe(true);
        expect(isStrongPassword('MyStr0ngPwd')).toBe(true);
    });

    it('returns false for weak password (no uppercase)', () => {
        expect(isStrongPassword('password123')).toBe(false);
    });

    it('returns false for weak password (no lowercase)', () => {
        expect(isStrongPassword('PASSWORD123')).toBe(false);
    });

    it('returns false for weak password (no number)', () => {
        expect(isStrongPassword('PasswordABC')).toBe(false);
    });

    it('returns false for short password', () => {
        expect(isStrongPassword('Pass1')).toBe(false);
    });
});

describe('isValidUrl', () => {
    it('returns true for valid URL', () => {
        expect(isValidUrl('https://example.com')).toBe(true);
        expect(isValidUrl('http://localhost:3000')).toBe(true);
    });

    it('returns false for invalid URL', () => {
        expect(isValidUrl('not-a-url')).toBe(false);
        expect(isValidUrl('')).toBe(false);
    });
});

describe('isValidCompetitionName', () => {
    it('returns true for valid name', () => {
        expect(isValidCompetitionName('My Competition')).toBe(true);
    });

    it('returns false for too short name', () => {
        expect(isValidCompetitionName('ab')).toBe(false);
    });

    it('returns false for too long name', () => {
        expect(isValidCompetitionName('a'.repeat(101))).toBe(false);
    });
});

describe('isValidStageName', () => {
    it('returns true for valid name', () => {
        expect(isValidStageName('Round 1')).toBe(true);
    });

    it('returns false for too short name', () => {
        expect(isValidStageName('a')).toBe(false);
    });

    it('returns false for too long name', () => {
        expect(isValidStageName('a'.repeat(51))).toBe(false);
    });
});

describe('isValidDescription', () => {
    it('returns true for valid description', () => {
        expect(isValidDescription('A competition description')).toBe(true);
    });

    it('returns false for empty description', () => {
        expect(isValidDescription('')).toBe(false);
    });

    it('returns false for too long description', () => {
        expect(isValidDescription('a'.repeat(501))).toBe(false);
    });
});

describe('isValidCompetitionType', () => {
    it('returns true for valid types', () => {
        expect(isValidCompetitionType('public')).toBe(true);
        expect(isValidCompetitionType('private')).toBe(true);
        expect(isValidCompetitionType('tournament')).toBe(true);
    });

    it('returns false for invalid type', () => {
        expect(isValidCompetitionType('invalid')).toBe(false);
        expect(isValidCompetitionType('')).toBe(false);
    });
});

describe('validateStageConfig', () => {
    it('returns valid for correct config', () => {
        const config = { name: 'Stage 1', weight: 50, maxScore: 10 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    it('returns error for missing name', () => {
        const config = { weight: 50, maxScore: 10 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage name is required');
    });

    it('returns error for invalid name length', () => {
        const config = { name: 'A', weight: 50, maxScore: 10 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage name must be between 2-50 characters');
    });

    it('returns error for missing weight', () => {
        const config = { name: 'Stage 1', maxScore: 10 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage weight is required');
    });

    it('returns error for invalid weight', () => {
        const config = { name: 'Stage 1', weight: 101, maxScore: 10 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage weight must be between 0-100');
    });

    it('returns error for missing maxScore', () => {
        const config = { name: 'Stage 1', weight: 50 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage max score is required');
    });

    it('returns error for invalid maxScore', () => {
        const config = { name: 'Stage 1', weight: 50, maxScore: 0 };
        const result = validateStageConfig(config);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage max score must be positive');
    });
});

describe('validateVoteData', () => {
    it('returns valid for correct vote', () => {
        const vote = { voterId: 'user1', stageId: 'stage1', score: 8 };
        const result = validateVoteData(vote);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    it('returns error for missing voterId', () => {
        const vote = { stageId: 'stage1', score: 8 };
        const result = validateVoteData(vote);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Voter ID is required');
    });

    it('returns error for invalid voterId type', () => {
        const vote = { voterId: 123, stageId: 'stage1', score: 8 };
        const result = validateVoteData(vote);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Voter ID must be a string');
    });

    it('returns error for missing stageId', () => {
        const vote = { voterId: 'user1', score: 8 };
        const result = validateVoteData(vote);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Stage ID is required');
    });

    it('returns error for non-number score', () => {
        const vote = { voterId: 'user1', stageId: 'stage1', score: '8' };
        const result = validateVoteData(vote);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Score must be a number');
    });

    it('returns error for out of range score', () => {
        const vote = { voterId: 'user1', stageId: 'stage1', score: 101 };
        const result = validateVoteData(vote);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Score must be between 0-100');
    });
});

describe('validateAll', () => {
    it('returns valid when all validators pass', () => {
        const validators = [
            () => ({ isValid: true, errors: [] }),
            () => ({ isValid: true, errors: [] })
        ];
        const result = validateAll({}, validators);
        expect(result.isValid).toBe(true);
    });

    it('returns invalid when any validator fails', () => {
        const validators = [
            () => ({ isValid: true, errors: [] }),
            () => ({ isValid: false, errors: ['Error 1'] })
        ];
        const result = validateAll({}, validators);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Error 1');
    });

    it('collects all errors', () => {
        const validators = [
            () => ({ isValid: false, errors: ['Error 1'] }),
            () => ({ isValid: false, errors: ['Error 2'] })
        ];
        const result = validateAll({}, validators);
        expect(result.errors).toHaveLength(2);
    });
});

describe('sanitizeInput', () => {
    it('returns plain text unchanged', () => {
        expect(sanitizeInput('Hello World')).toBe('Hello World');
    });

    it('escapes HTML tags', () => {
        expect(sanitizeInput('<script>alert("xss")</script>')).not.toContain('<script>');
    });

    it('escapes HTML entities', () => {
        expect(sanitizeInput('<div>test</div>')).not.toContain('<div>');
    });
});
