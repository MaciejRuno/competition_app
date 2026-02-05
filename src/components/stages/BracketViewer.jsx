import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';

import { getRoundName, getTournamentFormatLabel } from '@/types/stage';

/**
 * Get participant name by ID
 * @param {string} id - Participant ID
 * @param {Array} participants - Array of participant objects
 * @returns {string} Participant name or placeholder
 */
const getParticipantName = (id, participants) => {
    if (!id) return 'TBD';
    const participant = participants.find(p => p.id === id);
    return participant?.nickname || participant?.name || 'Unknown';
};

/**
 * Check if participant is a guest
 * @param {string} id - Participant ID
 * @param {Array} participants - Array of participant objects
 * @returns {boolean} Whether participant is a guest
 */
const isParticipantGuest = (id, participants) => {
    if (!id) return false;
    const participant = participants.find(p => p.id === id);
    return participant?.isGuest || false;
};

/**
 * Check if a match has both participants determined (not TBD)
 * @param {Object} match - Match object
 * @returns {boolean} Whether both participants are determined
 */
const hasBothParticipants = (match) => {
    return !!match.participantA && !!match.participantB;
};

/**
 * MatchCard component - displays a single match
 */
const MatchCard = ({ match, participants, onClick, canEdit, onParticipantClick, isLocked = false }) => {
    const participantAName = getParticipantName(match.participantA, participants);
    const participantBName = getParticipantName(match.participantB, participants);
    const isAGuest = isParticipantGuest(match.participantA, participants);
    const isBGuest = isParticipantGuest(match.participantB, participants);
    
    const isCompleted = match.status === 'completed';
    const isPending = match.status === 'pending';
    const isInProgress = match.status === 'in_progress';
    const isEditable = isPending || isInProgress;
    const isBye = match.isBye;
    const hasParticipants = hasBothParticipants(match);
    
    // Determine winner for styling
    const winnerA = isCompleted && match.winner === match.participantA;
    const winnerB = isCompleted && match.winner === match.participantB;
    const isTie = isCompleted && match.winner === 'tie';

    // Match is clickable only if:
    // - User can edit
    // - Match is editable (pending or in_progress)
    // - Not a bye
    // - Has both participants determined (not TBD)
    // - Round is not locked (previous round complete)
    const isClickable = canEdit && isEditable && !isBye && hasParticipants && !isLocked;

    // Handle clicking on a participant (for quick win recording)
    const handleParticipantClick = (e, participant) => {
        e.stopPropagation();
        if (isClickable && onParticipantClick) {
            onParticipantClick(match, participant);
        }
    };
    
    // Get tooltip text based on match state
    const getTooltipText = () => {
        if (isBye) return 'Bye - automatic advancement';
        if (isLocked) return 'Locked - previous round not complete';
        if (!hasParticipants) return 'Waiting for participants';
        if (canEdit && isEditable) return 'Click match or player to record result';
        return '';
    };

    return (
        <Tooltip 
            title={getTooltipText()}
            arrow
            disableHoverListener={!getTooltipText()}
        >
            <Box
                onClick={() => isClickable && onClick?.(match)}
                sx={{
                    minWidth: 160,
                    bgcolor: 'background.paper',
                    borderRadius: 1,
                    border: 1,
                    borderColor: isBye ? 'success.light' : (isCompleted ? 'success.main' : 'divider'),
                    overflow: 'hidden',
                    cursor: canEdit && isEditable && !isBye ? 'pointer' : 'default',
                    opacity: isEditable && !isBye ? 0.9 : 1,
                    transition: 'all 0.2s',
                    '&:hover': canEdit && isEditable && !isBye ? {
                        borderColor: 'primary.main',
                        boxShadow: 1
                    } : {}
                }}
            >
                {/* Match Header */}
                <Box sx={{
                    px: 1,
                    py: 0.5,
                    bgcolor: isBye ? 'success.light' : (isCompleted ? 'success.light' : 'action.hover'),
                    borderBottom: 1,
                    borderColor: 'divider',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <Typography variant="caption" fontWeight={500}>
                        {isBye ? 'Bye' : `Match ${match.matchNumber}`}
                    </Typography>
                    {isCompleted && !isBye && (
                        <Chip size="small" label="Done" color="success" sx={{ height: 16, fontSize: '0.6rem' }} />
                    )}
                </Box>
                
                {/* Participant A */}
                <Box 
                    onClick={(e) => handleParticipantClick(e, 'A')}
                    sx={{
                        px: 1.5,
                        py: 1,
                        borderBottom: 1,
                        borderColor: 'divider',
                        bgcolor: winnerA ? 'success.light' : (isTie ? 'warning.light' : 'transparent'),
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: canEdit && isEditable && !isBye ? 'pointer' : 'default',
                        '&:hover': canEdit && isEditable && !isBye ? {
                            bgcolor: 'action.hover'
                        } : {}
                    }}
                >
                    <Typography 
                        variant="body2" 
                        fontWeight={winnerA ? 600 : 400}
                        sx={{ 
                            opacity: (!match.participantA || (isBye && !match.participantA)) ? 0.5 : 1,
                            fontStyle: isAGuest ? 'italic' : 'normal'
                        }}
                    >
                        {participantAName}
                        {isAGuest && (
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                                (Guest)
                            </Typography>
                        )}
                        {isClickable && (
                            <Typography component="span" variant="caption" color="primary" sx={{ ml: 0.5 }}>
                                (+)
                            </Typography>
                        )}
                    </Typography>
                    {(isCompleted || isEditable) && (
                        <Typography variant="body2" fontWeight={600}>
                            {match.scoreA}
                        </Typography>
                    )}
                </Box>
                
                {/* Participant B */}
                <Box 
                    onClick={(e) => handleParticipantClick(e, 'B')}
                    sx={{
                        px: 1.5,
                        py: 1,
                        bgcolor: winnerB ? 'success.light' : (isTie ? 'warning.light' : 'transparent'),
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: canEdit && isEditable && !isBye ? 'pointer' : 'default',
                        '&:hover': canEdit && isEditable && !isBye ? {
                            bgcolor: 'action.hover'
                        } : {}
                    }}
                >
                    <Typography 
                        variant="body2" 
                        fontWeight={winnerB ? 600 : 400}
                        sx={{ 
                            opacity: (!match.participantB || (isBye && !match.participantB)) ? 0.5 : 1,
                            fontStyle: isBGuest ? 'italic' : 'normal'
                        }}
                    >
                        {participantBName}
                        {isBGuest && (
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                                (Guest)
                            </Typography>
                        )}
                        {isClickable && (
                            <Typography component="span" variant="caption" color="primary" sx={{ ml: 0.5 }}>
                                (+)
                            </Typography>
                        )}
                    </Typography>
                    {(isCompleted || isEditable) && (
                        <Typography variant="body2" fontWeight={600}>
                            {match.scoreB}
                        </Typography>
                    )}
                </Box>
            </Box>
        </Tooltip>
    );
};

MatchCard.propTypes = {
    match: PropTypes.object.isRequired,
    participants: PropTypes.array.isRequired,
    onClick: PropTypes.func,
    canEdit: PropTypes.bool,
    onParticipantClick: PropTypes.func,
    isLocked: PropTypes.bool
};

/**
 * Check if a round is locked (previous round not complete)
 * @param {number} round - Current round number
 * @param {Array} allMatches - All matches in the bracket
 * @returns {boolean} Whether the round is locked
 */
const isRoundLocked = (round, allMatches) => {
    if (round <= 1) return false; // First round is never locked
    
    const prevRoundMatches = allMatches.filter(m => m.round === round - 1);
    if (prevRoundMatches.length === 0) return false;
    
    // Round is locked if any match in previous round is not completed and not a bye
    return prevRoundMatches.some(m => m.status !== 'completed' && !m.isBye);
};

/**
 * Single Elimination Bracket View
 */
const SingleEliminationBracket = ({ matches, participants, onMatchClick, canEdit, onParticipantClick }) => {
    // Group matches by round
    const rounds = useMemo(() => {
        const grouped = {};
        matches.forEach(match => {
            if (!grouped[match.round]) {
                grouped[match.round] = [];
            }
            grouped[match.round].push(match);
        });
        
        // Sort matches within each round by matchNumber
        Object.keys(grouped).forEach(round => {
            grouped[round].sort((a, b) => a.matchNumber - b.matchNumber);
        });
        
        return grouped;
    }, [matches]);

    const roundNumbers = Object.keys(rounds).map(Number).sort((a, b) => a - b);
    const totalRounds = roundNumbers.length;

    if (matches.length === 0) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">
                    No bracket generated yet. Add participants to generate the bracket.
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ overflowX: 'auto', pb: 2 }}>
            <Box sx={{ display: 'flex', gap: 4, minWidth: 'fit-content', p: 2 }}>
                {roundNumbers.map((round) => (
                    <Box key={round} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <Typography 
                            variant="subtitle2" 
                            textAlign="center"
                            sx={{ mb: 1, color: 'text.secondary' }}
                        >
                            {getRoundName(round, totalRounds)}
                        </Typography>
                        <Box 
                            sx={{ 
                                display: 'flex', 
                                flexDirection: 'column', 
                                gap: 2,
                                justifyContent: 'center',
                                flex: 1
                            }}
                        >
                            {rounds[round].map(match => (
                                <MatchCard
                                    key={match.id}
                                    match={match}
                                    participants={participants}
                                    onClick={onMatchClick}
                                    canEdit={canEdit}
                                    onParticipantClick={onParticipantClick}
                                    isLocked={isRoundLocked(round, matches)}
                                />
                            ))}
                        </Box>
                    </Box>
                ))}
            </Box>
        </Box>
    );
};

