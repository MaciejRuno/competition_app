import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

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
        
        // Get competition with camelCase mapping
        const competitionRaw = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competitionRaw) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        const competition = {
            ...competitionRaw,
            createdBy: competitionRaw.created_by,
            guestWeight: competitionRaw.guest_weight,
            status: competitionRaw.status || 'active'
        };
        
        // Get users with isGuest and isParticipant flags
        const usersRaw = db.prepare(`
            SELECT * FROM users WHERE competition_id = ? ORDER BY joined_at ASC
        `).all(id);
        
        const users = usersRaw.map(u => ({
            ...u,
            isGuest: u.is_guest === 1,
            isParticipant: u.is_guest !== 1
        }));
        
        // Get stages with boolean conversion and ranking config parsing
        const stagesRaw = db.prepare(`
            SELECT * FROM stages WHERE competition_id = ? ORDER BY created_at ASC
        `).all(id);
        
        const stages = stagesRaw.map(s => ({
            ...s,
            type: s.type || 'normal',
            allowParticipantScoring: s.allow_participant_scoring !== 0,
            rankingConfig: s.ranking_config ? JSON.parse(s.ranking_config) : null,
            matchmakingConfig: s.matchmaking_config ? JSON.parse(s.matchmaking_config) : null
        }));
        
        // Get matches for matchmaking stages
        const matchesRaw = db.prepare(`
            SELECT m.* FROM matches m
            JOIN stages s ON m.stage_id = s.id
            WHERE s.competition_id = ?
            ORDER BY m.round, m.match_number
        `).all(id);
        
        const matches = matchesRaw.map(m => ({
            id: m.id,
            stageId: m.stage_id,
            round: m.round,
            matchNumber: m.match_number,
            participantA: m.participant_a,
            participantB: m.participant_b,
            scoreA: m.score_a,
            scoreB: m.score_b,
            winner: m.winner,
            status: m.status,
            nextMatchId: m.next_match_id,
            isBye: m.is_bye === 1
        }));
        
        res.json({
            ...competition,
            users,
            stages,
            matches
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
        const { name, description, createdBy, stages: stageConfigs, guestWeight } = req.body;
        
        // Validation
        if (!name || name.trim().length === 0) {
            return res.status(400).json({ error: 'Competition name is required' });
        }
        
        if (!stageConfigs || !Array.isArray(stageConfigs) || stageConfigs.length === 0) {
            return res.status(400).json({ error: 'At least one stage is required' });
        }
        
        // Validate guestWeight if provided (must be between 0 and 1)
        const finalGuestWeight = guestWeight !== undefined ? guestWeight : 0.5;
        if (typeof finalGuestWeight !== 'number' || finalGuestWeight < 0 || finalGuestWeight > 1) {
            return res.status(400).json({ error: 'Guest weight must be a number between 0 and 1' });
        }
        
        const competitionId = uuidv4();
        
        // Insert competition (default status: 'lobby')
        db.prepare(`
            INSERT INTO competitions (id, name, description, created_by, guest_weight, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(competitionId, name.trim(), description?.trim() || null, createdBy || null, finalGuestWeight, 'lobby');
        
        // Insert stages
        const insertStage = db.prepare(`
            INSERT INTO stages (id, competition_id, name, weight, max_score, type, allow_participant_scoring, ranking_config, matchmaking_config)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        for (const stage of stageConfigs) {
            const stageId = uuidv4();
            insertStage.run(
                stageId,
                competitionId,
                stage.name.trim(),
                stage.weight ?? 1.0,
                100,
                stage.type || 'normal',
                stage.allowParticipantScoring !== false ? 1 : 0,
                stage.rankingConfig ? JSON.stringify(stage.rankingConfig) : null,
                stage.matchmakingConfig ? JSON.stringify(stage.matchmakingConfig) : null
            );
        }
        
        // Return created competition
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(competitionId);
        const stagesRaw = db.prepare('SELECT * FROM stages WHERE competition_id = ?').all(competitionId);
        const stages = stagesRaw.map(s => ({
            ...s,
            type: s.type || 'normal',
            allowParticipantScoring: s.allow_participant_scoring !== 0,
            rankingConfig: s.ranking_config ? JSON.parse(s.ranking_config) : null,
            matchmakingConfig: s.matchmaking_config ? JSON.parse(s.matchmaking_config) : null
        }));
        
        res.status(201).json({
            ...competition,
            users: [],
            stages,
            matches: []
        });
    } catch (error) {
        console.error('Error creating competition:', error);
        res.status(500).json({ error: 'Failed to create competition' });
    }
});

/**
 * POST /api/competitions/:id/join
 * Join a competition as a participant or guest
 */
