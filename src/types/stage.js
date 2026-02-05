/**
 * Stage Configuration and Score Types
 */

/**
 * @typedef {'normal' | 'ranking' | 'matchmaking'} StageType
 * 
 * Stage type enum:
 * - normal: Standard voting where participants rate each other 0-100
 * - ranking: Placement-based scoring (1st, 2nd, 3rd)
 * - matchmaking: 1v1 tournament bracket
 */

/**
 * @typedef {'placement' | 'points'} RankingMethod
 * 
 * Ranking method enum:
 * - placement: Score based on placement (1st = 100, 2nd = 90, etc.)
 * - points: Score based on configurable points per placement
 */

/**
 * Default stage type
 * @type {StageType}
 */
export const DEFAULT_STAGE_TYPE = 'normal';

/**
 * Default allow participant scoring by stage type
 * @type {Record<StageType, boolean>}
 */
export const DEFAULT_ALLOW_PARTICIPANT_SCORING = {
    normal: true,
    ranking: false,
    matchmaking: false
};

/**
 * Default ranking method
 * @type {RankingMethod}
 */
export const DEFAULT_RANKING_METHOD = 'placement';

/**
 * Default placement points for ranking method (F1-style: 25-18-15-12-10-8-6-4-2-1)
 * @type {number[]}
 */
export const DEFAULT_PLACEMENT_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

/**
 * Default score decrement for placement method
 * @type {number}
 */
export const DEFAULT_PLACEMENT_DECREMENT = 10;

/**
 * @typedef {Object} RankingConfig
 * @property {RankingMethod} method - Ranking calculation method
 * @property {number} [maxScore=100] - Maximum score for placement method
 * @property {number} [decrement=10] - Score decrement per placement
 * @property {number[]} [points=[]] - Points array for points method
 */

/**
 * @typedef {Object} StageConfig
 * @property {string} id
 * @property {string} name
 * @property {string} [description]
 * @property {number} weight - Can be negative (-100 to -1) for penalty stages,
 *                             zero for informational stages,
 *                             or positive (1 to 100) for bonus stages.
 * @property {100} maxScore - Hardcoded max score
 * @property {number} [order]
 * @property {boolean} [isOpen]
 * @property {StageType} [type] - Stage type determines the scoring mechanism
 * @property {boolean} [allowParticipantScoring] - If false, only creator can edit scores
 * @property {RankingConfig} [rankingConfig] - Configuration for ranking stages
 */

/**
 * @typedef {Object} UserScore
 * @property {string} userId
 * @property {string} stageId
 * @property {number} score
 * @property {number} averageScore
 */

/**
 * @typedef {Object} StageSummary
 * @property {string} stageId
 * @property {string} stageName
 * @property {number} totalUsers
 * @property {number} averageScore
 * @property {number} highestScore
 * @property {number} lowestScore
 */

/**
 * @typedef {'penalty' | 'neutral' | 'bonus'} WeightType
 */

/**
 * Get the weight type based on the weight value
 * @param {number} weight - Stage weight
 * @returns {WeightType} Weight type classification
 */
export function getWeightType(weight) {
    if (weight < 0) return 'penalty';
    if (weight === 0) return 'neutral';
    return 'bonus';
}

/**
 * Format weight for display with sign
 * @param {number} weight - Stage weight
 * @returns {string} Formatted weight with sign
 */
export function formatWeight(weight) {
    if (weight > 0) return `+${weight}`;
    return weight.toString();
}

/**
 * Get color for weight type
 * @param {number} weight - Stage weight
 * @returns {'error' | 'default' | 'success'} Color name for MUI
 */
export function getWeightColor(weight) {
    if (weight < 0) return 'error';
    if (weight === 0) return 'default';
    return 'success';
}

/**
 * Get the label for a stage type
 * @param {StageType} type - Stage type
 * @returns {string} Human-readable label
 */
export function getStageTypeLabel(type) {
    switch (type) {
        case 'normal':
            return 'Normal Voting';
        case 'ranking':
            return 'Ranking / Race';
        case 'matchmaking':
            return 'Matchmaking / 1v1';
        default:
            return 'Unknown';
    }
}

