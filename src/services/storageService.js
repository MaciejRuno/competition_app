/**
 * Storage Service
 * Handles localStorage-based storage operations for competitions
 * Provides synchronous localStorage API for client-side persistence
 */

const STORAGE_KEY = 'scoring_app_competitions';

/**
 * Generate a unique ID for competitions
 * @returns {string} URL-safe unique ID
 */
export function generateId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${timestamp}${random}`;
}

/**
 * Get all competitions from localStorage
 * @returns {Object} Object with competition IDs as keys
 */
function getAllStoredCompetitions() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : {};
    } catch (error) {
        console.error('Error reading from localStorage:', error);
        return {};
    }
}

/**
 * Save all competitions to localStorage
 * @param {Object} competitions - Object with competition IDs as keys
 */
function saveAllStoredCompetitions(competitions) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(competitions));
    } catch (error) {
        if (error.name === 'QuotaExceededError') {
            throw new Error('Storage quota exceeded');
        }
        throw error;
    }
}

/**
 * Retrieve a competition by ID
 * @param {string} id - Competition ID
 * @returns {Object|null} Competition object or null if not found
 */
export function getCompetition(id) {
    if (!id) return null;
    
    try {
        const competitions = getAllStoredCompetitions();
        const competition = competitions[id];
        if (!competition) return null;
        
        // Parse dates back from ISO strings
        return {
            ...competition,
            createdAt: competition.createdAt ? new Date(competition.createdAt) : null
        };
    } catch (error) {
        console.error(`Failed to get competition ${id}:`, error);
        return null;
    }
}

/**
 * Save or update a competition
 * @param {Object} competition - Competition object to save
 * @returns {Object} Saved competition
 */
export function saveCompetition(competition) {
    if (!competition || !competition.id) {
        throw new Error('Competition must have an ID');
    }
    
    try {
        const competitions = getAllStoredCompetitions();
        competitions[competition.id] = {
            ...competition,
            createdAt: competition.createdAt instanceof Date 
                ? competition.createdAt.toISOString() 
                : competition.createdAt
        };
        saveAllStoredCompetitions(competitions);
        return competition;
    } catch (error) {
        if (error.message === 'Storage quota exceeded') {
            throw error;
        }
        console.error('Failed to save competition:', error);
        throw error;
    }
}

/**
 * Delete a competition by ID
 * @param {string} id - Competition ID
 * @returns {boolean} True if deleted, false if not found
 */
export function deleteCompetition(id) {
    if (!id) return false;
    
    try {
        const competitions = getAllStoredCompetitions();
        if (!competitions[id]) {
            return false;
        }
        delete competitions[id];
        saveAllStoredCompetitions(competitions);
        return true;
    } catch (error) {
        console.error(`Failed to delete competition ${id}:`, error);
        return false;
    }
}

/**
 * Get all competition IDs
 * @returns {string[]} Array of competition IDs
 */
export function getAllCompetitionIds() {
    try {
        const competitions = getAllStoredCompetitions();
        return Object.keys(competitions);
    } catch (error) {
        console.error('Failed to get competition IDs:', error);
        return [];
    }
}

/**
 * Clear all competitions from storage
 */
export function clearAllCompetitions() {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
        console.error('Failed to clear competitions:', error);
    }
}

/**
 * Get storage usage info
 * @returns {Object} Storage statistics
 */
export function getStorageInfo() {
    try {
        const competitions = getAllStoredCompetitions();
        const competitionCount = Object.keys(competitions).length;
        const data = localStorage.getItem(STORAGE_KEY) || '';
        const bytesUsed = new Blob([data]).size;
        const maxBytes = 5 * 1024 * 1024; // Approximate localStorage limit (5MB)
        
        return {
            competitionCount,
            bytesUsed,
            bytesRemaining: Math.max(0, maxBytes - bytesUsed)
        };
    } catch (error) {
        console.error('Failed to get storage info:', error);
        return {
            competitionCount: 0,
            bytesUsed: 0,
            bytesRemaining: 5 * 1024 * 1024
        };
    }
}

/**
 * Legacy: Get all competitions as array (async for compatibility)
 * @returns {Promise<Array>} Array of competitions
 */
export async function getAllCompetitions() {
    try {
        const competitions = getAllStoredCompetitions();
        return Object.values(competitions).map(c => ({
            ...c,
            createdAt: c.createdAt ? new Date(c.createdAt) : null
        }));
    } catch (error) {
        console.error('Failed to get competitions:', error);
        return [];
    }
}

/**
 * Legacy: Join a competition (async for compatibility)
 * @param {string} competitionId - Competition ID
 * @param {string} nickname - User nickname
 * @returns {Promise<Object>} User object
 */
export async function joinCompetition(competitionId, nickname) {
    console.warn('joinCompetition is deprecated - use competitionService.joinCompetition');
    return Promise.resolve({
        id: generateId(),
        nickname,
        competitionId,
        joinedAt: new Date()
    });
}

export default {
    generateId,
    getCompetition,
    getAllCompetitions,
    saveCompetition,
    deleteCompetition,
    getAllCompetitionIds,
    joinCompetition,
    clearAllCompetitions,
    getStorageInfo,
};
