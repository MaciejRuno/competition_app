import * as apiClient from './apiClient';

/**
 * VoteService - API service for voting operations
 * Handles voting logic with SQLite backend
 */
class VoteService {
    static BASE_URL = '/votes';

    /**
     * Submit a new vote
     * @param {Object} voteData - Vote data
     * @param {string} voteData.stageId - Stage ID
     * @param {string} voteData.voterId - Voter user ID
     * @param {string} voteData.targetId - Target user ID
     * @param {number} voteData.score - Score value
     * @returns {Promise<Object>} Created vote
     */
    static async submitVote(voteData) {
        try {
            const data = await apiClient.post(this.BASE_URL, voteData);
            return data;
        } catch (error) {
            console.error('Error submitting vote:', error);
            throw error;
        }
    }

    /**
     * Delete an existing vote
     * @param {string} voteId - Vote ID
     * @returns {Promise<void>}
     */
    static async deleteVote(voteId) {
        try {
            await apiClient.del(`${this.BASE_URL}/${voteId}`);
        } catch (error) {
            console.error('Error deleting vote:', error);
            throw error;
        }
    }

    /**
     * Get all votes with optional filtering
     * @param {Object} options - Query options (stageId, voterId, targetId)
     * @returns {Promise<Array>} List of votes
     */
    static async getVotes(options = {}) {
        try {
            const data = await apiClient.get(this.BASE_URL, options);
            return data;
        } catch (error) {
            console.error('Error fetching votes:', error);
            throw error;
        }
    }

    /**
     * Get all votes for a specific stage
     * @param {string} stageId - Stage ID
     * @returns {Promise<Array>} Stage votes
     */
    static async getVotesByStage(stageId) {
        try {
            const data = await apiClient.get(`${this.BASE_URL}/stage/${stageId}`);
            return data;
        } catch (error) {
            console.error('Error fetching stage votes:', error);
            throw error;
        }
    }

    /**
     * Get user's votes
     * @param {string} voterId - Voter ID
     * @returns {Promise<Array>} User's votes
     */
    static async getUserVotes(voterId) {
        return this.getVotes({ voterId });
    }

    /**
     * Get votes received by a target user
     * @param {string} targetId - Target user ID
     * @returns {Promise<Array>} Votes for the target
     */
    static async getVotesByTarget(targetId) {
        return this.getVotes({ targetId });
    }

    /**
     * Calculate all user scores for a competition
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Score calculations
     */
    static async calculateAllScores(competitionId) {
        try {
            const data = await apiClient.get(`/scores/competition/${competitionId}`);
            return data;
        } catch (error) {
            console.error('Error calculating scores:', error);
            throw error;
        }
    }

    /**
     * Calculate score for a specific user
     * @param {string} userId - User ID
     * @returns {Promise<Object>} User score data
     */
    static async calculateUserScore(userId) {
        try {
            const data = await apiClient.get(`/scores/user/${userId}`);
            return data;
        } catch (error) {
            console.error('Error calculating user score:', error);
            throw error;
        }
    }

    /**
     * Calculate scores for a specific stage
     * @param {string} stageId - Stage ID
     * @returns {Promise<Object>} Stage scores
     */
    static async calculateStageScores(stageId) {
        try {
            const data = await apiClient.get(`/scores/stage/${stageId}`);
            return data;
        } catch (error) {
            console.error('Error calculating stage scores:', error);
            throw error;
        }
    }
}

export default VoteService;
