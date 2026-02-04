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
