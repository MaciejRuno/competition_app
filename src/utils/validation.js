/**
 * Validation Functions
 */

/**
 * Validate email address format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate nickname (2-20 characters, alphanumeric and underscores)
 * @param {string} nickname - Nickname to validate
 * @returns {boolean} True if valid nickname
 */
export function isValidNickname(nickname) {
  const nicknameRegex = /^[a-zA-Z0-9_]{2,20}$/;
  return nicknameRegex.test(nickname);
}

/**
 * Validate score range
 * @param {number} score - Score to validate
 * @param {number} min - Minimum allowed score
 * @param {number} max - Maximum allowed score
 * @returns {boolean} True if valid score
 */
export function isValidScore(score, min = 0, max = 100) {
  return typeof score === 'number' && score >= min && score <= max;
}

/**
 * Validate string length
 * @param {string} value - String value
 * @param {number} minLength - Minimum length
 * @param {number} maxLength - Maximum length
 * @returns {boolean} True if valid length
 */
export function isValidLength(value, minLength, maxLength) {
  return typeof value === 'string' && value.length >= minLength && value.length <= maxLength;
}

/**
 * Validate required field
 * @param {*} value - Value to validate
 * @returns {boolean} True if field is present and not empty
 */
export function isRequired(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim() !== '';
  return true;
}

/**
 * Validate password strength (min 8 characters, at least one letter and one number)
 * @param {string} password - Password to validate
 * @returns {boolean} True if strong password
 */
export function isStrongPassword(password) {
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return passwordRegex.test(password);
}

/**
 * Validate URL
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
export function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Validate competition name (3-100 characters)
 * @param {string} name - Name to validate
 * @returns {boolean} True if valid name
 */
export function isValidCompetitionName(name) {
  return isValidLength(name, 3, 100);
}

/**
 * Validate stage name (2-50 characters)
 * @param {string} name - Name to validate
 * @returns {boolean} True if valid name
 */
export function isValidStageName(name) {
  return isValidLength(name, 2, 50);
}

/**
 * Validate description length (1-500 characters)
 * @param {string} description - Description to validate
 * @returns {boolean} True if valid description
 */
export function isValidDescription(description) {
  return isValidLength(description, 1, 500);
}

/**
 * Validate competition type
 * @param {string} type - Competition type
 * @returns {boolean} True if valid type
 */
export function isValidCompetitionType(type) {
  return ['public', 'private', 'tournament'].includes(type);
}

/**
 * Validate stage configuration
 * @param {Object} config - Stage configuration
 * @returns {Object} Validation result with isValid and errors
 */
export function validateStageConfig(config) {
  const errors = [];

  if (!isRequired(config.name)) {
    errors.push('Stage name is required');
  } else if (!isValidStageName(config.name)) {
    errors.push('Stage name must be between 2-50 characters');
  }

  if (config.weight === undefined || config.weight === null) {
    errors.push('Stage weight is required');
  } else if (config.weight < 0 || config.weight > 100) {
    errors.push('Stage weight must be between 0-100');
  }

  if (config.maxScore === undefined || config.maxScore === null) {
    errors.push('Stage max score is required');
  } else if (config.maxScore <= 0) {
    errors.push('Stage max score must be positive');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate vote data
 * @param {Object} vote - Vote data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export function validateVoteData(vote) {
  const errors = [];

  if (!isRequired(vote.voterId)) {
    errors.push('Voter ID is required');
  } else if (typeof vote.voterId !== 'string') {
    errors.push('Voter ID must be a string');
  }

  if (!isRequired(vote.stageId)) {
    errors.push('Stage ID is required');
  } else if (typeof vote.stageId !== 'string') {
    errors.push('Stage ID must be a string');
  }

  if (typeof vote.score !== 'number') {
    errors.push('Score must be a number');
  } else if (!isValidScore(vote.score, 0, 100)) {
    errors.push('Score must be between 0-100');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Run all validation checks on an object
 * @param {Object} data - Data to validate
 * @param {Array<Object>} validators - Array of validation functions
 * @returns {Object} Validation result with isValid and errors
 */
export function validateAll(data, validators) {
  const errors = [];

  validators.forEach(validator => {
    const result = validator(data);
    if (!result.isValid) {
      errors.push(...result.errors);
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize input to prevent XSS
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
export function sanitizeInput(input) {
  const temp = document.createElement('div');
  temp.textContent = input;
  return temp.innerHTML;
}