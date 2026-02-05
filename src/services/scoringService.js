/**
 * Scoring Service
 * Handles all score calculations including stage scores, final scores, and leaderboard
 * Supports negative weights for penalty stages and ranking stages
 */

import * as apiClient from './apiClient';
import { calculateRankingScore, calculateMatchmakingScore } from '@/types/stage';
import { calculatePlacement } from './matchmakingService';

/**
 * Get the weight type classification
 * @param {number} weight - Stage weight
 * @returns {string} 'penalty' | 'neutral' | 'bonus'
 */
export function getWeightType(weight) {
    if (weight < 0) return 'penalty';
    if (weight === 0) return 'neutral';
    return 'bonus';
}

/**
 * Format weight for display with sign
 * @param {number} weight - Stage weight
 * @returns {string} Formatted weight
 */
export function formatWeight(weight) {
    if (weight > 0) return `+${weight}`;
    return weight.toString();
}

/**
 * Get color for weight type
 * @param {number} weight - Stage weight
 * @returns {string} Color for MUI ('error' | 'default' | 'success')
 */
export function getWeightColor(weight) {
    if (weight < 0) return 'error';
    if (weight === 0) return 'default';
    return 'success';
}

/**
 * Calculate the normalized stage weights (handles negative weights)
 * Normalizes weights to sum to 1.0 (100%)
 * @param {Object[]} stages - Array of stage objects with weight property
 * @returns {Map<string, number>} Map of stageId to normalized weight (0-1)
 */
function calculateNormalizedWeights(stages) {
    const totalWeight = stages.reduce((sum, s) => sum + Math.abs(s.weight || 0), 0);
    if (totalWeight === 0) {
        return new Map(stages.map(s => [s.id, 0]));
    }
    return new Map(stages.map(s => {
        const rawWeight = s.weight || 0;
        return [s.id, rawWeight / totalWeight];
    }));
}

/**
 * Get voter weight (1.0 for participants, 0.5 for guests)
 * @param {Object[]} participants - Array of participant objects
 * @param {string} voterId - ID of the voter
 * @returns {number} Weight multiplier
 */
function getVoterWeight(participants, voterId) {
    const voter = participants.find(p => p.id === voterId);
    return voter?.isGuest ? 0.5 : 1.0;
}

/**
 * Calculate stage score for a target participant
 * Formula: weighted_sum_of_votes / total_vote_weight
 * For ranking stages, converts placement to score using rankingConfig
 * @param {Object[]} votes - Array of all votes
 * @param {Object[]} participants - Array of all participants
 * @param {string} stageId - Stage ID
 * @param {string} targetId - Target participant ID
 * @param {Object} stage - Stage object (for ranking config)
 * @returns {Object} { score: number|null, voteCount: number, placement: number|null }
 */
export function calculateStageScore(votes, participants, stageId, targetId, stage = null) {
    // Filter votes for this stage and target
    const stageVotes = votes.filter(
        v => v.stageId === stageId && v.targetId === targetId
    );
    
    if (stageVotes.length === 0) {
        return { score: null, voteCount: 0, placement: null };
    }
    
    // Handle ranking stages
    if (stage && stage.type === 'ranking') {
        // For ranking stages, votes store placement positions (1, 2, 3, ...)
        // We average the placements, then convert to a score
        let weightedPlacementSum = 0;
        let totalWeight = 0;
        
        for (const vote of stageVotes) {
            const weight = getVoterWeight(participants, vote.voterId);
            weightedPlacementSum += vote.score * weight;
            totalWeight += weight;
        }
        
        if (totalWeight === 0) {
            return { score: null, voteCount: 0, placement: null };
        }
        
        // Average placement (lower is better)
        const avgPlacement = weightedPlacementSum / totalWeight;
        
        // Convert placement to score using ranking config
        // Count eligible participants (non-guest participants who can be ranked)
        const eligibleParticipants = participants.filter(p => 
            !p.isGuest && p.isParticipant !== false
        );
        const participantCount = eligibleParticipants.length;
        
        const rankingConfig = stage.rankingConfig || {};
        const score = calculateRankingScore(
            Math.round(avgPlacement),
            rankingConfig.method || 'placement',
            {
                ...rankingConfig,
                participantCount
            }
        );
        
        return {
            score: Math.round(score * 100) / 100,
            voteCount: stageVotes.length,
            placement: Math.round(avgPlacement * 100) / 100
        };
    }
    
    // Handle matchmaking stages
    if (stage && stage.type === 'matchmaking') {
        // For matchmaking stages, scores are calculated from tournament placement
        // using the same dynamic scoring as ranking stages:
        // 1st place = 100, last place = 0, steps = 100 / (participantCount - 1)
        // The actual placement calculation is done in calculateFinalScore using
        // the competition.matches array
        return { score: null, voteCount: 0, placement: null };
    }
    
    // Normal stages - calculate weighted average of scores (0-100)
    let weightedSum = 0;
    let totalWeight = 0;
    
    for (const vote of stageVotes) {
        const weight = getVoterWeight(participants, vote.voterId);
        weightedSum += vote.score * weight;
        totalWeight += weight;
    }
    
    if (totalWeight === 0) {
        return { score: null, voteCount: 0, placement: null };
    }
    
    const score = weightedSum / totalWeight;
    
    return {
        score: Math.round(score * 100) / 100, // Round to 2 decimal places
        voteCount: stageVotes.length,
        placement: null
    };
}

