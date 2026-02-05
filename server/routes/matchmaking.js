import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

/**
 * Generate a single elimination bracket
 * @param {string[]} participantIds - Array of participant IDs
 * @param {string} stageId - Stage ID
 * @returns {Array} Array of matches
 */
function generateSingleEliminationBracket(participantIds, stageId) {
    const matches = [];
    const numParticipants = participantIds.length;
    
    if (numParticipants < 2) return matches;
    
    // Calculate the next power of 2
    const bracketSize = Math.pow(2, Math.ceil(Math.log2(numParticipants)));
    const numByes = bracketSize - numParticipants;
    
    // Shuffle participants for random seeding
    const shuffled = [...participantIds].sort(() => Math.random() - 0.5);
    
    // Add byes (null values) for the first round
    const bracket = [...shuffled];
    for (let i = 0; i < numByes; i++) {
        bracket.push(null);
    }
    
    // Calculate number of rounds
    const numRounds = Math.log2(bracketSize);
    
    // Generate first round matches
    let matchId = 0;
    const firstRoundMatches = [];
    
    for (let i = 0; i < bracket.length; i += 2) {
        const participantA = bracket[i];
        const participantB = bracket[i + 1];
        
        // Skip matches where both participants are null (double-bye)
        if (participantA === null && participantB === null) {
            continue;
        }
        
        // Check if this is a bye match (one participant is null)
        const isBye = participantA === null || participantB === null;
        const winner = isBye ? (participantA || participantB) : null;
        
        const match = {
            id: uuidv4(),
            stageId,
            round: 1,
            matchNumber: firstRoundMatches.length + 1,
            participantA,
            participantB,
            scoreA: 0,
            scoreB: 0,
            winner: isBye ? winner : null,
            status: isBye ? 'completed' : 'pending',
            nextMatchId: null,
            isBye: isBye ? 1 : 0
        };
        
        firstRoundMatches.push(match);
        matches.push(match);
    }
    
    // Generate subsequent rounds
    let previousRoundMatches = firstRoundMatches;
    
    for (let round = 2; round <= numRounds; round++) {
        const currentRoundMatches = [];
        const matchesInRound = Math.ceil(previousRoundMatches.length / 2);
        
        for (let i = 0; i < matchesInRound; i++) {
            const match = {
                id: uuidv4(),
                stageId,
                round,
                matchNumber: i + 1,
                participantA: null,
                participantB: null,
                scoreA: 0,
                scoreB: 0,
                winner: null,
                status: 'pending',
                nextMatchId: null,
                isBye: 0
            };
            
            // Link previous matches to this match
            const leftSource = previousRoundMatches[i * 2];
            const rightSource = previousRoundMatches[i * 2 + 1];
            
            if (leftSource) {
                leftSource.nextMatchId = match.id;
                // If left source is a bye, auto-fill the slot
                if (leftSource.isBye && leftSource.winner) {
                    match.participantA = leftSource.winner;
                }
            }
            if (rightSource) {
                rightSource.nextMatchId = match.id;
                // If right source is a bye, auto-fill the slot
                if (rightSource.isBye && rightSource.winner) {
                    match.participantB = rightSource.winner;
                }
            }
            
            // Handle orphaned slot: if there's no right source, this match becomes
            // a "pass-through" bye. The winner from the left source auto-advances.
            if (leftSource && !rightSource) {
                match.isBye = 1;
                // If left source is already completed (e.g., it's a first-round bye),
                // set winner now. Otherwise, winner will be set when source completes.
                if (leftSource.isBye && leftSource.winner) {
                    match.winner = leftSource.winner;
                    match.status = 'completed';
                }
            }
            
            currentRoundMatches.push(match);
            matches.push(match);
        }
        
        previousRoundMatches = currentRoundMatches;
    }
    
    // Advance bye winners to next rounds
    for (const match of matches) {
        if (match.isBye && match.winner && match.nextMatchId) {
            const nextMatch = matches.find(m => m.id === match.nextMatchId);
            if (nextMatch) {
                const sourceMatchNumber = match.matchNumber;
                const isParticipantA = sourceMatchNumber % 2 === 1;
                
                if (isParticipantA) {
                    nextMatch.participantA = match.winner;
                } else {
                    nextMatch.participantB = match.winner;
                }
            }
        }
    }
    
    return matches;
}

