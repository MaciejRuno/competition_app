import { Router } from 'express';

const router = Router();

// Default weight for guest votes (0.5 means guests count as half a vote)
// This can be made configurable per competition in the future
const DEFAULT_GUEST_WEIGHT = 0.5;
const DEFAULT_PARTICIPANT_WEIGHT = 1.0;

/**
 * Get voter weight based on guest status
 * @param {boolean} isGuest - Whether the voter is a guest
 * @param {number} guestWeight - Custom guest weight (optional, for future configurability)
 * @returns {number} Weight multiplier for the voter
 */
function getVoterWeight(isGuest, guestWeight = DEFAULT_GUEST_WEIGHT) {
    return isGuest ? guestWeight : DEFAULT_PARTICIPANT_WEIGHT;
}

/**
 * Calculate ranking score based on placement and participant count
 * For placement-based: 1st=100, last=0, evenly distributed steps
 * @param {number} placement - Placement position (1-based)
 * @param {number} participantCount - Number of participants
 * @returns {number} Calculated score (0-100)
 */
function calculateRankingScore(placement, participantCount) {
    if (placement < 1 || participantCount <= 1) {
        return placement < 1 ? 0 : 100;
    }
    
    // Dynamic scoring: 1st = 100, last = 0, steps = 100/(n-1)
    const stepSize = 100 / (participantCount - 1);
    const score = 100 - (placement - 1) * stepSize;
    
    return Math.max(0, Math.min(100, Math.round(score * 100) / 100));
}

/**
 * Calculate placement from match results for single elimination
 * @param {Object[]} matches - Array of match objects for a stage
 * @param {string} userId - User ID
 * @returns {number|null} Placement or null if not determined
 */
function calculateMatchmakingPlacement(matches, userId) {
    if (!matches || matches.length === 0) return null;
    
    // Get all completed matches involving this user
    const userMatches = matches.filter(m => 
        m.status === 'completed' && 
        (m.participant_a === userId || m.participant_b === userId)
    );
    
    if (userMatches.length === 0) return null;
    
    // Find the final match
    const finalMatch = matches.find(m => m.next_match_id === null && m.status === 'completed');
    
    // Check if user won the tournament
    if (finalMatch && finalMatch.winner === userId) {
        return 1;
    }
    
    // Find the last match the user played in
    const lastMatch = userMatches[userMatches.length - 1];
    const maxRound = Math.max(...matches.filter(m => !m.is_bye).map(m => m.round));
    const roundDiff = maxRound - lastMatch.round;
    
    if (lastMatch.winner === userId) {
        // Won last match but not tournament
        if (roundDiff === 0) return 2;
        if (roundDiff === 1) return 4;
        if (roundDiff === 2) return 8;
        return 16;
    } else {
        // Lost their last match
        if (roundDiff === 0) return 2; // Lost in final
        if (roundDiff === 1) return 4; // Lost in semifinal
        if (roundDiff === 2) return 8; // Lost in quarterfinal
        return 16; // Lost earlier
    }
}

/**
 * Calculate placement from match results for round robin
 * @param {Object[]} matches - Array of match objects for a stage
 * @param {string} userId - User ID
 * @returns {number|null} Placement or null if not determined
 */
function calculateRoundRobinPlacement(matches, userId) {
    // Calculate standings based on wins
    const stats = {};
    
    matches.filter(m => m.status === 'completed' && !m.is_bye).forEach(match => {
        if (!stats[match.participant_a]) {
            stats[match.participant_a] = { id: match.participant_a, wins: 0, played: 0 };
        }
        if (!stats[match.participant_b]) {
            stats[match.participant_b] = { id: match.participant_b, wins: 0, played: 0 };
        }
        
        stats[match.participant_a].played++;
        stats[match.participant_b].played++;
        
        if (match.winner === match.participant_a) {
            stats[match.participant_a].wins++;
        } else if (match.winner === match.participant_b) {
            stats[match.participant_b].wins++;
        }
    });
    
    // Sort by wins (descending)
    const sorted = Object.values(stats).sort((a, b) => b.wins - a.wins);
    
    // Find user's rank
    const rank = sorted.findIndex(s => s.id === userId);
    if (rank === -1) return null;
    
    return rank + 1;
}