/**
 * Calculate final score for a participant across all stages
 * Formula: Σ(stage_score × stage_weight)
 * Handles negative weights for penalty stages and ranking stages
 * @param {Object} competition - Competition object
 * @param {string} participantId - Participant ID
 * @returns {Object} { finalScore: number|null, stageScores: Map, totalVotes: number }
 */
export function calculateFinalScore(competition, participantId) {
    const { stages, votes, participants } = competition;
    
    if (!stages || stages.length === 0) {
        return { finalScore: null, stageScores: new Map(), totalVotes: 0 };
    }
    
    const weights = calculateNormalizedWeights(stages);
    const stageScores = new Map();
    let finalScore = 0;
    let hasAnyScore = false;
    let totalVotes = 0;
    
    for (const stage of stages) {
        let score, voteCount, placement;
        
        // Handle matchmaking stages differently
        if (stage.type === 'matchmaking') {
            const matchmakingResult = calculateMatchmakingStageScore(
                competition.matches || [],
                participantId,
                stage,
                participants || []
            );
            score = matchmakingResult.score;
            placement = matchmakingResult.placement;
            voteCount = 0; // No votes for matchmaking stages
        } else {
            const result = calculateStageScore(
                votes || [],
                participants || [],
                stage.id,
                participantId,
                stage
            );
            score = result.score;
            voteCount = result.voteCount;
            placement = result.placement;
        }
        
        const weight = weights.get(stage.id) || 0;
        const weightedScore = score !== null ? score * weight : 0;
        
        stageScores.set(stage.id, {
            stageId: stage.id,
            stageName: stage.name,
            score,
            voteCount,
            weight,
            weightedScore: Math.round(weightedScore * 100) / 100,
            weightType: getWeightType(weight),
            stageType: stage.type || 'normal',
            placement,
        });
        
        if (score !== null) {
            finalScore += weightedScore;
            hasAnyScore = true;
        }
        
        totalVotes += voteCount;
    }
    
    return {
        finalScore: hasAnyScore ? Math.round(finalScore * 100) / 100 : null,
        stageScores,
        totalVotes
    };
}

/**
 * Get the total number of votes received by a participant
 * @param {Object[]} votes - Array of all votes
 * @param {string} participantId - Participant ID
 * @returns {number} Total vote count
 */
export function getParticipantVoteCount(votes, participantId) {
    return votes.filter(v => v.targetId === participantId).length;
}

/**
 * Get leaderboard sorted by final score
 * Tie-breaking: 1) vote count (more wins), 2) alphabetical by nickname
 * @param {Object} competition - Competition object
 * @returns {Object[]} Array of ranked participant results
 */
export function getLeaderboard(competition) {
    const { participants } = competition;
    
    if (!participants || participants.length === 0) {
        return [];
    }
    
    // Calculate scores for all participants
    const results = participants.map(participant => {
        const { finalScore, stageScores, totalVotes } = calculateFinalScore(
            competition,
            participant.id
        );
        
        return {
            participantId: participant.id,
            nickname: participant.nickname,
            isGuest: participant.isGuest,
            finalScore,
            totalVotes,
            stageScores: Array.from(stageScores.values()),
            joinedAt: participant.joinedAt,
            hasVotes: totalVotes > 0,
        };
    });
    
    // Sort by final score (desc), then vote count (desc), then nickname (asc)
    results.sort((a, b) => {
        // Handle null scores (place at bottom)
        if (a.finalScore === null && b.finalScore === null) return 0;
        if (a.finalScore === null) return 1;
        if (b.finalScore === null) return -1;
        
        // Sort by score descending
        if (b.finalScore !== a.finalScore) {
            return b.finalScore - a.finalScore;
        }
        
        // Tie-breaker 1: vote count (more votes wins)
        if (b.totalVotes !== a.totalVotes) {
            return b.totalVotes - a.totalVotes;
        }
        
        // Tie-breaker 2: alphabetical by nickname
        const nameA = a.nickname || '';
        const nameB = b.nickname || '';
        return nameA.localeCompare(nameB);
    });
    
    // Add rank
    return results.map((result, index) => ({
        ...result,
        rank: index + 1
    }));
}