/**
 * Generate a round-robin bracket
 * @param {string[]} participantIds - Array of participant IDs
 * @param {string} stageId - Stage ID
 * @returns {Array} Array of matches
 */
function generateRoundRobinBracket(participantIds, stageId) {
    const matches = [];
    const n = participantIds.length;
    
    if (n < 2) return matches;
    
    // Circle method for round-robin scheduling
    const players = [...participantIds];
    if (n % 2 === 1) {
        players.push(null); // Add a bye if odd number
    }
    
    const numRounds = players.length - 1;
    const halfSize = players.length / 2;
    
    let matchId = 0;
    
    for (let round = 1; round <= numRounds; round++) {
        for (let i = 0; i < halfSize; i++) {
            const participantA = players[i];
            const participantB = players[players.length - 1 - i];
            
            // Skip matches with byes
            if (participantA !== null && participantB !== null) {
                matches.push({
                    id: uuidv4(),
                    stageId,
                    round,
                    matchNumber: i + 1,
                    participantA,
                    participantB,
                    scoreA: 0,
                    scoreB: 0,
                    winner: null,
                    status: 'pending',
                    nextMatchId: null,
                    isBye: 0
                });
            }
        }
        
        // Rotate players (keep first player fixed)
        const last = players.pop();
        players.splice(1, 0, last);
    }
    
    return matches;
}

/**
 * POST /api/competitions/:id/stages/:stageId/bracket/generate
 * Generate a bracket for a matchmaking stage
 */