/**
 * Get the icon/emoji for a stage type
 * @param {StageType} type - Stage type
 * @returns {string} Emoji icon
 */
export function getStageTypeIcon(type) {
    switch (type) {
        case 'normal':
            return '🗳️';
        case 'ranking':
            return '🏁';
        case 'matchmaking':
            return '⚔️';
        default:
            return '📊';
    }
}

/**
 * Get description for a stage type
 * @param {StageType} type - Stage type
 * @returns {string} Description
 */
export function getStageTypeDescription(type) {
    switch (type) {
        case 'normal':
            return 'Participants vote on each other using scores 0-100';
        case 'ranking':
            return 'Rank participants by placement (1st, 2nd, 3rd, etc.)';
        case 'matchmaking':
            return '1v1 tournament bracket with head-to-head matches';
        default:
            return '';
    }
}

/**
 * Get the label for a ranking method
 * @param {RankingMethod} method - Ranking method
 * @returns {string} Human-readable label
 */
export function getRankingMethodLabel(method) {
    switch (method) {
        case 'placement':
            return 'Placement-Based (Auto)';
        case 'points':
            return 'Points System';
        default:
            return 'Unknown';
    }
}

/**
 * Get description for a ranking method
 * @param {RankingMethod} method - Ranking method
 * @returns {string} Description
 */
export function getRankingMethodDescription(method) {
    switch (method) {
        case 'placement':
            return 'Scores calculated automatically from placement (1st=100, 2nd=90, etc.)';
        case 'points':
            return 'Assign custom points for each placement position';
        default:
            return '';
    }
}

/**
 * Calculate ranking score based on placement and method
 * @param {number} placement - Placement position (1-based)
 * @param {RankingMethod} method - Ranking method
 * @param {Object} config - Ranking configuration
 * @param {number} [config.maxScore=100] - Maximum score for placement method
 * @param {number} [config.decrement=10] - Score decrement per placement
 * @param {number[]} [config.points=[]] - Points array for points method
 * @param {number} [config.participantCount=0] - Number of participants (for dynamic scoring)
 * @returns {number} Calculated score
 */
export function calculateRankingScore(placement, method, config = {}) {
    if (placement < 1) return 0;
    
    if (method === 'points') {
        const points = config.points || DEFAULT_PLACEMENT_POINTS;
        return points[placement - 1] || 0;
    }
    
    // placement method - dynamic scoring based on participant count
    // 1st place = 100, last place = 0, steps = 100 / (participantCount - 1)
    const participantCount = config.participantCount || 1;
    
    if (participantCount <= 1) {
        return 100; // Only one participant gets full score
    }
    
    // Calculate step size: 100 / (n - 1)
    // For 5 participants: step = 100 / 4 = 25
    // 1st: 100, 2nd: 75, 3rd: 50, 4th: 25, 5th: 0
    const stepSize = 100 / (participantCount - 1);
    const score = 100 - (placement - 1) * stepSize;
    
    return Math.max(0, Math.min(100, Math.round(score * 100) / 100));
}

/**
 * Get medal emoji for placement
 * @param {number} placement - Placement position (1-based)
 * @returns {string} Medal emoji or placement number
 */
export function getPlacementMedal(placement) {
    switch (placement) {
        case 1:
            return '🥇';
        case 2:
            return '🥈';
        case 3:
            return '🥉';
        default:
            return `${placement}`;
    }
}

/**
 * Get ordinal suffix for placement
 * @param {number} placement - Placement position (1-based)
 * @returns {string} Ordinal string (1st, 2nd, 3rd, etc.)
 */
export function getOrdinalSuffix(placement) {
    const lastDigit = placement % 10;
    const lastTwoDigits = placement % 100;
    
    if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
        return `${placement}th`;
    }
    
    switch (lastDigit) {
        case 1:
            return `${placement}st`;
        case 2:
            return `${placement}nd`;
        case 3:
            return `${placement}rd`;
        default:
            return `${placement}th`;
    }
}

// ============================================
// MATCHMAKING STAGE TYPES AND HELPERS
// ============================================