/**
 * Get leaderboard for a specific competition by ID from API
 * @param {string} competitionId - Competition ID
 * @returns {Promise<Object|null>} Leaderboard data or null if not found
 */
export async function getLeaderboardFromApi(competitionId) {
    try {
        const data = await apiClient.get(`/scores/competition/${competitionId}`);
        return data;
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        return null;
    }
}

/**
 * Get stage breakdown for a participant
 * @param {Object} competition - Competition object
 * @param {string} participantId - Participant ID
 * @returns {Object} Stage breakdown with scores
 */
export function getParticipantStageBreakdown(competition, participantId) {
    const { finalScore, stageScores, totalVotes } = calculateFinalScore(
        competition,
        participantId
    );
    
    return {
        participantId,
        finalScore,
        totalVotes,
        stages: Array.from(stageScores.values())
    };
}

/**
 * Check if a participant has received any votes
 * @param {Object[]} votes - Array of all votes
 * @param {string} participantId - Participant ID
 * @returns {boolean}
 */
export function hasReceivedVotes(votes, participantId) {
    return votes.some(v => v.targetId === participantId);
}

/**
 * Get voting progress for a participant (how many stages they've voted in)
 * Only counts stages that the user can actually vote on (not creator-only stages)
 * @param {Object[]} votes - Array of all votes
 * @param {string} voterId - Voter ID
 * @param {Object[]} stages - Array of stages
 * @param {Object[]} participants - Array of participants (to exclude self)
 * @param {boolean} isCreator - Whether the voter is the creator
 * @returns {Object} Progress statistics
 */
export function getVotingProgress(votes, voterId, stages, participants, isCreator = false) {
    // Filter to only votable stages (creator can vote on all, others only on allowParticipantScoring !== false)
    const votableStages = stages.filter(s => isCreator || s.allowParticipantScoring !== false);
    
    const votableParticipants = participants.filter(
        p => p.id !== voterId && !p.isGuest && p.isParticipant !== false
    );
    
    const totalPossibleVotes = votableStages.length * votableParticipants.length;
    
    // Only count votes for votable stages
    const votesCast = votes.filter(v => {
        // Check if this vote is for a votable stage
        return votableStages.some(s => s.id === v.stageId);
    }).length;
    
    return {
        votesCast,
        totalPossibleVotes,
        percentage: totalPossibleVotes > 0 
            ? Math.round((votesCast / totalPossibleVotes) * 100) 
            : 0,
        isComplete: votesCast >= totalPossibleVotes
    };
}

/**
 * Calculate matchmaking score for a participant
 * Uses dynamic placement scoring: 1st=100, last=0, evenly distributed
 * @param {Object[]} matches - Array of match objects
 * @param {string} participantId - Participant ID
 * @param {Object} stage - Stage object with matchmaking config
 * @param {Object[]} participants - Array of all participants
 * @returns {Object} { score: number|null, placement: number|null }
 */
export function calculateMatchmakingStageScore(matches, participantId, stage, participants = []) {
    if (!matches || matches.length === 0) {
        return { score: null, placement: null };
    }
    
    // Filter matches for this stage
    const stageMatches = matches.filter(m => m.stageId === stage.id);
    if (stageMatches.length === 0) {
        return { score: null, placement: null };
    }
    
    // Calculate placement from matches
    const format = stage.matchmakingConfig?.format || 'single_elimination';
    const placement = calculatePlacement(stageMatches, participantId, format);
    
    if (placement === null) {
        return { score: null, placement: null };
    }
    
    // Count eligible participants (non-guest participants)
    const eligibleParticipants = participants.filter(p => 
        !p.isGuest && p.isParticipant !== false
    );
    const participantCount = eligibleParticipants.length;
    
    // Use dynamic placement scoring: 1st=100, last=0, evenly distributed steps
    // Same logic as ranking stages with placement method
    const score = calculateRankingScore(
        placement,
        'placement', // Use placement method for dynamic scoring
        { participantCount }
    );
    
    return { score, placement };
}

export default {
    getWeightType,
    formatWeight,
    getWeightColor,
    calculateStageScore,
    calculateFinalScore,
    getLeaderboard,
    getLeaderboardFromApi,
    getParticipantStageBreakdown,
    getParticipantVoteCount,
    hasReceivedVotes,
    getVotingProgress,
    calculateMatchmakingStageScore
};
