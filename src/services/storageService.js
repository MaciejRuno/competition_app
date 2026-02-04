/**
 * Storage Service
 * Handles API-based storage operations for competitions
 * Replaces localStorage with SQLite backend API
 */

import * as apiClient from './apiClient';

/**
 * Generate a unique ID for competitions (client-side fallback)
 * @returns {string} URL-safe unique ID
 */
export function generateId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${timestamp}${random}`;
}

/**
 * Retrieve a competition by ID
 * @param {string} id - Competition ID
 * @returns {Promise<Object|null>} Competition object or null if not found
 */
export async function getCompetition(id) {
    if (!id) return null;
    
    try {
        const competition = await apiClient.get(`/competitions/${id}`);
        return competition;
    } catch (error) {
        if (error.message.includes('not found')) {
            return null;
        }
        console.error(`Failed to get competition ${id}:`, error);
        throw error;
    }
}

/**
 * Get all competitions
 * @returns {Promise<Array>} Array of competitions
 */
export async function getAllCompetitions() {
    try {
        const competitions = await apiClient.get('/competitions');
        return competitions;
    } catch (error) {
        console.error('Failed to get competitions:', error);
        return [];
    }
}

/**
 * Save or update a competition
 * @param {Object} competition - Competition object to save
 * @returns {Promise<Object>} Saved competition
 */
export async function saveCompetition(competition) {
    if (!competition) {
        throw new Error('Competition is required');
    }
    
    try {
        // If competition has an ID, it might be an update
        // Otherwise, create new
        if (competition.id) {
            // Try to get existing competition
            const existing = await getCompetition(competition.id);
            if (existing) {
                // Update existing (not fully implemented in backend yet)
                console.warn('Competition update not fully implemented, returning existing');
                return existing;
            }
        }
        
        // Create new competition
        const created = await apiClient.post('/competitions', competition);
        return created;
    } catch (error) {
        console.error('Failed to save competition:', error);
        throw error;
    }
}

/**
 * Delete a competition by ID
 * @param {string} id - Competition ID
 * @returns {Promise<boolean>} True if deleted, false if not found
 */
export async function deleteCompetition(id) {
    if (!id) return false;
    
    try {
        await apiClient.del(`/competitions/${id}`);
        return true;
    } catch (error) {
        if (error.message.includes('not found')) {
            return false;
        }
        console.error(`Failed to delete competition ${id}:`, error);
        throw error;
    }
}

/**
 * Get all competition IDs
 * @returns {Promise<string[]>} Array of competition IDs
 */
export async function getAllCompetitionIds() {
    try {
        const competitions = await getAllCompetitions();
        return competitions.map(c => c.id);
    } catch (error) {
        console.error('Failed to get competition IDs:', error);
        return [];
    }
}

/**
 * Join a competition
 * @param {string} competitionId - Competition ID
 * @param {string} nickname - User nickname
 * @returns {Promise<Object>} User object
 */
export async function joinCompetition(competitionId, nickname) {
    try {
        const user = await apiClient.post(`/competitions/${competitionId}/join`, { nickname });
        return user;
    } catch (error) {
        console.error('Failed to join competition:', error);
        throw error;
    }
}

/**
 * Legacy: Clear all competitions (no-op with API backend)
 * @deprecated Storage is now server-side
 */
export function clearAllCompetitions() {
    console.warn('clearAllCompetitions is deprecated - storage is now server-side');
    return Promise.resolve();
}

/**
 * Legacy: Get storage usage info (returns dummy values for API backend)
 * @deprecated Storage is now server-side
 */
export function getStorageInfo() {
    console.warn('getStorageInfo is deprecated - storage is now server-side');
    return Promise.resolve({ 
        competitionCount: 0, 
        bytesUsed: 0, 
        bytesRemaining: Infinity 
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
