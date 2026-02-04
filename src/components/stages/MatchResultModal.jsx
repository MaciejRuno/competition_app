import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';

import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';

/**
 * MatchResultModal component
 * Modal for recording match results - simplified version
 * Click on a participant to give them a win
 * @param {Object} props - Component props
 * @param {boolean} props.isOpen - Whether modal is open
 * @param {Function} props.onClose - Close handler
 * @param {Object} props.match - Match object
 * @param {Array} props.participants - Array of participants
 * @param {Function} props.onSave - Save handler (matchData) => void
 * @param {number} props.bestOf - Best of N games
 */
const MatchResultModal = ({ 
    isOpen, 
    onClose, 
    match, 
    participants, 
    onSave,
    bestOf = 1
}) => {
    const [scores, setScores] = useState({ a: 0, b: 0 });

    // Reset state when match changes
    useEffect(() => {
        if (match) {
            setScores({ a: match.scoreA || 0, b: match.scoreB || 0 });
        }
    }, [match]);

    if (!match) return null;

    const participantA = participants.find(p => p.id === match.participantA);
    const participantB = participants.find(p => p.id === match.participantB);
    
    const participantAName = participantA?.nickname || participantA?.name || 'TBD';
    const participantBName = participantB?.nickname || participantB?.name || 'TBD';

    const winsNeeded = Math.ceil(bestOf / 2);

    const handleAddWin = (player) => {
        setScores(prev => {
            const newScores = { ...prev, [player]: prev[player] + 1 };
            // Check if match is complete
            if (newScores.a >= winsNeeded || newScores.b >= winsNeeded) {
                // Match complete - auto-save after a short delay
                const winner = newScores.a > newScores.b ? match.participantA : match.participantB;
                setTimeout(() => {
                    onSave({
                        matchId: match.id,
                        scoreA: newScores.a,
                        scoreB: newScores.b,
                        winner: winner,
                        status: 'completed'
                    });
                }, 300);
            }
            return newScores;
        });
    };

    const handleUndo = () => {
        setScores(prev => ({
            a: Math.max(0, prev.a - 1),
            b: Math.max(0, prev.b - 1)
        }));
    };

    const handleReset = () => {
        setScores({ a: 0, b: 0 });
    };

    // Check if match is complete
    const isComplete = scores.a >= winsNeeded || scores.b >= winsNeeded;
    const winner = isComplete ? (scores.a > scores.b ? match.participantA : match.participantB) : null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Record Match Result"
            size="medium"
        >
            <Box sx={{ minWidth: 320 }}>
                {/* Match Info */}
                <Box sx={{ mb: 3, textAlign: 'center' }}>
                    <Chip 
                        size="small" 
                        label={`Round ${match.round} • Match ${match.matchNumber}`}
                        color="primary"
                        variant="outlined"
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                        Best of {bestOf} - First to {winsNeeded} wins
                    </Typography>
                </Box>

                {/* Score Display */}
                <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    gap: 2,
                    mb: 3,
                    p: 3,
                    bgcolor: 'background.default',
                    borderRadius: 2
                }}>
                    {/* Player A Score */}
                    <Box sx={{ 
                        textAlign: 'center',
                        minWidth: 80
                    }}>
                        <Typography 
                            variant="h2" 
                            sx={{ 
                                fontWeight: 700,
                                color: scores.a >= winsNeeded ? 'success.main' : 'text.primary'
                            }}
                        >
                            {scores.a}
                        </Typography>
                    </Box>

                    {/* VS */}
                    <Typography variant="h6" color="text.secondary" sx={{ mx: 2 }}>
                        VS
                    </Typography>

                    {/* Player B Score */}
                    <Box sx={{ 
                        textAlign: 'center',
                        minWidth: 80
                    }}>
                        <Typography 
                            variant="h2" 
                            sx={{ 
                                fontWeight: 700,
                                color: scores.b >= winsNeeded ? 'success.main' : 'text.primary'
                            }}
                        >
                            {scores.b}
                        </Typography>
                    </Box>
                </Box>

                {/* Click to Win Buttons */}
                {!isComplete && (
                    <Box sx={{ mb: 3 }}>
                        <Typography variant="body2" textAlign="center" sx={{ mb: 2 }}>
                            Click a player to give them a win:
                        </Typography>
                        <Box sx={{ 
                            display: 'flex', 
                            gap: 2,
                            justifyContent: 'center'
                        }}>
                            <Button
                                variant="primary"
                                onClick={() => handleAddWin('a')}
                                sx={{ flex: 1, py: 1.5 }}
                            >
                                + {participantAName}
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => handleAddWin('b')}
                                sx={{ flex: 1, py: 1.5 }}
                            >
                                + {participantBName}
                            </Button>
                        </Box>
                    </Box>
                )}

                {/* Winner Display */}
                {isComplete && winner && (
                    <Box sx={{ 
                        mb: 3, 
                        p: 2, 
                        bgcolor: 'success.light', 
                        borderRadius: 2,
                        textAlign: 'center'
                    }}>
                        <Typography variant="body2" color="success.dark">
                            Winner
                        </Typography>
                        <Typography variant="h5" fontWeight={600} color="success.dark">
                            {winner === match.participantA ? participantAName : participantBName}
                        </Typography>
                        <Typography variant="caption" color="success.dark" sx={{ mt: 0.5, display: 'block' }}>
                            Final Score: {scores.a} - {scores.b}
                        </Typography>
                    </Box>
                )}

                {/* Actions */}
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                    {!isComplete && (
                        <>
                            <Button variant="outline" onClick={handleUndo} disabled={scores.a === 0 && scores.b === 0}>
                                Undo
                            </Button>
                            <Button variant="outline" onClick={handleReset}>
                                Reset
                            </Button>
                        </>
                    )}
                    <Button variant="outline" onClick={onClose}>
                        {isComplete ? 'Close' : 'Cancel'}
                    </Button>
                </Box>
            </Box>
        </Modal>
    );
};

MatchResultModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    match: PropTypes.shape({
        id: PropTypes.string.isRequired,
        round: PropTypes.number.isRequired,
        matchNumber: PropTypes.number.isRequired,
        participantA: PropTypes.string,
        participantB: PropTypes.string,
        scoreA: PropTypes.number,
        scoreB: PropTypes.number,
        winner: PropTypes.string
    }),
    participants: PropTypes.array.isRequired,
    onSave: PropTypes.func.isRequired,
    bestOf: PropTypes.number
};

export default MatchResultModal;
