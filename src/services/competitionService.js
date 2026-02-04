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
            throw error;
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
            throw error;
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
            throw error;
        }
    }

    /**
     * Join an existing competition
     * @param {string} competitionId - Competition ID
     * @param {string} nickname - User nickname
     * @returns {Promise<Object>} User object
     */
    static async joinCompetition(competitionId, nickname) {
        try {
            const data = await apiClient.post(
                `${this.BASE_URL}/${competitionId}/join`,
                { nickname }
            );
            return data;
        } catch (error) {
            console.error('Error joining competition:', error);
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
     * Calculate final scores for all participants
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Score calculations
     */
    static async calculateFinalScores(competitionId) {
        try {
            const data = await apiClient.get(`/scores/competition/${competitionId}`);
            return data;
        } catch (error) {
            console.error('Error calculating scores:', error);
            throw error;
        }
    }
}

export default CompetitionService;