/**
 * Calculate weighted average of votes considering voter types
 * @param {Object[]} votes - Array of vote objects with score and is_guest_voter
 * @param {number} guestWeight - Weight for guest votes (default: 0.5)
 * @param {boolean} isRankingStage - Whether this is a ranking stage
 * @param {number} participantCount - Number of participants (for ranking stages)
 * @param {string} rankingMethod - Ranking method: 'placement' or 'points'
 * @param {Object} rankingConfig - Ranking configuration
 * @returns {Object} { averageScore: number, totalWeight: number, voteCount: number, placement: number|null }
 */
function calculateWeightedVoteAverage(votes, guestWeight = DEFAULT_GUEST_WEIGHT, isRankingStage = false, participantCount = 0, rankingMethod = 'placement', rankingConfig = null) {
    if (votes.length === 0) {
        return { averageScore: 0, totalWeight: 0, voteCount: 0, placement: null };
    }

    // For ranking stages, calculate based on placements
    if (isRankingStage) {
        let weightedPlacementSum = 0;
        let totalWeight = 0;

        for (const vote of votes) {
            const voterWeight = getVoterWeight(vote.is_guest_voter, guestWeight);
            // vote.score contains the placement (1, 2, 3...)
            weightedPlacementSum += vote.score * voterWeight;
            totalWeight += voterWeight;
        }

        if (totalWeight === 0) {
            return { averageScore: 0, totalWeight: 0, voteCount: votes.length, placement: null };
        }

        const avgPlacement = weightedPlacementSum / totalWeight;
        const roundedPlacement = Math.round(avgPlacement);
        
        // Calculate score based on placement
        let score;
        if (rankingMethod === 'points' && rankingConfig && rankingConfig.points) {
            // Points-based scoring
            const points = rankingConfig.points;
            score = points[roundedPlacement - 1] || 0;
        } else {
            // Placement-based dynamic scoring
            score = calculateRankingScore(roundedPlacement, participantCount);
        }

        return {
            averageScore: score,
            totalWeight,
            voteCount: votes.length,
            placement: avgPlacement
        };
    }

    // Normal stages - calculate weighted average of scores (0-100)
    let weightedSum = 0;
    let totalWeight = 0;

    for (const vote of votes) {
        const voterWeight = getVoterWeight(vote.is_guest_voter, guestWeight);
        weightedSum += vote.score * voterWeight;
        totalWeight += voterWeight;
    }

    if (totalWeight === 0) {
        return { averageScore: 0, totalWeight: 0, voteCount: votes.length, placement: null };
    }

    return {
        averageScore: weightedSum / totalWeight,
        totalWeight,
        voteCount: votes.length,
        placement: null
    };
}

/**
 * Calculate normalized weights for stages
 * Weights are normalized to sum to 1.0 (100%)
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
 * Calculate weighted score for a stage using normalized weight
 * Handles negative weights correctly (penalty stages)
 * @param {number} averageScore - Average vote score
 * @param {number} normalizedWeight - Normalized stage weight (0-1, can be negative)
 * @returns {number} Weighted score
 */
function calculateWeightedScore(averageScore, normalizedWeight) {
    return averageScore * normalizedWeight;
}

/**
 * GET /api/scores/competition/:competitionId
 * Get calculated scores for all users in a competition
 */
