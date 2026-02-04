import * as apiClient from './apiClient';

/**
 * VoteService - API service for voting operations
 * Handles voting logic with SQLite backend
 */
class VoteService {
    static BASE_URL = '/votes';
    
    // Rate limiting state
    static currentMinuteRequests = 0;
    static lastMinuteTimestamp = Date.now();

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
            const data = await apiClient.post('/votes', voteData);
            this.incrementRateLimit();
            return data;
        } catch (error) {
            console.error('Error submitting vote:', error);
            // Check for rate limiting - check status code in message or status field
            if (error.message && (error.message.includes('429') || error.status === 429)) {
                throw new Error('Rate limited');
            }
            // Extract message from error if available
            // Try to parse JSON message from error response
            if (error.message) {
                // Check for rate limit message in the response body
                if (error.message.includes('Too many requests')) {
                    throw new Error('Rate limited');
                }
                // Check if message contains a JSON response
                const jsonMatch = error.message.match(/\{[^}]+\}/);
                if (jsonMatch) {
                    try {
                        const parsed = JSON.parse(jsonMatch[0]);
                        if (parsed.message) {
                            throw new Error(parsed.message);
                        }
                    } catch {
                        // Not valid JSON, continue with other parsing
                    }
                }
                // Try to extract message after colon (e.g., "HTTP 400: Invalid vote")
                const colonMatch = error.message.match(/:\s*(.+)$/);
                if (colonMatch && colonMatch[1]) {
                    throw new Error(colonMatch[1]);
                }
            }
            throw error;
        }
    }

    /**
     * Delete an existing vote
     * @param {string} voteId - Vote ID
     * @returns {Promise<Object>}
     */
    static async deleteVote(voteId) {
        try {
            const data = await apiClient.del(`/votes/${voteId}`);
            return data;
        } catch (error) {
            console.error('Error deleting vote:', error);
            throw error;
        }
    }

    /**
     * Get votes by competition with optional filtering
     * @param {string} competitionId - Competition ID
     * @param {Object} filters - Optional filters
     * @returns {Promise<Array>} List of votes
     */
    static async getVotesByCompetition(competitionId, filters = {}) {
        try {
            const params = {
                competitionId,
                ...filters
            };
            const data = await apiClient.get('/votes', params);
            return data;
        } catch (error) {
            console.error('Error fetching votes:', error);
            throw error;
        }
    }

    /**
     * Get user's votes
     * @param {string} userId - User ID
     * @param {string} competitionId - Optional competition ID filter
     * @returns {Promise<Array>} User's votes
     */
    static async getUserVotes(userId, competitionId = null) {
        try {
            const params = { userId };
            if (competitionId) {
                params.competitionId = competitionId;
            }
            const data = await apiClient.get('/votes', params);
            return data;
        } catch (error) {
            console.error('Error fetching user votes:', error);
            throw error;
        }
    }

    /**
     * Get user votes for a specific competition
     * @param {string} userId - User ID
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Array>} User's votes
     */
    static async getUserVotesForCompetition(userId, competitionId) {
        return this.getUserVotes(userId, competitionId);
    }

    /**
     * Get all votes with optional filtering
     * @param {Object} options - Query options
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
            const data = await apiClient.get('/votes', { stageId });
            return data;
        } catch (error) {
            console.error('Error fetching stage votes:', error);
            throw error;
        }
    }

    /**
     * Get votes received by a target user
     * @param {string} targetUserId - Target user ID
     * @returns {Promise<Array>} Votes for the target
     */
    static async getVotesByTarget(targetUserId) {
        try {
            const data = await apiClient.get('/votes', { targetUserId });
            return data;
        } catch (error) {
            console.error('Error fetching target votes:', error);
            throw error;
        }
    }

    /**
     * Calculate user score
     * @param {string} userId - User ID
     * @param {string} competitionId - Competition ID
     * @param {Object} weights - Stage weights
     * @returns {Promise<number>} Calculated score
     */
    static async calculateUserScore(userId, competitionId, weights = {}) {
        try {
            const data = await apiClient.post('/votes/calculate', {
                userId,
                competitionId,
                weights
            });
            return data.score !== undefined ? data.score : data;
        } catch (error) {
            console.error('Error calculating user score:', error);
            throw error;
        }
    }

    /**
     * Calculate all user scores for a competition
     * @param {string} competitionId - Competition ID
     * @param {Object} weights - Stage weights
     * @returns {Promise<Object>} Score calculations
     */
    static async calculateAllScores(competitionId, weights = {}) {
        try {
            const data = await apiClient.post('/votes/all-scores', {
                competitionId,
                weights
            });
            return data;
        } catch (error) {
            console.error('Error calculating all scores:', error);
            throw error;
        }
    }

    /**
     * Get voting statistics
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Voting statistics
     */
    static async getVotingStatistics(competitionId) {
        try {
            const data = await apiClient.get('/votes/statistics', { competitionId });
            return data;
        } catch (error) {
            console.error('Error fetching voting statistics:', error);
            throw error;
        }
    }

    /**
     * Get unique voters for a target user
     * @param {string} targetUserId - Target user ID
     * @returns {Promise<Array>} List of unique voters
     */
    static async getUniqueVoters(targetUserId) {
        try {
            const data = await apiClient.get('/votes/unique-voters', { targetUserId });
            return data;
        } catch (error) {
            console.error('Error fetching unique voters:', error);
            throw error;
        }
    }

    /**
     * Check if user has voted
     * @param {string} userId - User ID
     * @param {string} targetUserId - Target user ID
     * @param {string} competitionId - Competition ID
     * @param {string} stageId - Stage ID
     * @returns {Promise<boolean>} Whether user has voted
     */
    static async hasUserVoted(userId, targetUserId, competitionId, stageId) {
        try {
            const data = await apiClient.get('/votes/has-voted', {
                userId,
                targetUserId,
                competitionId,
                stageId
            });
            return data.hasVoted === true;
        } catch (error) {
            console.error('Error checking if user has voted:', error);
            return false;
        }
    }

    /**
     * Check if rate limited
     * @param {number} requestCount - Current request count
     * @param {number} maxRequests - Maximum requests allowed
     * @returns {boolean} Whether rate limited
     */
    static isRateLimited(requestCount, maxRequests = 60) {
        const count = requestCount !== undefined ? requestCount : this.currentMinuteRequests;
        return count >= maxRequests;
    }

    /**
     * Increment rate limit counter
     */
    static incrementRateLimit() {
        const now = Date.now();
        // Reset counter if a minute has passed
        if (now - this.lastMinuteTimestamp >= 60000) {
            this.currentMinuteRequests = 0;
            this.lastMinuteTimestamp = now;
        }
        this.currentMinuteRequests++;
    }

    /**
     * Reset rate limit counter
     */
    static resetRateLimit() {
        this.currentMinuteRequests = 0;
        this.lastMinuteTimestamp = Date.now();
    }

    /**
     * Check rate limit status
     * @returns {Promise<Object>} Rate limit status
     */
    static async checkRateLimit() {
        try {
            const data = await apiClient.get('/votes/rate-limit');
            return data;
        } catch (error) {
            console.error('Error checking rate limit:', error);
            return {
                allowed: true,
                remaining: 60,
                resetAt: Date.now() + 60000
            };
        }
    }
}

export default VoteService;