/**
 * Round Robin Bracket View
 */
const RoundRobinBracket = ({ matches, participants, onMatchClick, canEdit, onParticipantClick }) => {
    // Group matches by round
    const rounds = useMemo(() => {
        const grouped = {};
        matches.forEach(match => {
            if (!grouped[match.round]) {
                grouped[match.round] = [];
            }
            grouped[match.round].push(match);
        });
        return grouped;
    }, [matches]);

    const roundNumbers = Object.keys(rounds).map(Number).sort((a, b) => a - b);

    // Calculate standings
    const standings = useMemo(() => {
        const stats = {};
        participants.forEach(p => {
            if (!p.isGuest) {
                stats[p.id] = { 
                    id: p.id, 
                    name: p.nickname || p.name, 
                    wins: 0, 
                    losses: 0, 
                    ties: 0,
                    pointsFor: 0,
                    pointsAgainst: 0
                };
            }
        });

        matches.filter(m => m.status === 'completed' && !m.isBye).forEach(match => {
            if (stats[match.participantA]) {
                stats[match.participantA].pointsFor += match.scoreA;
                stats[match.participantA].pointsAgainst += match.scoreB;
                if (match.winner === match.participantA) stats[match.participantA].wins++;
                else if (match.winner === match.participantB) stats[match.participantA].losses++;
                else if (match.winner === 'tie') stats[match.participantA].ties++;
            }
            if (stats[match.participantB]) {
                stats[match.participantB].pointsFor += match.scoreB;
                stats[match.participantB].pointsAgainst += match.scoreA;
                if (match.winner === match.participantB) stats[match.participantB].wins++;
                else if (match.winner === match.participantA) stats[match.participantB].losses++;
                else if (match.winner === 'tie') stats[match.participantB].ties++;
            }
        });

        return Object.values(stats).sort((a, b) => {
            // Sort by wins, then by point differential
            if (b.wins !== a.wins) return b.wins - a.wins;
            const aDiff = a.pointsFor - a.pointsAgainst;
            const bDiff = b.pointsFor - b.pointsAgainst;
            return bDiff - aDiff;
        });
    }, [matches, participants]);

    if (matches.length === 0) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">
                    No matches generated yet. Add participants to generate the schedule.
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Standings Table */}
            {standings.length > 0 && (
                <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                        Current Standings
                    </Typography>
                    <Box sx={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'auto 1fr repeat(4, auto)',
                        gap: 1,
                        alignItems: 'center',
                        fontSize: '0.875rem'
                    }}>
                        <Box sx={{ fontWeight: 600, px: 1 }}>#</Box>
                        <Box sx={{ fontWeight: 600 }}>Player</Box>
                        <Box sx={{ fontWeight: 600, textAlign: 'center' }}>W</Box>
                        <Box sx={{ fontWeight: 600, textAlign: 'center' }}>L</Box>
                        <Box sx={{ fontWeight: 600, textAlign: 'center' }}>T</Box>
                        <Box sx={{ fontWeight: 600, textAlign: 'center' }}>Pts</Box>
                        
                        {standings.map((s, idx) => (
                            <React.Fragment key={s.id}>
                                <Box sx={{ px: 1 }}>{idx + 1}</Box>
                                <Box>{s.name}</Box>
                                <Box sx={{ textAlign: 'center' }}>{s.wins}</Box>
                                <Box sx={{ textAlign: 'center' }}>{s.losses}</Box>
                                <Box sx={{ textAlign: 'center' }}>{s.ties}</Box>
                                <Box sx={{ textAlign: 'center' }}>{s.pointsFor}:{s.pointsAgainst}</Box>
                            </React.Fragment>
                        ))}
                    </Box>
                </Box>
            )}

            {/* Matches by Round */}
            <Box>
                <Typography variant="subtitle2" gutterBottom>
                    Match Schedule
                </Typography>
                {roundNumbers.map(round => (
                    <Box key={round} sx={{ mb: 3 }}>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            Round {round}
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                            {rounds[round].map(match => (
                                <MatchCard
                                    key={match.id}
                                    match={match}
                                    participants={participants}
                                    onClick={onMatchClick}
                                    canEdit={canEdit}
                                    onParticipantClick={onParticipantClick}
                                    isLocked={false}
                                />
                            ))}
                        </Box>
                    </Box>
                ))}
            </Box>
        </Box>
    );
};

