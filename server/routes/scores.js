import { Router } from 'express';

const router = Router();

/**
 * Calculate weighted score for a stage
 * Handles negative weights correctly (penalty stages)
 * @param {number} averageScore - Average vote score
 * @param {number} weight - Stage weight (can be negative)
 * @returns {number} Weighted score
 */
function calculateWeightedScore(averageScore, weight) {
    return averageScore * weight;
}

/**
 * GET /api/scores/competition/:competitionId
 * Get calculated scores for all users in a competition
 */
router.get('/competition/:competitionId', (req, res) => {
    try {
        const db = req.db;
        const { competitionId } = req.params;
        
        // Check if competition exists
        const competition = db.prepare(`
            SELECT * FROM competitions WHERE id = ?
        `).get(competitionId);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Get all users in the competition
        const users = db.prepare(`
            SELECT id, nickname, joined_at FROM users WHERE competition_id = ?
        `).all(competitionId);
        
        // Get all stages with their weights
        const stages = db.prepare(`
            SELECT id, name, weight, max_score FROM stages WHERE competition_id = ?
        `).all(competitionId);
        
        // Check if we have any non-zero weights
        const hasNonZeroWeights = stages.some(s => s.weight !== 0);
        const totalAbsWeight = stages.reduce((sum, s) => sum + Math.abs(s.weight), 0);
        
        // Calculate scores for each user
        const userScores = users.map(user => {
            const stageScores = stages.map(stage => {
                // Get all votes for this user in this stage with voter details
                const votes = db.prepare(`
                    SELECT v.score, v.voter_id, u.nickname as voter_nickname
                    FROM votes v
                    JOIN users u ON v.voter_id = u.id
                    WHERE v.stage_id = ? AND v.target_id = ?
                `).all(stage.id, user.id);
                
                // Calculate average score
                let averageScore = 0;
                if (votes.length > 0) {
                    const sum = votes.reduce((acc, v) => acc + v.score, 0);
                    averageScore = sum / votes.length;
                }
                
                // Calculate weighted score (handles negative weights)
                const weightedScore = calculateWeightedScore(averageScore, stage.weight);
                
                return {
                    stageId: stage.id,
                    stageName: stage.name,
                    weight: stage.weight,
                    maxScore: stage.max_score,
                    votesCount: votes.length,
                    averageScore: Number(averageScore.toFixed(2)),
                    weightedScore: Number(weightedScore.toFixed(2)),
                    weightType: stage.weight < 0 ? 'penalty' : stage.weight > 0 ? 'bonus' : 'neutral',
                    votes: votes.map(v => ({
                        voterId: v.voter_id,
                        voterNickname: v.voter_nickname,
                        score: v.score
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
            // This accounts for the total possible range based on absolute weights
            let normalizedScore = null;
            if (hasNonZeroWeights && totalAbsWeight > 0) {
                // Max possible score per stage is maxScore * weight
                // For negative weights, the "best" is 0 votes, so max is 0
                // For positive weights, the best is maxScore votes
                const maxPossibleScore = stages.reduce((sum, s) => {
                    if (s.weight > 0) {
                        return sum + (s.max_score * s.weight);
                    }
                    return sum; // Negative weight stages can't contribute positively
                }, 0);
                
                const minPossibleScore = stages.reduce((sum, s) => {
                    if (s.weight < 0) {
                        return sum + (s.max_score * s.weight); // This will be negative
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
                stageScores,
                finalScore: Number(finalScore.toFixed(2)),
                normalizedScore,
                hasVotes: stageScores.some(s => s.votesCount > 0),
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
            stages: stages.map(s => ({
                id: s.id,
                name: s.name,
                weight: s.weight,
                maxScore: s.max_score,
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
        
        // Get user info
        const user = db.prepare(`
            SELECT u.*, c.name as competition_name 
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
        
        // Calculate scores for each stage
        const stageScores = stages.map(stage => {
            const votes = db.prepare(`
                SELECT score FROM votes WHERE stage_id = ? AND target_id = ?
            `).all(stage.id, userId);
            
            let averageScore = 0;
            if (votes.length > 0) {
                const sum = votes.reduce((acc, v) => acc + v.score, 0);
                averageScore = sum / votes.length;
            }
            
            const weightedScore = calculateWeightedScore(averageScore, stage.weight);
            
            return {
                stageId: stage.id,
                stageName: stage.name,
                weight: stage.weight,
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
        
        // Get stage info
        const stage = db.prepare(`
            SELECT s.*, c.name as competition_name, c.id as competition_id
            FROM stages s
            JOIN competitions c ON s.competition_id = c.id
            WHERE s.id = ?
        `).get(stageId);
        
        if (!stage) {
            return res.status(404).json({ error: 'Stage not found' });
        }
        
        // Get all users in this competition
        const users = db.prepare(`
            SELECT id, nickname FROM users WHERE competition_id = ?
        `).all(stage.competition_id);
        
        // Get scores for each user in this stage
        const userScores = users.map(user => {
            const votes = db.prepare(`
                SELECT score FROM votes WHERE stage_id = ? AND target_id = ?
            `).all(stageId, user.id);
            
            let averageScore = 0;
            if (votes.length > 0) {
                const sum = votes.reduce((acc, v) => acc + v.score, 0);
                averageScore = sum / votes.length;
            }
            
            const weightedScore = calculateWeightedScore(averageScore, stage.weight);
            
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
            weight: stage.weight,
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
