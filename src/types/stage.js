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
