import './voteService.module.css';

/**
 * VoteService - API service for voting operations
 * Handles voting logic with rate limiting and duplicate prevention
 */
class VoteService {
    static BASE_URL = '/api/votes';

    /**
     * Submit a new vote
     * @param {Object} voteData - Vote data
     * @param {string} voteData.competitionId - Competition ID
     * @param {string} voteData.voterId - Voter user ID
     * @param {string} voteData.targetUserId - Target user ID (optional)
     * @param {string} voteData.stageId - Stage ID
     * @param {number} voteData.score - Score value
     * @param {string} voteData.comment - Optional comment
     * @returns {Promise<Vote>} Created vote
     */
    static async submitVote(voteData) {
        try {
            const response = await fetch(`${this.BASE_URL}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify(voteData)
            });

            if (!response.ok) {
                const errorData = await response.json();
                if (response.status === 429) {
                    throw new Error(`Rate limited: ${errorData.message || 'Too many requests'}`);
                }
                throw new Error(`Failed to submit vote: ${errorData.message || response.statusText}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error submitting vote:', error);
            throw error;
        }
    }

    /**
     * Delete an existing vote
     * @param {string} voteId - Vote ID
     * @returns {Promise<Vote>} Deleted vote data
     */
    static async deleteVote(voteId) {
        try {
            const response = await fetch(`${this.BASE_URL}/${voteId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to delete vote: ${response.statusText}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error deleting vote:', error);
            throw error;
        }
    }

    /**
     * Get all votes for a competition
     * @param {string} competitionId - Competition ID
     * @param {Object} options - Query options (userId, stageId, dateRange)
     * @returns {Promise<Array<Vote>>} List of votes
     */
    static async getVotesByCompetition(competitionId, options = {}) {
        const { userId, stageId, dateRange } = options;
        
        const params = new URLSearchParams({
            competitionId
        });

        if (userId) params.append('userId', userId);
        if (stageId) params.append('stageId', stageId);
        if (dateRange) params.append('dateRange', dateRange);

        try {
            const response = await fetch(`${this.BASE_URL}?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch votes: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error fetching votes:', error);
            throw error;
        }
    }

    /**
     * Get user's votes
     * @param {string} userId - User ID
     * @param {string} competitionId - Competition ID (optional)
     * @returns {Promise<Array<Vote>>} User's votes
     */
    static async getUserVotes(userId, competitionId = null) {
        const params = new URLSearchParams();
        params.append('userId', userId);

        if (competitionId) {
            params.append('competitionId', competitionId);
        }

        try {
            const response = await fetch(`${this.BASE_URL}?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get user votes: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting user votes:', error);
            throw error;
        }
    }

    /**
     * Get user's votes for a specific competition
     * @param {string} userId - User ID
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Array<Vote>>} Votes for the competition
     */
    static async getUserVotesForCompetition(userId, competitionId) {
        const params = new URLSearchParams({
            userId,
            competitionId
        });

        try {
            const response = await fetch(`${this.BASE_URL}?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get user votes for competition: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting user votes for competition:', error);
            throw error;
        }
    }

    /**
     * Get votes for a specific stage
     * @param {string} stageId - Stage ID
     * @param {string} competitionId - Competition ID (optional)
     * @returns {Promise<Array<Vote>>} Stage votes
     */
    static async getVotesByStage(stageId, competitionId = null) {
        const params = new URLSearchParams({
            stageId
        });

        if (competitionId) {
            params.append('competitionId', competitionId);
        }

        try {
            const response = await fetch(`${this.BASE_URL}?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get stage votes: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting stage votes:', error);
            throw error;
        }
    }

    /**
     * Get votes by target user
     * @param {string} targetUserId - Target user ID
     * @param {string} competitionId - Competition ID (optional)
     * @returns {Promise<Array<Vote>>} Votes received by target user
     */
    static async getVotesByTarget(targetUserId, competitionId = null) {
        const params = new URLSearchParams({
            targetUserId
        });

        if (competitionId) {
            params.append('competitionId', competitionId);
        }

        try {
            const response = await fetch(`${this.BASE_URL}?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get target votes: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting target votes:', error);
            throw error;
        }
    }

    /**
     * Calculate overall score for a user
     * @param {string} targetUserId - Target user ID
     * @param {string} competitionId - Competition ID
     * @param {Object} stageWeights - Stage weights configuration
     * @returns {Promise<number>} Calculated score
     */
    static async calculateUserScore(targetUserId, competitionId, stageWeights) {
        try {
            const response = await fetch(`${this.BASE_URL}/calculate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    targetUserId,
                    competitionId,
                    stageWeights
                })
            });

            if (!response.ok) {
                throw new Error(`Failed to calculate score: ${response.statusText}`);
            }

            const data = await response.json();
            return data.score;
        } catch (error) {
            console.error('Error calculating user score:', error);
            throw error;
        }
    }

    /**
     * Calculate all user scores for a competition
     * @param {string} competitionId - Competition ID
     * @param {Object} stageWeights - Stage weights configuration
     * @returns {Promise<Object>} Score calculations per user
     */
    static async calculateAllScores(competitionId, stageWeights) {
        try {
            const response = await fetch(`${this.BASE_URL}/all-scores`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify({
                    competitionId,
                    stageWeights
                })
            });

            if (!response.ok) {
                throw new Error(`Failed to calculate all scores: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error calculating all scores:', error);
            throw error;
        }
    }

    /**
     * Get voting statistics for a competition
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Voting statistics
     */
    static async getVotingStatistics(competitionId) {
        try {
            const response = await fetch(`${this.BASE_URL}/statistics?competitionId=${competitionId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get statistics: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting voting statistics:', error);
            throw error;
        }
    }

    /**
     * Get unique voters for a target user
     * @param {string} targetUserId - Target user ID
     * @param {string} competitionId - Competition ID (optional)
     * @returns {Promise<Array<Object>>> List of unique voters
     */
    static async getUniqueVoters(targetUserId, competitionId = null) {
        const params = new URLSearchParams({
            targetUserId
        });

        if (competitionId) {
            params.append('competitionId', competitionId);
        }

        try {
            const response = await fetch(`${this.BASE_URL}/unique-voters?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get unique voters: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting unique voters:', error);
            throw error;
        }
    }

    /**
     * Check if user has already voted
     * @param {string} userId - User ID
     * @param {string} targetUserId - Target user ID
     * @param {string} competitionId - Competition ID
     * @param {string} stageId - Stage ID
     * @returns {Promise<boolean>} Whether user has voted
     */
    static async hasUserVoted(userId, targetUserId, competitionId, stageId) {
        try {
            const response = await fetch(
                `${this.BASE_URL}/check?userId=${userId}&targetUserId=${targetUserId}&competitionId=${competitionId}&stageId=${stageId}`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'same-origin'
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to check voting status: ${response.statusText}`);
            }

            const data = await response.json();
            return data.hasVoted;
        } catch (error) {
            console.error('Error checking voting status:', error);
            throw error;
        }
    }

    /**
     * Rate limiting helper
     * @param {number} requestsThisMinute - Number of requests this minute
     * @param {number} maxRequests - Maximum allowed requests
     * @returns {boolean} Whether rate limit is exceeded
     */
    static isRateLimited(requestsThisMinute = 0, maxRequests = 60) {
        return requestsThisMinute >= maxRequests;
    }

    /**
     * Reset rate limit tracking
     */
    static resetRateLimit() {
        this.currentMinuteRequests = 0;
    }

    /**
     * Increment rate limit counter
     */
    static incrementRateLimit() {
        if (!this.currentMinuteRequests) {
            this.currentMinuteRequests = 0;
        }
        this.currentMinuteRequests++;
    }
}

// Initialize rate limit counter
VoteService.currentMinuteRequests = 0;

export default VoteService;