/**
 * @typedef {'single_elimination' | 'double_elimination' | 'round_robin'} TournamentFormat
 * 
 * Tournament format enum:
 * - single_elimination: Lose once = eliminated
 * - double_elimination: Lose twice = eliminated
 * - round_robin: Everyone plays everyone
 */

/**
 * Default tournament format
 * @type {TournamentFormat}
 */
export const DEFAULT_TOURNAMENT_FORMAT = 'single_elimination';

/**
 * @typedef {Object} MatchmakingConfig
 * @property {TournamentFormat} format - Tournament format
 * @property {number} [bestOf=1] - Best of N games (1, 3, 5, etc.)
 */

/**
 * @typedef {Object} Match
 * @property {string} id - Match ID
 * @property {string} stageId - Stage ID
 * @property {number} round - Round number
 * @property {number} matchNumber - Match number within round
 * @property {string|null} participantA - Participant A ID (null = bye/TBD)
 * @property {string|null} participantB - Participant B ID (null = bye/TBD)
 * @property {number} scoreA - Score for participant A
 * @property {number} scoreB - Score for participant B
 * @property {string|null} winner - Winner ID ('tie' for draw, null = not decided)
 * @property {'pending' | 'in_progress' | 'completed'} status - Match status
 * @property {string|null} nextMatchId - Next match ID for bracket advancement
 * @property {boolean} [isBye] - Whether this match is a bye
 */

/**
 * Get the label for a tournament format
 * @param {TournamentFormat} format - Tournament format
 * @returns {string} Human-readable label
 */
export function getTournamentFormatLabel(format) {
    switch (format) {
        case 'single_elimination':
            return 'Single Elimination';
        case 'double_elimination':
            return 'Double Elimination';
        case 'round_robin':
            return 'Round Robin';
        default:
            return 'Unknown';
    }
}

/**
 * Get description for a tournament format
 * @param {TournamentFormat} format - Tournament format
 * @returns {string} Description
 */
export function getTournamentFormatDescription(format) {
    switch (format) {
        case 'single_elimination':
            return 'Lose once and you are eliminated. Fast tournament format.';
        case 'double_elimination':
            return 'Lose twice to be eliminated. More forgiving format with a losers bracket.';
        case 'round_robin':
            return 'Everyone plays against everyone. Fair but takes longer.';
        default:
            return '';
    }
}

/**
 * Get icon for tournament format
 * @param {TournamentFormat} format - Tournament format
 * @returns {string} Emoji icon
 */
export function getTournamentFormatIcon(format) {
    switch (format) {
        case 'single_elimination':
            return '⚡';
        case 'double_elimination':
            return '🔄';
        case 'round_robin':
            return '🔁';
        default:
            return '🏆';
    }
}

/**
 * Calculate tournament placement score based on finish position
 * Uses a standard scoring system:
 * - 1st place: 100 points
 * - 2nd place: 60 points
 * - 3rd-4th place: 30 points
 * - 5th-8th place: 10 points
 * - 9th+ place: 0 points
 * @param {number} placement - Final placement (1-based)
 * @returns {number} Score (0-100)
 */
export function calculateMatchmakingScore(placement) {
    if (placement === 1) return 100;
    if (placement === 2) return 60;
    if (placement <= 4) return 30;
    if (placement <= 8) return 10;
    return 0;
}

/**
 * Calculate placement from match results for single elimination
 * @param {Match[]} matches - Array of matches
 * @param {string} participantId - Participant ID
 * @returns {number|null} Placement or null if not determined
 */
