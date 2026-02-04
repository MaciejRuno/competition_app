/**
 * Storage Service
 * Handles localStorage operations for competitions with error handling
 */

const STORAGE_KEY = 'scoring_app_competitions';

/**
 * Generate a unique ID for competitions
 * @returns {string} URL-safe unique ID
 */
export function generateId() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${timestamp}${random}`;
}

/**
 * Get all competitions from storage
 * @returns {Object} Object with competition IDs as keys
 */
function getAllCompetitions() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to read competitions from storage:', error);
    return {};
  }
}

/**
 * Save all competitions to storage
 * @param {Object} competitions - Object with competition IDs as keys
 */
function saveAllCompetitions(competitions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(competitions));
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      throw new Error('Storage quota exceeded. Unable to save competition.');
    }
    throw error;
  }
}

/**
 * Retrieve a competition by ID
 * @param {string} id - Competition ID
 * @returns {Object|null} Competition object or null if not found
 */
export function getCompetition(id) {
  if (!id) return null;
  
  try {
    const competitions = getAllCompetitions();
    const competition = competitions[id];
    
    if (!competition) return null;
    
    // Parse dates back from strings
    return {
      ...competition,
      createdAt: competition.createdAt ? new Date(competition.createdAt) : null,
      updatedAt: competition.updatedAt ? new Date(competition.updatedAt) : null,
      participants: competition.participants?.map(p => ({
        ...p,
        joinedAt: p.joinedAt ? new Date(p.joinedAt) : null
      })) || [],
      votes: competition.votes?.map(v => ({
        ...v,
        createdAt: v.createdAt ? new Date(v.createdAt) : null
      })) || []
    };
  } catch (error) {
    console.error(`Failed to get competition ${id}:`, error);
    return null;
  }
}

/**
 * Save or update a competition
 * @param {Object} competition - Competition object to save
 * @returns {Object} Saved competition
 */
export function saveCompetition(competition) {
  if (!competition || !competition.id) {
    throw new Error('Competition must have an ID');
  }
  
  try {
    const competitions = getAllCompetitions();
    const now = new Date();
    
    const competitionToSave = {
      ...competition,
      updatedAt: now.toISOString(),
      createdAt: competition.createdAt ? new Date(competition.createdAt).toISOString() : now.toISOString(),
      participants: competition.participants?.map(p => ({
        ...p,
        joinedAt: p.joinedAt ? new Date(p.joinedAt).toISOString() : now.toISOString()
      })) || [],
      votes: competition.votes?.map(v => ({
        ...v,
        createdAt: v.createdAt ? new Date(v.createdAt).toISOString() : now.toISOString()
      })) || []
    };
    
    competitions[competition.id] = competitionToSave;
    saveAllCompetitions(competitions);
    
    return competition;
  } catch (error) {
    console.error('Failed to save competition:', error);
    throw error;
  }
}

/**
 * Delete a competition by ID
 * @param {string} id - Competition ID
 * @returns {boolean} True if deleted, false if not found
 */
export function deleteCompetition(id) {
  if (!id) return false;
  
  try {
    const competitions = getAllCompetitions();
    
    if (!competitions[id]) return false;
    
    delete competitions[id];
    saveAllCompetitions(competitions);
    
    return true;
  } catch (error) {
    console.error(`Failed to delete competition ${id}:`, error);
    return false;
  }
}

/**
 * Get all competition IDs
 * @returns {string[]} Array of competition IDs
 */
export function getAllCompetitionIds() {
  try {
    const competitions = getAllCompetitions();
    return Object.keys(competitions);
  } catch (error) {
    console.error('Failed to get competition IDs:', error);
    return [];
  }
}

/**
 * Clear all competitions (use with caution)
 */
export function clearAllCompetitions() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear competitions:', error);
    throw error;
  }
}

/**
 * Get storage usage info
 * @returns {Object} Storage usage statistics
 */
export function getStorageInfo() {
  try {
    const data = localStorage.getItem(STORAGE_KEY) || '{}';
    const bytes = new Blob([data]).size;
    const competitions = getAllCompetitions();
    
    return {
      competitionCount: Object.keys(competitions).length,
      bytesUsed: bytes,
      // localStorage is typically limited to 5-10MB
      bytesRemaining: Math.max(0, 5 * 1024 * 1024 - bytes)
    };
  } catch (error) {
    console.error('Failed to get storage info:', error);
    return { competitionCount: 0, bytesUsed: 0, bytesRemaining: 0 };
  }
}

export default {
  generateId,
  getCompetition,
  saveCompetition,
  deleteCompetition,
  getAllCompetitionIds,
  clearAllCompetitions,
  getStorageInfo
};