router.get('/competition/:competitionId', (req, res) => {
    try {
        const db = req.db;
        const { competitionId } = req.params;
        
        // Check if competition exists and get guest weight
        const competition = db.prepare(`
            SELECT *, guest_weight as guestWeight FROM competitions WHERE id = ?
        `).get(competitionId);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Get all non-guest users in the competition
        const users = db.prepare(`
            SELECT id, nickname, joined_at, is_guest FROM users 
            WHERE competition_id = ? AND (is_guest = 0 OR is_guest IS NULL)
        `).all(competitionId);
        
        // Get all stages with their weights and configs
        const stages = db.prepare(`
            SELECT id, name, weight, max_score, type, ranking_config, matchmaking_config FROM stages WHERE competition_id = ?
        `).all(competitionId);
        
        // Get all matches for matchmaking stages
        const matches = db.prepare(`
            SELECT m.* FROM matches m
            JOIN stages s ON m.stage_id = s.id
            WHERE s.competition_id = ?
        `).all(competitionId);
        
        // Get participant count for ranking calculations (exclude guests)
        const participantCount = db.prepare(`
            SELECT COUNT(*) as count FROM users 
            WHERE competition_id = ? AND (is_guest = 0 OR is_guest IS NULL)
        `).get(competitionId).count;
        
        // Check if we have any non-zero weights
        const hasNonZeroWeights = stages.some(s => s.weight !== 0);
        const totalAbsWeight = stages.reduce((sum, s) => sum + Math.abs(s.weight), 0);
        
        // Calculate normalized weights for stages
        const normalizedWeights = calculateNormalizedWeights(stages);
        
        // Get competition guest weight (default to 0.5 if not set)
        const competitionGuestWeight = competition.guestWeight ?? DEFAULT_GUEST_WEIGHT;
        
        // Group matches by stage for easier lookup
        const matchesByStage = {};
        matches.forEach(match => {
            if (!matchesByStage[match.stage_id]) {
                matchesByStage[match.stage_id] = [];
            }
            matchesByStage[match.stage_id].push(match);
        });
        
        // Calculate scores for each user
        const userScores = users.map(user => {
            const stageScores = stages.map(stage => {
                const normalizedWeight = normalizedWeights.get(stage.id) || 0;
                
                // Handle matchmaking stages
                if (stage.type === 'matchmaking') {
                    const matchmakingConfig = stage.matchmaking_config ? JSON.parse(stage.matchmaking_config) : null;
                    const stageMatches = matchesByStage[stage.id] || [];
                    
                    if (stageMatches.length === 0) {
                        return {
                            stageId: stage.id,
                            stageName: stage.name,
                            weight: normalizedWeight,
                            maxScore: stage.max_score,
                            votesCount: 0,
                            averageScore: 0,
                            weightedScore: 0,
                            weightType: stage.weight < 0 ? 'penalty' : stage.weight > 0 ? 'bonus' : 'neutral',
                            stageType: 'matchmaking',
                            placement: null,
                            votes: []
                        };
                    }
                    
                    // Calculate placement from matches
                    const format = matchmakingConfig?.format || 'single_elimination';
                    let placement;
                    if (format === 'round_robin') {
                        placement = calculateRoundRobinPlacement(stageMatches, user.id);
                    } else {
                        placement = calculateMatchmakingPlacement(stageMatches, user.id);
                    }
                    
                    // Calculate score based on placement
                    let averageScore = 0;
                    if (placement !== null) {
                        averageScore = calculateRankingScore(placement, participantCount);
                    }
                    
                    const weightedScore = calculateWeightedScore(averageScore, normalizedWeight);
                    
                    return {
                        stageId: stage.id,
                        stageName: stage.name,
                        weight: normalizedWeight,
                        maxScore: stage.max_score,
                        votesCount: 0, // No votes for matchmaking
                        averageScore: Number(averageScore.toFixed(2)),
                        weightedScore: Number(weightedScore.toFixed(2)),
                        weightType: stage.weight < 0 ? 'penalty' : stage.weight > 0 ? 'bonus' : 'neutral',
                        stageType: 'matchmaking',
                        placement: placement,
                        votes: []
                    };
                }
                
                // Parse ranking config if present
                const rankingConfig = stage.ranking_config ? JSON.parse(stage.ranking_config) : null;
                const isRankingStage = stage.type === 'ranking';
                
                // Get all votes for this user in this stage with voter details and guest status
                const votes = db.prepare(`
                    SELECT v.score, v.voter_id, u.nickname as voter_nickname, u.is_guest as is_guest_voter
                    FROM votes v
                    JOIN users u ON v.voter_id = u.id
                    WHERE v.stage_id = ? AND v.target_id = ?
                `).all(stage.id, user.id);
                
                // Calculate weighted average score considering guest/participant status
                // For ranking stages, pass additional parameters to convert placements to scores
                const { averageScore, voteCount, placement } = calculateWeightedVoteAverage(
                    votes, 
                    competitionGuestWeight,
                    isRankingStage,
                    participantCount,
                    rankingConfig?.method || 'placement',
                    rankingConfig
                );
                
                // Calculate weighted score using normalized weight
                const weightedScore = calculateWeightedScore(averageScore, normalizedWeight);
                
                return {
                    stageId: stage.id,
                    stageName: stage.name,
                    weight: normalizedWeight,
                    maxScore: stage.max_score,
                    votesCount: voteCount,
                    averageScore: Number(averageScore.toFixed(2)),
                    weightedScore: Number(weightedScore.toFixed(2)),
                    weightType: stage.weight < 0 ? 'penalty' : stage.weight > 0 ? 'bonus' : 'neutral',
                    stageType: stage.type || 'normal',
                    placement: placement,
                    votes: votes.map(v => ({
                        voterId: v.voter_id,
                        voterNickname: v.voter_nickname,
                        score: v.score,
                        voterWeight: getVoterWeight(v.is_guest_voter)
                    }))
                };
            });
            
            // Calculate final score (sum of weighted scores)
            // For competitions with mixed positive/negative weights, this naturally handles penalties
            const finalScore = stageScores.reduce(
                (acc, s) => acc + s.weightedScore, 
                0
            );
            
            // Calculate normalized score (0-100 scale) for comparison
            // This accounts for the total possible range based on normalized weights
            let normalizedScore = null;
            if (hasNonZeroWeights && totalAbsWeight > 0) {
                // Max possible score per stage is maxScore * normalizedWeight
                // For negative weights, the "best" is 0 votes, so max is 0
                // For positive weights, the best is maxScore votes
                const maxPossibleScore = stages.reduce((sum, s) => {
                    if (s.weight > 0) {
                        const normWeight = normalizedWeights.get(s.id) || 0;
                        return sum + (s.max_score * normWeight);
                    }
                    return sum; // Negative weight stages can't contribute positively
                }, 0);
                
                const minPossibleScore = stages.reduce((sum, s) => {
                    if (s.weight < 0) {
                        const normWeight = normalizedWeights.get(s.id) || 0;
                        return sum + (s.max_score * normWeight); // This will be negative
                    }
                    return sum;
                }, 0);
                
                if (maxPossibleScore > minPossibleScore) {
                    normalizedScore = ((finalScore - minPossibleScore) / (maxPossibleScore - minPossibleScore)) * 100;
                    normalizedScore = Number(Math.max(0, Math.min(100, normalizedScore)).toFixed(2));
                }
            }
            
            return {
                userId: user.id,
                nickname: user.nickname,
                joinedAt: user.joined_at,
                isGuest: user.is_guest === 1,
                isParticipant: user.is_guest !== 1,
                stageScores,
                finalScore: Number(finalScore.toFixed(2)),
                normalizedScore,
                hasVotes: stageScores.some(s => s.votesCount > 0 || (s.stageType === 'matchmaking' && s.placement !== null)),
            };
        });
        
        // Sort by final score (descending)
        // Users with no votes go to the bottom
        userScores.sort((a, b) => {
            if (!a.hasVotes && !b.hasVotes) return 0;
            if (!a.hasVotes) return 1;
            if (!b.hasVotes) return -1;
            return b.finalScore - a.finalScore;
        });
        
        res.json({
            competitionId,
            competitionName: competition.name,
            guestWeight: competitionGuestWeight,
            stages: stages.map(s => ({
                id: s.id,
                name: s.name,
                weight: s.weight,
                maxScore: s.max_score,
                type: s.type || 'normal',
                weightType: s.weight < 0 ? 'penalty' : s.weight > 0 ? 'bonus' : 'neutral',
            })),
            userScores,
            hasNonZeroWeights,
        });
    } catch (error) {
        console.error('Error calculating scores:', error);
        res.status(500).json({ error: 'Failed to calculate scores' });
    }
});

