/**
 * Scoring Service
 * Handles all score calculations including stage scores, final scores, and leaderboard
 */

import { getCompetition } from './storageService';

/**
 * Calculate the normalized stage weights (sum to 1.0)
 * @param {Object[]} stages - Array of stage objects with weight property
 * @returns {Map<string, number>} Map of stageId to normalized weight
 */
function calculateNormalizedWeights(stages) {
  const totalWeight = stages.reduce((sum, stage) => sum + (stage.weight || 0), 0);
  
  if (totalWeight === 0) {
    // If no weights, distribute equally
    const equalWeight = 1 / stages.length;
    return new Map(stages.map(s => [s.id, equalWeight]));
  }
  
  return new Map(stages.map(s => [s.id, (s.weight || 0) / totalWeight]));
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
 * @param {Object[]} votes - Array of all votes
 * @param {Object[]} participants - Array of all participants
 * @param {string} stageId - Stage ID
 * @param {string} targetId - Target participant ID
 * @returns {Object} { score: number|null, voteCount: number }
 */
export function calculateStageScore(votes, participants, stageId, targetId) {
  // Filter votes for this stage and target
  const stageVotes = votes.filter(
    v => v.stageId === stageId && v.targetId === targetId
  );
  
  if (stageVotes.length === 0) {
    return { score: null, voteCount: 0 };
  }
  
  let weightedSum = 0;
  let totalWeight = 0;
  
  for (const vote of stageVotes) {
    const weight = getVoterWeight(participants, vote.voterId);
    weightedSum += vote.score * weight;
    totalWeight += weight;
  }
  
  if (totalWeight === 0) {
    return { score: null, voteCount: 0 };
  }
  
  const score = weightedSum / totalWeight;
  
  return {
    score: Math.round(score * 100) / 100, // Round to 2 decimal places
    voteCount: stageVotes.length
  };
}

/**
 * Calculate final score for a participant across all stages
 * Formula: Σ(stage_score × stage_weight)
 * @param {Object} competition - Competition object
 * @param {string} participantId - Participant ID
 * @returns {Object} { finalScore: number|null, stageScores: Map, totalVotes: number }
 */
export function calculateFinalScore(competition, participantId) {
  const { stages, votes, participants } = competition;
  
  if (!stages || stages.length === 0) {
    return { finalScore: null, stageScores: new Map(), totalVotes: 0 };
  }
  
  const normalizedWeights = calculateNormalizedWeights(stages);
  const stageScores = new Map();
  let finalScore = 0;
  let hasAnyScore = false;
  let totalVotes = 0;
  
  for (const stage of stages) {
    const { score, voteCount } = calculateStageScore(
      votes || [],
      participants || [],
      stage.id,
      participantId
    );
    
    stageScores.set(stage.id, {
      stageId: stage.id,
      stageName: stage.name,
      score,
      voteCount,
      weight: normalizedWeights.get(stage.id) || 0
    });
    
    if (score !== null) {
      finalScore += score * (normalizedWeights.get(stage.id) || 0);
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
  const { participants, stages } = competition;
  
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
      joinedAt: participant.joinedAt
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
 * Get leaderboard for a specific competition by ID
 * @param {string} competitionId - Competition ID
 * @returns {Object[]|null} Leaderboard array or null if competition not found
 */
export function getLeaderboardById(competitionId) {
  const competition = getCompetition(competitionId);
  
  if (!competition) {
    return null;
  }
  
  return getLeaderboard(competition);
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
 * @param {Object[]} votes - Array of all votes
 * @param {string} voterId - Voter ID
 * @param {Object[]} stages - Array of stages
 * @param {Object[]} participants - Array of participants (to exclude self)
 * @returns {Object} Progress statistics
 */
export function getVotingProgress(votes, voterId, stages, participants) {
  const votableParticipants = participants.filter(p => p.id !== voterId);
  const totalPossibleVotes = stages.length * votableParticipants.length;
  
  const votesCast = votes.filter(v => v.voterId === voterId).length;
  
  return {
    votesCast,
    totalPossibleVotes,
    percentage: totalPossibleVotes > 0 
      ? Math.round((votesCast / totalPossibleVotes) * 100) 
      : 0,
    isComplete: votesCast >= totalPossibleVotes
  };
}

export default {
  calculateStageScore,
  calculateFinalScore,
  getLeaderboard,
  getLeaderboardById,
  getParticipantStageBreakdown,
  getParticipantVoteCount,
  hasReceivedVotes,
  getVotingProgress
};
