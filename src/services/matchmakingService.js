/**
 * Matchmaking Service
 * Handles tournament bracket operations and match result recording
 */

import * as apiClient from './apiClient';

/**
 * Generate a bracket for a matchmaking stage
 * @param {string} competitionId - Competition ID
 * @param {string} stageId - Stage ID
 * @param {string} format - Tournament format ('single_elimination', 'double_elimination', 'round_robin')
 * @returns {Promise<Array>} Array of generated matches
 */
export async function generateBracket(competitionId, stageId, format = 'single_elimination') {
    try {
        const data = await apiClient.post(
            `/competitions/${competitionId}/stages/${stageId}/bracket/generate`,
            { format }
        );
        return data.matches || [];
    } catch (error) {
        console.error('Error generating bracket:', error);
        throw error;
    }
}

/**
 * Get bracket data for a stage
 * @param {string} competitionId - Competition ID
 * @param {string} stageId - Stage ID
 * @returns {Promise<Object>} Bracket data with matches
 */
export async function getBracket(competitionId, stageId) {
    try {
        const data = await apiClient.get(
            `/competitions/${competitionId}/stages/${stageId}/bracket`
        );
        return data;
    } catch (error) {
        console.error('Error fetching bracket:', error);
        return { matches: [] };
    }
}

/**
 * Record a match result
 * @param {string} competitionId - Competition ID
 * @param {string} matchId - Match ID
 * @param {Object} result - Match result
 * @param {number} result.scoreA - Score for participant A
 * @param {number} result.scoreB - Score for participant B
 * @param {string} result.winner - Winner ID ('tie' for draw)
 * @returns {Promise<Object>} Updated match
 */
export async function recordMatchResult(competitionId, matchId, result) {
    try {
        const data = await apiClient.post(
            `/competitions/${competitionId}/matches/${matchId}/result`,
            result
        );
        return data;
    } catch (error) {
        console.error('Error recording match result:', error);
        throw error;
    }
}

/**
 * Update multiple match results at once
 * @param {string} competitionId - Competition ID
 * @param {string} stageId - Stage ID
 * @param {Array} results - Array of match results
 * @returns {Promise<Array>} Updated matches
 */
export async function updateMatchResults(competitionId, stageId, results) {
    try {
        const data = await apiClient.post(
            `/competitions/${competitionId}/stages/${stageId}/matches`,
            { results }
        );
        return data.matches || [];
    } catch (error) {
        console.error('Error updating match results:', error);
        throw error;
    }
}

/**
 * Calculate tournament placement from matches
 * @param {Array} matches - Array of matches
 * @param {string} participantId - Participant ID
 * @param {string} format - Tournament format
 * @returns {number|null} Placement or null if not determined
 */
export function calculatePlacement(matches, participantId, format = 'single_elimination') {
    if (!matches || matches.length === 0) return null;
    
    if (format === 'round_robin') {
        return calculateRoundRobinPlacement(matches, participantId);
    }
    
    return calculateSingleEliminationPlacement(matches, participantId);
}

/**
 * Calculate placement for single elimination tournament
 * @param {Array} matches - Array of matches
 * @param {string} participantId - Participant ID
 * @returns {number|null} Placement or null if not determined
 */
function calculateSingleEliminationPlacement(matches, participantId) {
    // Get all completed matches involving this participant
    const participantMatches = matches.filter(m => 
        m.status === 'completed' && 
        (m.participantA === participantId || m.participantB === participantId)
    );
    
    if (participantMatches.length === 0) return null;
    
    // Find the final match
    const finalMatch = matches.find(m => m.nextMatchId === null && m.status === 'completed');
    
    // Check if participant won the tournament
    if (finalMatch && finalMatch.winner === participantId) {
        return 1;
    }
    
    // Find the last match the participant played in
    const lastMatch = participantMatches[participantMatches.length - 1];
    
    if (lastMatch.winner === participantId) {
        // Won last match but not tournament - was eliminated in a later round
        // This shouldn't normally happen but handle it
        const maxRound = Math.max(...matches.map(m => m.round));
        const roundDiff = maxRound - lastMatch.round;
        
        if (roundDiff === 0) return 2; // Lost in final
        if (roundDiff === 1) return 4; // Lost in semifinal
        if (roundDiff === 2) return 8; // Lost in quarterfinal
        return 16;
    } else {
        // Lost their last match
        const maxRound = Math.max(...matches.filter(m => !m.isBye).map(m => m.round));
        const roundDiff = maxRound - lastMatch.round;
        
        if (roundDiff === 0) return 2; // Lost in final (2nd place)
        if (roundDiff === 1) return 4; // Lost in semifinal (3rd-4th place)
        if (roundDiff === 2) return 8; // Lost in quarterfinal (5th-8th place)
        return 16; // Lost earlier (9th+ place)
    }
}