/**
 * GET /api/scores/user/:userId
 * Get calculated scores for a specific user
 */
router.get('/user/:userId', (req, res) => {
    try {
        const db = req.db;
        const { userId } = req.params;
        
        // Get user info with competition guest weight
        const user = db.prepare(`
            SELECT u.*, c.name as competition_name, c.guest_weight as guestWeight
            FROM users u
            JOIN competitions c ON u.competition_id = c.id
            WHERE u.id = ?
        `).get(userId);
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Get all stages for this competition
        const stages = db.prepare(`
            SELECT id, name, weight, max_score 
            FROM stages 
            WHERE competition_id = ?
        `).all(user.competition_id);
        
        // Get competition guest weight (default to 0.5 if not set)
        const competitionGuestWeight = user.guestWeight ?? DEFAULT_GUEST_WEIGHT;
        
        // Calculate normalized weights for stages
        const normalizedWeights = calculateNormalizedWeights(stages);
        
        // Calculate scores for each stage
        const stageScores = stages.map(stage => {
            const votes = db.prepare(`
                SELECT v.score, u.is_guest as is_guest_voter 
                FROM votes v
                JOIN users u ON v.voter_id = u.id
                WHERE v.stage_id = ? AND v.target_id = ?
            `).all(stage.id, userId);
            
            const { averageScore } = calculateWeightedVoteAverage(votes, competitionGuestWeight);
            
            const normalizedWeight = normalizedWeights.get(stage.id) || 0;
            const weightedScore = calculateWeightedScore(averageScore, normalizedWeight);
            
            return {
                stageId: stage.id,
                stageName: stage.name,
                weight: normalizedWeight,
                maxScore: stage.max_score,
                votesCount: votes.length,
                averageScore: Number(averageScore.toFixed(2)),
                weightedScore: Number(weightedScore.toFixed(2)),
                weightType: stage.weight < 0 ? 'penalty' : stage.weight > 0 ? 'bonus' : 'neutral',
            };
        });
        
        const finalScore = stageScores.reduce(
            (acc, s) => acc + s.weightedScore, 
            0
        );
        
        res.json({
            userId,
            nickname: user.nickname,
            competitionId: user.competition_id,
            competitionName: user.competition_name,
            stageScores,
            finalScore: Number(finalScore.toFixed(2)),
        });
    } catch (error) {
        console.error('Error calculating user scores:', error);
        res.status(500).json({ error: 'Failed to calculate user scores' });
    }
});

