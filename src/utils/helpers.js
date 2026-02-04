/**
 * Utility Functions for the Scoring App
 */

/**
 * Debounce function to limit how often a function can fire
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function to limit execution rate
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export function throttle(func, limit) {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Format score with decimal precision
 * @param {number} score - Score to format
 * @param {number} precision - Number of decimal places (default: 2)
 * @returns {string} Formatted score string
 */
export function formatScore(score, precision = 2) {
  return score.toFixed(precision);
}

/**
 * Format date relative to now
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date string
 */
export function formatRelativeDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

/**
 * Format date to readable string
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date string
 */
export function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Compress large numbers (K, M, B)
 * @param {number} number - Number to compress
 * @returns {string} Formatted number string
 */
export function formatLargeNumber(number) {
  if (number >= 1000000) {
    return `${(number / 1000000).toFixed(1)}M`;
  }
  if (number >= 1000) {
    return `${(number / 1000).toFixed(1)}K`;
  }
  return number.toString();
}

/**
 * Generate unique ID
 * @returns {string} Unique ID string
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Calculate weighted score
 * @param {number[]} stageScores - Array of stage scores
 * @param {number[]} stageWeights - Array of stage weights
 * @returns {number} Calculated weighted score
 */
export function calculateWeightedScore(stageScores, stageWeights) {
  if (stageScores.length !== stageWeights.length) return 0;

  const totalWeight = stageWeights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight === 0) return 0;

  const weightedSum = stageScores.reduce((sum, score, index) => {
    return sum + (score * stageWeights[index]);
  }, 0);

  return weightedSum / totalWeight;
}

/**
 * Group array by key
 * @param {Array} array - Array to group
 * @param {string} key - Key to group by
 * @returns {Object} Object with grouped values
 */
export function groupBy(array, key) {
  return array.reduce((result, item) => {
    const groupKey = item[key];
    if (!result[groupKey]) {
      result[groupKey] = [];
    }
    result[groupKey].push(item);
    return result;
  }, {});
}

/**
 * Shuffle array randomly
 * @param {Array} array - Array to shuffle
 * @returns {Array} Shuffled array
 */
export function shuffleArray(array) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

/**
 * Check if value is empty
 * @param {*} value - Value to check
 * @returns {boolean} True if empty
 */
export function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

/**
 * Safe JSON parse with error handling
 * @param {string} jsonString - JSON string to parse
 * @returns {Object|null} Parsed object or null if error
 */
export function safeJsonParse(jsonString) {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('JSON parse error:', error);
    return null;
  }
}

/**
 * Calculate rank from position
 * @param {number} position - Current position
 * @returns {number} Rank
 */
export function calculateRank(position = 0) {
  return position === 0 ? 0 : position + 1;
}

/**
 * Check if user is eligible to vote (rate limiting)
 * @param {string} userId - User ID
 * @param {Object} userVotes - Object tracking user votes
 * @param {number} maxVotesPerStage - Maximum votes allowed
 * @returns {boolean} True if eligible to vote
 */
export function canVote(userId, userVotes, maxVotesPerStage = 1) {
  const votes = userVotes[userId] || [];
  return votes.length < maxVotesPerStage;
}