router.post('/:id/join', async (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        const { nickname, isGuest, password, registeredUserId } = req.body;
        
        const trimmedNickname = nickname ? nickname.trim() : '';
        const isGuestFlag = isGuest ? 1 : 0;
        
        // Validation - guests can have empty nicknames, participants need one
        if (!isGuest && trimmedNickname.length === 0) {
            return res.status(400).json({ error: 'Nickname is required' });
        }
        
        // Check if competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Check if new participants can join (only in lobby mode)
        // Guests can always join
        const status = competition.status || 'active';
        if (!isGuest && status !== 'lobby') {
            return res.status(403).json({ 
                error: 'Competition has already started. New participants cannot join.' 
            });
        }
        
        // For non-guests, check if nickname is already taken in this competition
        if (!isGuest && trimmedNickname.length > 0) {
            const existingUser = db.prepare(`
                SELECT * FROM users WHERE competition_id = ? AND nickname = ? AND is_guest = 0
            `).get(id, trimmedNickname);
            
            if (existingUser) {
                // Return existing user
                return res.json({ 
                    ...existingUser, 
                    isGuest: existingUser.is_guest === 1,
                    isParticipant: existingUser.is_guest !== 1 
                });
            }
        }
        
        // Check if nickname is registered (reserved)
        if (!isGuest && trimmedNickname.length > 0) {
            const registeredUser = db.prepare(`
                SELECT * FROM registered_users WHERE nickname = ?
            `).get(trimmedNickname);
            
            if (registeredUser) {
                // Check if the user is authenticated as the owner of this nickname
                let isAuthenticated = false;
                
                // Option 1: Check if registeredUserId matches the registered user
                if (registeredUserId && registeredUserId === registeredUser.id) {
                    isAuthenticated = true;
                }
                
                // Option 2: Verify password if provided
                if (!isAuthenticated && password) {
                    isAuthenticated = await bcrypt.compare(password, registeredUser.password_hash);
                }
                
                if (!isAuthenticated) {
                    return res.status(403).json({
                        error: 'This nickname is reserved. Please provide the password to use it.',
                        isReserved: true,
                        requiresAuth: true
                    });
                }
                
                // User is authenticated - allow joining with reserved nickname
            }
        }
        
        // Create new user (guest or participant)
        const userId = uuidv4();
        const finalNickname = trimmedNickname.length > 0 ? trimmedNickname : `Guest ${Math.floor(Math.random() * 10000)}`;
        
        db.prepare(`
            INSERT INTO users (id, competition_id, nickname, is_guest)
            VALUES (?, ?, ?, ?)
        `).run(userId, id, finalNickname, isGuestFlag);
        
        // If this is the first user joining and created_by is not set or matches the nickname,
        // update created_by to this user's ID
        if (!competition.created_by || competition.created_by === finalNickname) {
            db.prepare(`
                UPDATE competitions SET created_by = ? WHERE id = ?
            `).run(userId, id);
        }
        
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
        
        res.status(201).json({ 
            ...user, 
            isGuest: user.is_guest === 1,
            isParticipant: user.is_guest !== 1 
        });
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

/**
 * POST /api/competitions/:id/start
 * Start a competition (move from lobby to active)
 * Only the creator can start
 */
router.post('/:id/start', (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        const { userId } = req.body;
        
        // Check if competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Only creator can start
        if (competition.created_by !== userId) {
            return res.status(403).json({ error: 'Only the creator can start the competition' });
        }
        
        // Check current status
        const currentStatus = competition.status || 'lobby';
        if (currentStatus !== 'lobby') {
            return res.status(400).json({ 
                error: `Competition cannot be started (current status: ${currentStatus})` 
            });
        }
        
        // Update status to active
        db.prepare(`
            UPDATE competitions SET status = 'active', updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `).run(id);
        
        res.json({ 
            success: true, 
            message: 'Competition started successfully',
            status: 'active'
        });
    } catch (error) {
        console.error('Error starting competition:', error);
        res.status(500).json({ error: 'Failed to start competition' });
    }
});

/**
 * POST /api/competitions/:id/archive
 * Archive a competition (move from active to archived)
 * Only the creator can archive
 */
router.post('/:id/archive', (req, res) => {
    try {
        const db = req.db;
        const { id } = req.params;
        const { userId } = req.body;
        
        // Check if competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Only creator can archive
        if (competition.created_by !== userId) {
            return res.status(403).json({ error: 'Only the creator can archive the competition' });
        }
        
        // Update status to archived
        db.prepare(`
            UPDATE competitions SET status = 'archived', updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `).run(id);
        
        res.json({ 
            success: true, 
            message: 'Competition archived successfully',
            status: 'archived'
        });
    } catch (error) {
        console.error('Error archiving competition:', error);
        res.status(500).json({ error: 'Failed to archive competition' });
    }
});

export default router;
