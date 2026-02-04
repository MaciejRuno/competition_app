import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

/**
 * GET /api/competitions
 * Get all competitions
 */
router.get('/', (req, res) => {
    try {
        const db = req.db;
        const competitions = db.prepare(`
            SELECT 
                c.*,
                (SELECT COUNT(*) FROM users WHERE competition_id = c.id) as user_count,
                (SELECT COUNT(*) FROM stages WHERE competition_id = c.id) as stage_count
            FROM competitions c
            ORDER BY c.created_at DESC
        `).all();
        
        res.json(competitions);
    } catch (error) {
        console.error('Error fetching competitions:', error);
        res.status(500).json({ error: 'Failed to fetch competitions' });
    }
});

/**
 * GET /api/competitions/:id
 * Get a single competition with its users and stages
 */
router.get('/:id', (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        
        // Get competition
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Get users
        const users = db.prepare(`
            SELECT * FROM users WHERE competition_id = ? ORDER BY joined_at ASC
        `).all(id);
        
        // Get stages
        const stages = db.prepare(`
            SELECT * FROM stages WHERE competition_id = ? ORDER BY created_at ASC
        `).all(id);
        
        res.json({
            ...competition,
            users,
            stages
        });
    } catch (error) {
        console.error('Error fetching competition:', error);
        res.status(500).json({ error: 'Failed to fetch competition' });
    }
});

/**
 * POST /api/competitions
 * Create a new competition
 */
router.post('/', (req, res) => {
    try {
        const db = req.db;
        const { name, description, createdBy, stages: stageConfigs } = req.body;
        
        // Validation
        if (!name || name.trim().length === 0) {
            return res.status(400).json({ error: 'Competition name is required' });
        }
        
        if (!stageConfigs || !Array.isArray(stageConfigs) || stageConfigs.length === 0) {
            return res.status(400).json({ error: 'At least one stage is required' });
        }
        
        const competitionId = uuidv4();
        
        // Insert competition
        db.prepare(`
            INSERT INTO competitions (id, name, description, created_by)
            VALUES (?, ?, ?, ?)
        `).run(competitionId, name.trim(), description?.trim() || null, createdBy || null);
        
        // Insert stages
        const insertStage = db.prepare(`
            INSERT INTO stages (id, competition_id, name, weight, max_score)
            VALUES (?, ?, ?, ?, ?)
        `);
        
        for (const stage of stageConfigs) {
            const stageId = uuidv4();
            insertStage.run(
                stageId,
                competitionId,
                stage.name.trim(),
                stage.weight ?? 1.0,
                stage.maxScore ?? 10
            );
        }
        
        // Return created competition
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(competitionId);
        const stages = db.prepare('SELECT * FROM stages WHERE competition_id = ?').all(competitionId);
        
        res.status(201).json({
            ...competition,
            users: [],
            stages
        });
    } catch (error) {
        console.error('Error creating competition:', error);
        res.status(500).json({ error: 'Failed to create competition' });
    }
});

/**
 * POST /api/competitions/:id/join
 * Join a competition as a participant
 */
router.post('/:id/join', (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        const { nickname } = req.body;
        
        // Validation
        if (!nickname || nickname.trim().length === 0) {
            return res.status(400).json({ error: 'Nickname is required' });
        }
        
        const trimmedNickname = nickname.trim();
        
        // Check if competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Check if nickname is already taken in this competition
        const existingUser = db.prepare(`
            SELECT * FROM users WHERE competition_id = ? AND nickname = ?
        `).get(id, trimmedNickname);
        
        if (existingUser) {
            // Return existing user
            return res.json(existingUser);
        }
        
        // Create new user
        const userId = uuidv4();
        db.prepare(`
            INSERT INTO users (id, competition_id, nickname)
            VALUES (?, ?, ?)
        `).run(userId, id, trimmedNickname);
        
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        
        res.status(201).json(user);
    } catch (error) {
        console.error('Error joining competition:', error);
        res.status(500).json({ error: 'Failed to join competition' });
    }
});

/**
 * DELETE /api/competitions/:id
 * Delete a competition
 */
router.delete('/:id', (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        
        // Check if competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Delete competition (cascade will handle related records)
        db.prepare('DELETE FROM competitions WHERE id = ?').run(id);
        
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting competition:', error);
        res.status(500).json({ error: 'Failed to delete competition' });
    }
});

export default router;