export function getPlacementFromMatches(matches, participantId) {
    if (!matches || matches.length === 0) return null;
    
    // Get all completed matches involving this participant
    const participantMatches = matches.filter(m => 
        m.status === 'completed' && 
        (m.participantA === participantId || m.participantB === participantId)
    );
    
    if (participantMatches.length === 0) return null;
    
    // Check if participant won the final
    const finalMatch = matches.find(m => m.nextMatchId === null && m.status === 'completed');
    if (finalMatch && finalMatch.winner === participantId) {
        return 1;
    }
    
    // Find the last match the participant played in
    const lastMatch = participantMatches[participantMatches.length - 1];
    
    if (lastMatch.winner === participantId) {
        // Participant won their last match but didn't win the tournament
        // They were eliminated in a later round
        // Calculate placement based on round depth
        const maxRound = Math.max(...matches.map(m => m.round));
        const roundDiff = maxRound - lastMatch.round;
        
        if (roundDiff === 0) return 2; // Lost in final
        if (roundDiff === 1) return 4; // Lost in semifinal (3rd-4th)
        if (roundDiff === 2) return 8; // Lost in quarterfinal (5th-8th)
        return 16; // Lost earlier (9th+)
    } else {
        // Participant lost their last match
        const maxRound = Math.max(...matches.map(m => m.round));
        const roundDiff = maxRound - lastMatch.round;
        
        if (roundDiff === 0) return 2; // Lost in final
        if (roundDiff === 1) return 4; // Lost in semifinal
        if (roundDiff === 2) return 8; // Lost in quarterfinal
        return 16; // Lost earlier
    }
}

/**
 * Get default matchmaking configuration
 * @returns {MatchmakingConfig} Default configuration
 */
export function getDefaultMatchmakingConfig() {
    return {
        format: DEFAULT_TOURNAMENT_FORMAT,
        bestOf: 1
    };
}

/**
 * Generate a single elimination bracket
 * @param {string[]} participantIds - Array of participant IDs
 * @param {string} stageId - Stage ID
 * @returns {Match[]} Array of matches
 */
export function generateSingleEliminationBracket(participantIds, stageId) {
    const matches = [];
    const numParticipants = participantIds.length;
    
    if (numParticipants < 2) return matches;
    
    // Calculate the next power of 2
    const bracketSize = Math.pow(2, Math.ceil(Math.log2(numParticipants)));
    const numByes = bracketSize - numParticipants;
    
    // Create shuffled copy of participants for random seeding
    const shuffled = [...participantIds].sort(() => Math.random() - 0.5);
    
    // Add byes (null values) for the first round
    const bracket = [...shuffled];
    for (let i = 0; i < numByes; i++) {
        bracket.push(null); // null represents a bye
    }
    
    // Calculate number of rounds
    const numRounds = Math.log2(bracketSize);
    
    // Generate first round matches
    let matchId = 0;
    const firstRoundMatches = [];
    
    for (let i = 0; i < bracket.length; i += 2) {
        const participantA = bracket[i];
        const participantB = bracket[i + 1];
        
        // Skip matches where both participants are null (double-bye)
        if (participantA === null && participantB === null) {
            continue;
        }
        
        // Check if this is a bye match (one participant is null)
        const isBye = participantA === null || participantB === null;
        const winner = isBye ? (participantA || participantB) : null;
        
        const match = {
            id: `match_${stageId}_${matchId++}`,
            stageId,
            round: 1,
            matchNumber: firstRoundMatches.length + 1,
            participantA,
            participantB,
            scoreA: 0,
            scoreB: 0,
            winner: isBye ? winner : null,
            status: isBye ? 'completed' : 'pending',
            nextMatchId: null,
            isBye
        };
        
        firstRoundMatches.push(match);
        matches.push(match);
    }
    
    // Generate subsequent rounds
    let previousRoundMatches = firstRoundMatches;
    
    for (let round = 2; round <= numRounds; round++) {
        const currentRoundMatches = [];
        const matchesInRound = Math.ceil(previousRoundMatches.length / 2);
        
        for (let i = 0; i < matchesInRound; i++) {
            const match = {
                id: `match_${stageId}_${matchId++}`,
                stageId,
                round,
                matchNumber: i + 1,
                participantA: null,
                participantB: null,
                scoreA: 0,
                scoreB: 0,
                winner: null,
                status: 'pending',
                nextMatchId: null,
                isBye: false
            };
            
            // Link previous matches to this match
            const leftSource = previousRoundMatches[i * 2];
            const rightSource = previousRoundMatches[i * 2 + 1];
            
            if (leftSource) {
                leftSource.nextMatchId = match.id;
                // If left source is a bye, auto-fill the slot
                if (leftSource.isBye && leftSource.winner) {
                    match.participantA = leftSource.winner;
                }
            }
            if (rightSource) {
                rightSource.nextMatchId = match.id;
                // If right source is a bye, auto-fill the slot
                if (rightSource.isBye && rightSource.winner) {
                    match.participantB = rightSource.winner;
                }
            }
            
            // Handle orphaned slot: if there's no right source, this match becomes
            // a "pass-through" bye. The winner from the left source auto-advances.
            if (leftSource && !rightSource) {
                match.isBye = true;
                // If left source is already completed (e.g., it's a first-round bye),
                // set winner now. Otherwise, winner will be set when source completes.
                if (leftSource.isBye && leftSource.winner) {
                    match.winner = leftSource.winner;
                    match.status = 'completed';
                }
            }
            
            currentRoundMatches.push(match);
            matches.push(match);
        }
        
        previousRoundMatches = currentRoundMatches;
    }
    
    // Advance bye winners to next rounds
    for (const match of matches) {
        if (match.isBye && match.winner && match.nextMatchId) {
            const nextMatch = matches.find(m => m.id === match.nextMatchId);
            if (nextMatch) {
                const sourceMatchNumber = match.matchNumber;
                const isParticipantA = sourceMatchNumber % 2 === 1;
                
                if (isParticipantA) {
                    nextMatch.participantA = match.winner;
                } else {
                    nextMatch.participantB = match.winner;
                }
            }
        }
    }
    
    return matches;
}