/**
 * Main BracketViewer component
 * Displays tournament bracket based on format
 */
const BracketViewer = ({ 
    matches, 
    participants, 
    format = 'single_elimination',
    onMatchClick,
    canEdit = false,
    onParticipantClick
}) => {
    if (!matches || matches.length === 0) {
        return (
            <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
                <Typography variant="body2">
                    No bracket generated yet.
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="subtitle2">
                    Tournament Bracket
                </Typography>
                <Chip 
                    size="small" 
                    label={getTournamentFormatLabel(format)} 
                    variant="outlined" 
                />
            </Box>
            
            {format === 'round_robin' ? (
                <RoundRobinBracket
                    matches={matches}
                    participants={participants}
                    onMatchClick={onMatchClick}
                    canEdit={canEdit}
                    onParticipantClick={onParticipantClick}
                />
            ) : (
                <SingleEliminationBracket
                    matches={matches}
                    participants={participants}
                    onMatchClick={onMatchClick}
                    canEdit={canEdit}
                    onParticipantClick={onParticipantClick}
                />
            )}
        </Box>
    );
};

BracketViewer.propTypes = {
    matches: PropTypes.array.isRequired,
    participants: PropTypes.array.isRequired,
    format: PropTypes.oneOf(['single_elimination', 'double_elimination', 'round_robin']),
    onMatchClick: PropTypes.func,
    canEdit: PropTypes.bool,
    onParticipantClick: PropTypes.func
};

export default BracketViewer;
