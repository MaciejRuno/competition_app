import * as apiClient from './apiClient';

/**
 * CompetitionService - API service for competition operations
 * Handles all competition-related API calls with SQLite backend
 */
class CompetitionService {
    static BASE_URL = '/competitions';

    /**
     * Fetch all competitions
     * @param {Object} options - Query options (page, limit, search)
     * @returns {Promise<Array>} List of competitions
     */
    static async getCompetitions(options = {}) {
        try {
            const data = await apiClient.get(this.BASE_URL, options);
            return data;
        } catch (error) {
            console.error('Error fetching competitions:', error);
            throw new Error('Failed to fetch competitions');
        }
    }

    /**
     * Get a specific competition by ID
     * @param {string} id - Competition ID
     * @returns {Promise<Object>} Competition object
     */
    static async getCompetitionById(id) {
        try {
            const data = await apiClient.get(`${this.BASE_URL}/${id}`);
            return data;
        } catch (error) {
            console.error('Error fetching competition:', error);
            throw new Error('Competition not found');
        }
    }

    /**
     * Create a new competition
     * @param {Object} competitionData - Competition data
     * @returns {Promise<Object>} Created competition
     */
    static async createCompetition(competitionData) {
        try {
            const data = await apiClient.post(this.BASE_URL, competitionData);
            return data;
        } catch (error) {
            console.error('Error creating competition:', error);
            throw new Error('Failed to create competition');
        }
    }

    /**
     * Join an existing competition
     * @param {string} competitionId - Competition ID
     * @param {string} nickname - User nickname
     * @param {boolean} isGuest - Whether joining as guest
     * @param {string} password - Optional password for reserved nicknames
     * @param {string} registeredUserId - Optional registered user ID for authenticated users
     * @returns {Promise<Object>} User object
     */
    static async joinCompetition(competitionId, nickname, isGuest = false, password = null, registeredUserId = null) {
        try {
            const data = await apiClient.post(
                `${this.BASE_URL}/${competitionId}/join`,
                { nickname, isGuest, password, registeredUserId }
            );
            return data;
        } catch (error) {
            console.error('Error joining competition:', error);
            throw error;
        }
    }

    /**
     * Check if a nickname is reserved (registered)
     * @param {string} nickname - Nickname to check
     * @returns {Promise<Object>} Check result with isReserved flag
     */
    static async checkNicknameReserved(nickname) {
        try {
            const data = await apiClient.get(`/auth/check/${encodeURIComponent(nickname)}`);
            return data;
        } catch (error) {
            console.error('Error checking nickname:', error);
            throw error;
        }
    }

    /**
     * Leave a competition
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Response object
     */
    static async leaveCompetition(competitionId) {
        try {
            const data = await apiClient.del(`${this.BASE_URL}/${competitionId}/leave`);
            return data;
        } catch (error) {
            console.error('Error leaving competition:', error);
            throw error;
        }
    }

    /**
     * Delete a competition
     * @param {string} competitionId - Competition ID
     * @returns {Promise<void>}
     */
    static async deleteCompetition(competitionId) {
        try {
            await apiClient.del(`${this.BASE_URL}/${competitionId}`);
        } catch (error) {
            console.error('Error deleting competition:', error);
            throw error;
        }
    }

    /**
     * Update a competition
     * @param {string} competitionId - Competition ID
     * @param {Object} competitionData - Competition data to update
     * @returns {Promise<Object>} Updated competition
     */
    static async updateCompetition(competitionId, competitionData) {
        try {
            const data = await apiClient.patch(
                `${this.BASE_URL}/${competitionId}`,
                competitionData
            );
            return data;
        } catch (error) {
            console.error('Error updating competition:', error);
            throw error;
        }
    }

    /**
     * Get user's competitions
     * @returns {Promise<Array>} List of competitions
     */
    static async getUserCompetitions() {
        try {
            const data = await apiClient.get(`${this.BASE_URL}/user/competitions`);
            return data;
        } catch (error) {
            console.error('Error fetching user competitions:', error);
            throw error;
        }
    }

    /**
     * Calculate final scores for all participants
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Score calculations
     */
    static async calculateFinalScores(competitionId) {
        try {
            const data = await apiClient.get(`${this.BASE_URL}/${competitionId}/scores`);
            return data;
        } catch (error) {
            console.error('Error calculating scores:', error);
            throw error;
        }
    }

    /**
     * Get participation status for current user
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Participation status
     */
    static async getParticipationStatus(competitionId) {
        try {
            const data = await apiClient.get(`${this.BASE_URL}/${competitionId}/participation`);
            return data;
        } catch (error) {
            console.error('Error fetching participation status:', error);
            throw error;
        }
    }

    /**
     * Start a competition (move from lobby to active)
     * Only the creator can start
     * @param {string} competitionId - Competition ID
     * @param {string} userId - Creator's user ID
     * @returns {Promise<Object>} Response with success status
     */
    static async startCompetition(competitionId, userId) {
        try {
            const data = await apiClient.post(
                `${this.BASE_URL}/${competitionId}/start`,
                { userId }
            );
            return data;
        } catch (error) {
            console.error('Error starting competition:', error);
            throw error;
        }
    }

    /**
     * Archive a competition (move from active to archived)
     * Only the creator can archive
     * @param {string} competitionId - Competition ID
     * @param {string} userId - Creator's user ID
     * @returns {Promise<Object>} Response with success status
     */
    static async archiveCompetition(competitionId, userId) {
        try {
            const data = await apiClient.post(
                `${this.BASE_URL}/${competitionId}/archive`,
                { userId }
            );
            return data;
        } catch (error) {
            console.error('Error archiving competition:', error);
            throw error;
        }
    }

    /**
     * Handle API call with retry logic
     * @param {Error} error - The error that triggered the retry
     * @param {number} maxRetries - Maximum number of retries
     * @param {number} delay - Delay between retries in ms
     * @returns {Promise<any>} Response data
     */
    static async handleWithRetry(error, maxRetries = 3, delay = 1000) {
        let lastError = error;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                // Wait before retrying
                await new Promise(resolve => setTimeout(resolve, delay * attempt));
                
                // Attempt to fetch competitions as a simple retry test
                const data = await apiClient.get(this.BASE_URL);
                return data;
            } catch (retryError) {
                lastError = retryError;
                console.warn(`Retry attempt ${attempt} failed:`, retryError.message);
            }
        }
        
        throw lastError;
    }
}

export default CompetitionService;