/**
 * Calculate placement for round robin tournament
 * @param {Array} matches - Array of matches
 * @param {string} participantId - Participant ID
 * @returns {number|null} Placement or null if not determined
 */
function calculateRoundRobinPlacement(matches, participantId) {
    // Calculate standings
    const stats = {};
    
    matches.filter(m => m.status === 'completed' && !m.isBye).forEach(match => {
        // Initialize stats for participants if not exists
        if (!stats[match.participantA]) {
            stats[match.participantA] = { id: match.participantA, wins: 0, played: 0 };
        }
        if (!stats[match.participantB]) {
            stats[match.participantB] = { id: match.participantB, wins: 0, played: 0 };
        }
        
        stats[match.participantA].played++;
        stats[match.participantB].played++;
        
        if (match.winner === match.participantA) {
            stats[match.participantA].wins++;
        } else if (match.winner === match.participantB) {
            stats[match.participantB].wins++;
        }
        // Ties count as half wins for both (optional - could be 0)
    });
    
    // Sort by wins (descending)
    const sorted = Object.values(stats).sort((a, b) => b.wins - a.wins);
    
    // Find participant's rank
    const rank = sorted.findIndex(s => s.id === participantId);
    if (rank === -1) return null;
    
    return rank + 1;
}

/**
 * Get tournament progress
 * @param {Array} matches - Array of matches
 * @returns {Object} Progress statistics
 */
export function getTournamentProgress(matches) {
    if (!matches || matches.length === 0) {
        return { total: 0, completed: 0, percentage: 0 };
    }
    
    const total = matches.filter(m => !m.isBye).length;
    const completed = matches.filter(m => m.status === 'completed' && !m.isBye).length;
    
    return {
        total,
        completed,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0
    };
}

/**
 * Check if tournament is complete
 * @param {Array} matches - Array of matches
 * @param {string} format - Tournament format
 * @returns {boolean} Whether tournament is complete
 */
export function isTournamentComplete(matches, format = 'single_elimination') {
    if (!matches || matches.length === 0) return false;
    
    // For single elimination, check if final is complete
    if (format === 'single_elimination') {
        const finalMatch = matches.find(m => m.nextMatchId === null);
        return finalMatch?.status === 'completed';
    }
    
    // For round robin, check if all matches are complete
    if (format === 'round_robin') {
        return matches.every(m => m.status === 'completed' || m.isBye);
    }
    
    return false;
}

/**
 * Advance winner to next match
 * Updates the next match with the winner from current match
 * If the next match is a bye, auto-completes it and advances further
 * @param {Array} matches - Array of all matches
 * @param {Object} currentMatch - Current match that was just completed
 * @returns {Array} Updated matches array
 */
export function advanceWinner(matches, currentMatch) {
    if (!currentMatch.nextMatchId || !currentMatch.winner) {
        return matches;
    }
    
    const nextMatchId = currentMatch.nextMatchId;
    const sourceMatchNumber = currentMatch.matchNumber;
    const isParticipantA = sourceMatchNumber % 2 === 1;
    
    // First pass: update the next match with the winner
    let updatedMatches = matches.map(match => {
        if (match.id !== nextMatchId) {
            return match;
        }
        
        const updatedMatch = {
            ...match,
            participantA: isParticipantA ? currentMatch.winner : match.participantA,
            participantB: !isParticipantA ? currentMatch.winner : match.participantB
        };
        
        // If this is a bye match, auto-complete it
        if (match.isBye && updatedMatch.participantA) {
            updatedMatch.winner = updatedMatch.participantA;
            updatedMatch.status = 'completed';
        }
        
        return updatedMatch;
    });
    
    // Second pass: if the next match was a bye and is now completed,
    // recursively advance its winner
    const nextMatch = updatedMatches.find(m => m.id === nextMatchId);
    if (nextMatch && nextMatch.isBye && nextMatch.winner && nextMatch.nextMatchId) {
        updatedMatches = advanceWinner(updatedMatches, nextMatch);
    }
    
    return updatedMatches;
}

export default {
    generateBracket,
    getBracket,
    recordMatchResult,
    updateMatchResults,
    calculatePlacement,
    getTournamentProgress,
    isTournamentComplete,
    advanceWinner
};
