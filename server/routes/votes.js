import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

/**
 * POST /api/votes
 * Submit or update a vote
 */
router.post('/', (req, res) => {
    try {
        const db = req.db;
        const { stageId, voterId, targetId, score } = req.body;
        
        // Validation
        if (!stageId || !voterId || !targetId) {
            return res.status(400).json({ 
                error: 'Stage ID, voter ID, and target ID are required' 
            });
        }
        
        if (score === undefined || score === null) {
            return res.status(400).json({ error: 'Score is required' });
        }
        
        const numericScore = Number(score);
        
        // Validate score is a number
        if (isNaN(numericScore)) {
            return res.status(400).json({ error: 'Score must be a number' });
        }
        
        // Get stage info for max score validation
        const stage = db.prepare('SELECT * FROM stages WHERE id = ?').get(stageId);
        
        if (!stage) {
            return res.status(404).json({ error: 'Stage not found' });
        }
        
        // Validate score range (hardcoded max 100)
        if (numericScore < 0 || numericScore > 100) {
            return res.status(400).json({ 
                error: 'Score must be between 0 and 100'
            });
        }
        
        // Check if voter and target exist and are in the same competition
        const voter = db.prepare('SELECT * FROM users WHERE id = ?').get(voterId);
        const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
        
        if (!voter) {
            return res.status(404).json({ error: 'Voter not found' });
        }
        
        if (!target) {
            return res.status(404).json({ error: 'Target user not found' });
        }
        
        if (voter.competition_id !== target.competition_id) {
            return res.status(400).json({ 
                error: 'Voter and target must be in the same competition' 
            });
        }
        
        // Check if stage belongs to the same competition
        if (stage.competition_id !== voter.competition_id) {
            return res.status(400).json({ 
                error: 'Stage does not belong to this competition' 
            });
        }
        
        // Check for existing vote
        const existingVote = db.prepare(`
            SELECT * FROM votes 
            WHERE stage_id = ? AND voter_id = ? AND target_id = ?
        `).get(stageId, voterId, targetId);
        
        let voteId;
        
        if (existingVote) {
            // Update existing vote
            voteId = existingVote.id;
            db.prepare(`
                UPDATE votes 
                SET score = ?, created_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `).run(numericScore, voteId);
        } else {
            // Create new vote
            voteId = uuidv4();
            db.prepare(`
                INSERT INTO votes (id, stage_id, voter_id, target_id, score)
                VALUES (?, ?, ?, ?, ?)
            `).run(voteId, stageId, voterId, targetId, numericScore);
        }
        
        const vote = db.prepare('SELECT * FROM votes WHERE id = ?').get(voteId);
        
        res.status(existingVote ? 200 : 201).json(vote);
    } catch (error) {
        console.error('Error submitting vote:', error);
        res.status(500).json({ error: 'Failed to submit vote' });
    }
});

/**
 * GET /api/votes
 * Get votes with optional filtering
 */
router.get('/', (req, res) => {
    try {
        const db = req.db;
        const { stageId, voterId, userId, targetId, competitionId } = req.query;
        
        let query = 'SELECT * FROM votes WHERE 1=1';
        const params = [];
        
        if (stageId) {
            query += ' AND stage_id = ?';
            params.push(stageId);
        }
        
        // Support both voterId and userId (userId is used by frontend)
        const voter = voterId || userId;
        if (voter) {
            query += ' AND voter_id = ?';
            params.push(voter);
        }
        
        if (targetId) {
            query += ' AND target_id = ?';
            params.push(targetId);
        }
        
        // Filter by competition - need to join with stages table
        if (competitionId) {
            query += ' AND stage_id IN (SELECT id FROM stages WHERE competition_id = ?)';
            params.push(competitionId);
        }
        
        query += ' ORDER BY created_at DESC';
        
        const votes = db.prepare(query).all(...params);
        
        res.json(votes);
    } catch (error) {
        console.error('Error fetching votes:', error);
        res.status(500).json({ error: 'Failed to fetch votes' });
    }
});

/**
 * GET /api/votes/stage/:stageId
 * Get all votes for a specific stage
 */
router.get('/stage/:stageId', (req, res) => {
    try {
        const db = req.db;
        const { stageId } = req.params;
        
        // Check if stage exists
        const stage = db.prepare('SELECT * FROM stages WHERE id = ?').get(stageId);
        
        if (!stage) {
            return res.status(404).json({ error: 'Stage not found' });
        }
        
        const votes = db.prepare(`
            SELECT 
                v.*,
                voter.nickname as voter_nickname,
                target.nickname as target_nickname
            FROM votes v
            JOIN users voter ON v.voter_id = voter.id
            JOIN users target ON v.target_id = target.id
            WHERE v.stage_id = ?
            ORDER BY v.created_at DESC
        `).all(stageId);
        
        res.json(votes);
    } catch (error) {
        console.error('Error fetching stage votes:', error);
        res.status(500).json({ error: 'Failed to fetch stage votes' });
    }
});

/**
 * DELETE /api/votes/:id
 * Delete a vote
 */
router.delete('/:id', (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        
        // Check if vote exists
        const vote = db.prepare('SELECT * FROM votes WHERE id = ?').get(id);
        
        if (!vote) {
            return res.status(404).json({ error: 'Vote not found' });
        }
        
        db.prepare('DELETE FROM votes WHERE id = ?').run(id);
        
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting vote:', error);
        res.status(500).json({ error: 'Failed to delete vote' });
    }
});

export default router;