/**
 * GET /api/scores/stage/:stageId
 * Get scores for all users in a specific stage
 */
router.get('/stage/:stageId', (req, res) => {
    try {
        const db = req.db;
        const { stageId } = req.params;
        
        // Get stage info with competition guest weight
        const stage = db.prepare(`
            SELECT s.*, c.name as competition_name, c.id as competition_id, c.guest_weight as guestWeight
            FROM stages s
            JOIN competitions c ON s.competition_id = c.id
            WHERE s.id = ?
        `).get(stageId);
        
        if (!stage) {
            return res.status(404).json({ error: 'Stage not found' });
        }
        
        // Get all stages for this competition to calculate normalized weights
        const stages = db.prepare(`
            SELECT id, name, weight, max_score 
            FROM stages 
            WHERE competition_id = ?
        `).all(stage.competition_id);
        
        // Calculate normalized weights for all stages
        const normalizedWeights = calculateNormalizedWeights(stages);
        const normalizedWeight = normalizedWeights.get(stageId) || 0;
        
        // Get all non-guest users in this competition
        const users = db.prepare(`
            SELECT id, nickname FROM users 
            WHERE competition_id = ? AND (is_guest = 0 OR is_guest IS NULL)
        `).all(stage.competition_id);
        
        // Get competition guest weight (default to 0.5 if not set)
        const competitionGuestWeight = stage.guestWeight ?? DEFAULT_GUEST_WEIGHT;
        
        // Get scores for each user in this stage
        const userScores = users.map(user => {
            const votes = db.prepare(`
                SELECT v.score, u.is_guest as is_guest_voter 
                FROM votes v
                JOIN users u ON v.voter_id = u.id
                WHERE v.stage_id = ? AND v.target_id = ?
            `).all(stageId, user.id);
            
            const { averageScore } = calculateWeightedVoteAverage(votes, competitionGuestWeight);
            
            const weightedScore = calculateWeightedScore(averageScore, normalizedWeight);
            
            return {
                userId: user.id,
                nickname: user.nickname,
                votesCount: votes.length,
                averageScore: Number(averageScore.toFixed(2)),
                weightedScore: Number(weightedScore.toFixed(2)),
            };
        });
        
        // Sort by weighted score (descending)
        userScores.sort((a, b) => b.weightedScore - a.weightedScore);
        
        res.json({
            stageId,
            stageName: stage.name,
            weight: normalizedWeight,
            maxScore: stage.max_score,
            weightType: stage.weight < 0 ? 'penalty' : stage.weight > 0 ? 'bonus' : 'neutral',
            competitionId: stage.competition_id,
            competitionName: stage.competition_name,
            userScores,
        });
    } catch (error) {
        console.error('Error calculating stage scores:', error);
        res.status(500).json({ error: 'Failed to calculate stage scores' });
    }
});

export default router;
