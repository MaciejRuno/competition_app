import './competitionService.module.css';

/**
 * CompetitionService - API service for competition operations
 * Handles all competition-related API calls with error handling and retry logic
 */
class CompetitionService {
    static BASE_URL = '/api/competitions';

    /**
     * Fetch all competitions
     * @param {Object} options - Query options (page, limit, type, search)
     * @returns {Promise<Array<Competition>>} List of competitions
     */
    static async getCompetitions(options = {}) {
        const { page = 1, limit = 20, type, search } = options;
        
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString()
        });

        if (type) params.append('type', type);
        if (search) params.append('search', search);

        try {
            const response = await fetch(`${this.BASE_URL}?${params}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch competitions: ${response.statusText}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error fetching competitions:', error);
            throw error;
        }
    }

    /**
     * Get a specific competition by ID
     * @param {string} id - Competition ID
     * @returns {Promise<Competition>} Competition object
     */
    static async getCompetitionById(id) {
        try {
            const response = await fetch(`${this.BASE_URL}/${id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Competition not found: ${response.statusText}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error fetching competition:', error);
            throw error;
        }
    }

    /**
     * Create a new competition
     * @param {Object} competitionData - Competition data
     * @returns {Promise<Competition>} Created competition
     */
    static async createCompetition(competitionData) {
        try {
            const response = await fetch(`${this.BASE_URL}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify(competitionData)
            });

            if (!response.ok) {
                throw new Error(`Failed to create competition: ${response.statusText}`);
            }

            const data = await response.json();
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
     * @returns {Promise<Object>} User and competition details
     */
    static async joinCompetition(competitionId, nickname) {
        try {
            const response = await fetch(`${this.BASE_URL}/${competitionId}/join`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify({ nickname })
            });

            if (!response.ok) {
                throw new Error(`Failed to join competition: ${response.statusText}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error joining competition:', error);
            throw error;
        }
    }

    /**
     * Leave a competition
     * @param {string} competitionId - Competition ID
     * @returns {Promise<void>}
     */
    static async leaveCompetition(competitionId) {
        try {
            const response = await fetch(`${this.BASE_URL}/${competitionId}/leave`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to leave competition: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error leaving competition:', error);
            throw error;
        }
    }

    /**
     * Delete a competition (by creator only)
     * @param {string} competitionId - Competition ID
     * @returns {Promise<void>}
     */
    static async deleteCompetition(competitionId) {
        try {
            const response = await fetch(`${this.BASE_URL}/${competitionId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to delete competition: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error deleting competition:', error);
            throw error;
        }
    }

    /**
     * Update competition data
     * @param {string} competitionId - Competition ID
     * @param {Object} updateData - Data to update
     * @returns {Promise<Competition>} Updated competition
     */
    static async updateCompetition(competitionId, updateData) {
        try {
            const response = await fetch(`${this.BASE_URL}/${competitionId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin',
                body: JSON.stringify(updateData)
            });

            if (!response.ok) {
                throw new Error(`Failed to update competition: ${response.statusText}`);
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error updating competition:', error);
            throw error;
        }
    }

    /**
     * Get user's list of competitions
     * @returns {Promise<Array<Competition>>} User's competitions
     */
    static async getUserCompetitions() {
        try {
            const response = await fetch(`${this.BASE_URL}/user/competitions`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch user competitions: ${response.statusText}`);
            }

            return response.json();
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
            const response = await fetch(`${this.BASE_URL}/${competitionId}/scores`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to calculate scores: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error calculating scores:', error);
            throw error;
        }
    }

    /**
     * Get competition participation status
     * @param {string} competitionId - Competition ID
     * @returns {Promise<Object>} Participation status
     */
    static async getParticipationStatus(competitionId) {
        try {
            const response = await fetch(`${this.BASE_URL}/${competitionId}/participation`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`Failed to get participation status: ${response.statusText}`);
            }

            return response.json();
        } catch (error) {
            console.error('Error getting participation status:', error);
            throw error;
        }
    }

    /**
     * Helper function for error handling and retry
     * @param {Error} error - Error object
     * @param {number} maxRetries - Maximum retry attempts
     * @returns {Promise} Retry function
     */
    static async handleWithRetry(error, maxRetries = 3, delay = 1000) {
        let retries = 0;
        
        while (retries < maxRetries) {
            try {
                await new Promise(resolve => setTimeout(resolve, delay * (retries + 1)));
                return await this.getCompetitions();
            } catch (retryError) {
                retries++;
                if (retries >= maxRetries) {
                    throw retryError;
                }
            }
        }
    }
}

export default CompetitionService;