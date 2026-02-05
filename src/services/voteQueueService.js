/**
 * VoteQueueService - Manages a queue of vote requests
 * Ensures all votes are saved even when user votes rapidly
 * 
 * Features:
 * - Sequential processing of votes (one at a time)
 * - Automatic retry on failure with exponential backoff
 * - Persistence to localStorage for offline scenarios
 * - Per-field status tracking for UI feedback
 */
class VoteQueueService {
    constructor() {
        this.queue = [];
        this.processing = false;
        this.currentRequest = null;
        this.subscribers = new Set();
        this.initialized = false;
    }
    
    /**
     * Lazy initialization - call this before using the service
     */
    init() {
        if (this.initialized) return;
        
        // Load any pending votes from localStorage
        this.loadFromStorage();
        
        // Start processing if there are pending votes
        if (this.queue.length > 0) {
            this.processQueue();
        }
        
        this.initialized = true;
    }

    /**
     * Subscribe to status changes
     * @param {Function} callback - Callback function(status)
     * @returns {Function} Unsubscribe function
     */
    subscribe(callback) {
        this.init();
        this.subscribers.add(callback);
        return () => this.subscribers.delete(callback);
    }

    /**
     * Notify subscribers of status change
     */
    notifySubscribers() {
        const status = this.getStatus();
        this.subscribers.forEach(cb => {
            try {
                cb(status);
            } catch (e) {
                console.error('Error in subscriber callback:', e);
            }
        });
    }

    /**
     * Get current queue status
     * @returns {Object} Status object with pending count and field statuses
     */
    getStatus() {
        return {
            pendingCount: this.queue.length,
            isProcessing: this.processing,
            currentRequest: this.currentRequest,
            pendingFields: this.queue.map(r => ({ stageId: r.stageId, targetId: r.targetId }))
        };
    }

    /**
     * Check if a specific field has a pending vote
     * @param {string} stageId - Stage ID
     * @param {string} targetId - Target participant ID
     * @returns {boolean} Whether the field has a pending vote
     */
    isPending(stageId, targetId) {
        this.init();
        return this.queue.some(r => r.stageId === stageId && r.targetId === targetId);
    }

    /**
     * Add a vote request to the queue
     * If a request for the same field already exists, it will be replaced
     * @param {Object} request - Vote request
     * @param {string} request.stageId - Stage ID
     * @param {string} request.voterId - Voter ID
     * @param {string} request.targetId - Target participant ID
     * @param {number} request.score - Score value
     */
    add(request) {
        // Ensure initialized
        this.init();
        
        // Remove any existing request for the same field
        this.queue = this.queue.filter(r => 
            !(r.stageId === request.stageId && r.targetId === request.targetId)
        );

        // Add new request
        const voteRequest = {
            ...request,
            id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            status: 'pending',
            retryCount: 0,
            createdAt: Date.now()
        };

        this.queue.push(voteRequest);
        this.saveToStorage();
        this.notifySubscribers();

        // Start processing if not already running
        if (!this.processing) {
            this.processQueue();
        }
    }

    /**
     * Process the queue sequentially
     */
    async processQueue() {
        if (this.processing || this.queue.length === 0) {
            return;
        }

        this.processing = true;
        this.notifySubscribers();

        while (this.queue.length > 0) {
            // Get the next request
            const request = this.queue[0];
            this.currentRequest = request;
            request.status = 'sending';
            this.notifySubscribers();

            try {
                await this.sendVote(request);
                
                // Success - remove from queue
                this.queue.shift();
                this.saveToStorage();
                this.notifySubscribers();
            } catch (error) {
                console.error('Vote submission failed:', error);
                request.status = 'failed';
                
                // Check if we should retry
                if (request.retryCount < 3) {
                    request.retryCount++;
                    const delay = Math.pow(2, request.retryCount) * 1000; // Exponential backoff
                    console.log(`Retrying vote in ${delay}ms (attempt ${request.retryCount})`);
                    
                    // Wait before retrying
                    await new Promise(resolve => setTimeout(resolve, delay));
                    request.status = 'pending';
                } else {
                    // Max retries reached - keep in queue for later manual retry
                    // Move to end of queue to try other votes first
                    this.queue.shift();
                    this.queue.push(request);
                    console.warn('Max retries reached for vote, moving to end of queue');
                }
                
                this.saveToStorage();
                this.notifySubscribers();
            }
        }

        this.processing = false;
        this.currentRequest = null;
        this.notifySubscribers();
    }

    /**
     * Send a single vote to the API
     * @param {Object} request - Vote request
     * @returns {Promise} API response
     */
    async sendVote(request) {
        // Dynamic import to avoid circular dependency issues
        const module = await import('./voteService');
        const VoteService = module.default;
        return VoteService.submitVote({
            stageId: request.stageId,
            voterId: request.voterId,
            targetId: request.targetId,
            score: request.score
        });
    }

    /**
     * Retry all failed votes
     */
    retryAll() {
        this.init();
        this.queue.forEach(r => {
            if (r.status === 'failed') {
                r.status = 'pending';
                r.retryCount = 0;
            }
        });
        this.saveToStorage();
        this.processQueue();
    }

    /**
     * Clear the queue (use with caution)
     */
    clear() {
        this.queue = [];
        this.saveToStorage();
        this.notifySubscribers();
    }

    /**
     * Save queue to localStorage for persistence
     */
    saveToStorage() {
        try {
            localStorage.setItem('voteQueue', JSON.stringify(this.queue));
        } catch (e) {
            console.warn('Failed to save vote queue to localStorage:', e);
        }
    }

    /**
     * Load queue from localStorage
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem('voteQueue');
            if (stored) {
                const parsed = JSON.parse(stored);
                // Filter out requests older than 1 hour (they might be stale)
                const oneHourAgo = Date.now() - (60 * 60 * 1000);
                this.queue = parsed.filter(r => r.createdAt > oneHourAgo);
            }
        } catch (e) {
            console.warn('Failed to load vote queue from localStorage:', e);
            this.queue = [];
        }
    }

    /**
     * Get pending votes for a specific competition
     * @param {string} _competitionId - Competition ID (from URL/params)
     * @returns {Array} Pending votes
     */
    getPendingForCompetition(_competitionId) {
        // Note: This is a simplified version - in production, you might want to
        // store competitionId with each vote request
        return this.queue;
    }
}

// Create singleton instance
const voteQueue = new VoteQueueService();

export { voteQueue };
export default VoteQueueService;