/**
 * Generate a round-robin bracket
 * @param {string[]} participantIds - Array of participant IDs
 * @param {string} stageId - Stage ID
 * @returns {Match[]} Array of matches
 */
export function generateRoundRobinBracket(participantIds, stageId) {
    const matches = [];
    const n = participantIds.length;
    
    if (n < 2) return matches;
    
    // Circle method for round-robin scheduling
    const players = [...participantIds];
    if (n % 2 === 1) {
        players.push(null); // Add a bye if odd number
    }
    
    const numRounds = players.length - 1;
    const halfSize = players.length / 2;
    
    let matchId = 0;
    
    for (let round = 1; round <= numRounds; round++) {
        for (let i = 0; i < halfSize; i++) {
            const participantA = players[i];
            const participantB = players[players.length - 1 - i];
            
            // Skip matches with byes
            if (participantA !== null && participantB !== null) {
                matches.push({
                    id: `match_${stageId}_${matchId++}`,
                    stageId,
                    round,
                    matchNumber: i + 1,
                    participantA,
                    participantB,
                    scoreA: 0,
                    scoreB: 0,
                    winner: null,
                    status: 'pending',
                    nextMatchId: null,
                    isBye: false
                });
            }
        }
        
        // Rotate players (keep first player fixed)
        const last = players.pop();
        players.splice(1, 0, last);
    }
    
    return matches;
}

/**
 * Generate bracket based on format
 * @param {string[]} participantIds - Array of participant IDs
 * @param {string} stageId - Stage ID
 * @param {TournamentFormat} format - Tournament format
 * @returns {Match[]} Array of matches
 */
export function generateBracket(participantIds, stageId, format = DEFAULT_TOURNAMENT_FORMAT) {
    switch (format) {
        case 'single_elimination':
            return generateSingleEliminationBracket(participantIds, stageId);
        case 'round_robin':
            return generateRoundRobinBracket(participantIds, stageId);
        case 'double_elimination':
            // For now, fall back to single elimination
            // Double elimination is complex and can be added later
            return generateSingleEliminationBracket(participantIds, stageId);
        default:
            return generateSingleEliminationBracket(participantIds, stageId);
    }
}

/**
 * Get round name based on round number and total rounds
 * @param {number} round - Current round
 * @param {number} totalRounds - Total number of rounds
 * @returns {string} Round name (e.g., "Final", "Semifinal", "Round 1")
 */
export function getRoundName(round, totalRounds) {
    const fromEnd = totalRounds - round + 1;
    
    switch (fromEnd) {
        case 1:
            return 'Final';
        case 2:
            return 'Semifinal';
        case 3:
            return 'Quarterfinal';
        default:
            return `Round ${round}`;
    }
}