router.post('/:id/stages/:stageId/bracket/generate', (req, res) => {
    try {
        const db = req.db;
        const { id, stageId } = req.params;
        const { format = 'single_elimination' } = req.body;
        
        // Verify competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Verify stage exists and is a matchmaking stage
        const stage = db.prepare('SELECT * FROM stages WHERE id = ? AND competition_id = ?').get(stageId, id);
        if (!stage) {
            return res.status(404).json({ error: 'Stage not found' });
        }
        
        // Get all non-guest participants for this competition
        const participants = db.prepare(`
            SELECT id FROM users WHERE competition_id = ? AND is_guest = 0
        `).all(id);
        
        if (participants.length < 2) {
            return res.status(400).json({ error: 'Need at least 2 participants to generate a bracket' });
        }
        
        const participantIds = participants.map(p => p.id);
        
        // Delete existing matches for this stage
        db.prepare('DELETE FROM matches WHERE stage_id = ?').run(stageId);
        
        // Generate bracket based on format
        let matches;
        switch (format) {
            case 'round_robin':
                matches = generateRoundRobinBracket(participantIds, stageId);
                break;
            case 'single_elimination':
            default:
                matches = generateSingleEliminationBracket(participantIds, stageId);
                break;
        }
        
        // Insert matches into database
        const insertMatch = db.prepare(`
            INSERT INTO matches (
                id, stage_id, round, match_number, participant_a, participant_b,
                score_a, score_b, winner, status, next_match_id, is_bye
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        for (const match of matches) {
            insertMatch.run(
                match.id,
                match.stageId,
                match.round,
                match.matchNumber,
                match.participantA,
                match.participantB,
                match.scoreA,
                match.scoreB,
                match.winner,
                match.status,
                match.nextMatchId,
                match.isBye
            );
        }
        
        res.json({ matches });
    } catch (error) {
        console.error('Error generating bracket:', error);
        res.status(500).json({ error: 'Failed to generate bracket' });
    }
});

/**
 * GET /api/competitions/:id/stages/:stageId/bracket
 * Get bracket data for a stage
 */
router.get('/:id/stages/:stageId/bracket', (req, res) => {
    try {
        const db = req.db;
        const { id, stageId } = req.params;
        
        // Verify competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Get all matches for this stage
        const matchesRaw = db.prepare(`
            SELECT * FROM matches WHERE stage_id = ? ORDER BY round, match_number
        `).all(stageId);
        
        // Transform to camelCase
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
        
        // Get participants
        const participants = db.prepare(`
            SELECT id, nickname, is_guest as isGuest FROM users WHERE competition_id = ?
        `).all(id);
        
        res.json({ matches, participants });
    } catch (error) {
        console.error('Error fetching bracket:', error);
        res.status(500).json({ error: 'Failed to fetch bracket' });
    }
});

/**
 * POST /api/competitions/:id/matches/:matchId/result
 * Record a match result
 */
router.post('/:id/matches/:matchId/result', (req, res) => {
    try {
        const db = req.db;
        const { id, matchId } = req.params;
        const { scoreA, scoreB, winner } = req.body;
        
        // Verify competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Get the match
        const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
        if (!match) {
            return res.status(404).json({ error: 'Match not found' });
        }
        
        // Determine status - use client-provided status or default to 'completed'
        const status = req.body.status || 'completed';
        
        // Update match result
        db.prepare(`
            UPDATE matches 
            SET score_a = ?, score_b = ?, winner = ?, status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(scoreA, scoreB, winner, status, matchId);
        
        // Advance winner to next match if applicable
        if (match.next_match_id && winner && winner !== 'tie') {
            const nextMatch = db.prepare('SELECT * FROM matches WHERE id = ?').get(match.next_match_id);
            if (nextMatch) {
                // Determine if winner goes to participant_a or participant_b slot
                const sourceMatchNumber = match.match_number;
                const isParticipantA = sourceMatchNumber % 2 === 1;
                
                if (isParticipantA) {
                    db.prepare('UPDATE matches SET participant_a = ? WHERE id = ?').run(winner, match.next_match_id);
                } else {
                    db.prepare('UPDATE matches SET participant_b = ? WHERE id = ?').run(winner, match.next_match_id);
                }
                
                // If the next match is a bye, auto-complete it and advance the winner
                if (nextMatch.is_bye === 1) {
                    db.prepare(`
                        UPDATE matches 
                        SET winner = ?, status = 'completed', updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                    `).run(winner, match.next_match_id);
                    
                    // Recursively advance to the following round
                    if (nextMatch.next_match_id) {
                        const followingMatch = db.prepare('SELECT * FROM matches WHERE id = ?').get(nextMatch.next_match_id);
                        if (followingMatch) {
                            const nextMatchNumber = nextMatch.match_number;
                            const isNextParticipantA = nextMatchNumber % 2 === 1;
                            
                            if (isNextParticipantA) {
                                db.prepare('UPDATE matches SET participant_a = ? WHERE id = ?').run(winner, nextMatch.next_match_id);
                            } else {
                                db.prepare('UPDATE matches SET participant_b = ? WHERE id = ?').run(winner, nextMatch.next_match_id);
                            }
                        }
                    }
                }
            }
        }
        
        // Return updated match
        const updatedMatch = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId);
        res.json({
            id: updatedMatch.id,
            stageId: updatedMatch.stage_id,
            round: updatedMatch.round,
            matchNumber: updatedMatch.match_number,
            participantA: updatedMatch.participant_a,
            participantB: updatedMatch.participant_b,
            scoreA: updatedMatch.score_a,
            scoreB: updatedMatch.score_b,
            winner: updatedMatch.winner,
            status: updatedMatch.status,
            nextMatchId: updatedMatch.next_match_id,
            isBye: updatedMatch.is_bye === 1
        });
    } catch (error) {
        console.error('Error recording match result:', error);
        res.status(500).json({ error: 'Failed to record match result' });
    }
});

/**
 * DELETE /api/competitions/:id/stages/:stageId/bracket
 * Clear bracket for a stage
 */
router.delete('/:id/stages/:stageId/bracket', (req, res) => {
    try {
        const db = req.db;
        const { id, stageId } = req.params;
        
        // Verify competition exists
        const competition = db.prepare('SELECT * FROM competitions WHERE id = ?').get(id);
        if (!competition) {
            return res.status(404).json({ error: 'Competition not found' });
        }
        
        // Delete all matches for this stage
        db.prepare('DELETE FROM matches WHERE stage_id = ?').run(stageId);
        
        res.status(204).send();
    } catch (error) {
        console.error('Error clearing bracket:', error);
        res.status(500).json({ error: 'Failed to clear bracket' });
    }
});

export default router;
