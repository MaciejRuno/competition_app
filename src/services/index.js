/**
 * Service Layer Exports
 * Central export point for all API services
 */

// Competition Service
import CompetitionService from './competitionService';

// Vote Service
import VoteService from './voteService';

// Matchmaking Service
export * as MatchmakingService from './matchmakingService';

// Scoring Service
export * as ScoringService from './scoringService';

// Export services
export { CompetitionService, VoteService };

// Export default object for convenience
export default {
    competitions: CompetitionService,
    votes: VoteService
};