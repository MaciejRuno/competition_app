import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';

import { getPlacementMedal, getOrdinalSuffix } from '@/types/stage';

/**
 * RankingInput component
 * Drag-to-rank or placement entry component for ranking stages
 * @param {Object} props - Component props
 * @param {string[]} props.participantIds - Array of participant IDs in ranking order
 * @param {Object[]} props.participants - Array of participant objects with id and nickname
 * @param {Function} props.onChange - Change handler (orderedParticipantIds) => void
 * @param {boolean} props.disabled - Disabled state
 * @param {boolean} props.readOnly - Read-only state (for non-creators)
 */
const RankingInput = ({ 
    participantIds = [], 
    participants = [], 
    onChange, 
    disabled = false,
    readOnly = false 
}) => {
    // Initialize orderedIds from participantIds or all participants
    const getInitialOrderedIds = () => {
        if (participantIds && participantIds.length > 0) {
            return participantIds;
        } else if (participants && participants.length > 0) {
            return participants.map(p => p.id);
        }
        return [];
    };
    
    const [orderedIds, setOrderedIds] = useState(getInitialOrderedIds);
    const [draggedIndex, setDraggedIndex] = useState(null);

    // Update orderedIds when participantIds prop changes
    useEffect(() => {
        if (participantIds && participantIds.length > 0) {
            setOrderedIds(participantIds);
        }
    }, [participantIds]);

    // Get participant by ID
    const getParticipant = (id) => {
        return participants.find(p => p.id === id) || { id, nickname: 'Unknown' };
    };

    // Handle drag start
    const handleDragStart = (index) => {
        if (disabled || readOnly) return;
        setDraggedIndex(index);
    };

    // Handle drag over
    const handleDragOver = (e, index) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === index) return;

        // Reorder items
        const newOrderedIds = [...orderedIds];
        const [removed] = newOrderedIds.splice(draggedIndex, 1);
        newOrderedIds.splice(index, 0, removed);

        setDraggedIndex(index);
        setOrderedIds(newOrderedIds);
        
        if (onChange) {
            onChange(newOrderedIds);
        }
    };

    // Handle drag end
    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    // Move item up
    const moveUp = (index) => {
        if (index === 0 || disabled || readOnly) return;
        
        const newOrderedIds = [...orderedIds];
        [newOrderedIds[index - 1], newOrderedIds[index]] = [newOrderedIds[index], newOrderedIds[index - 1]];
        
        setOrderedIds(newOrderedIds);
        
        if (onChange) {
            onChange(newOrderedIds);
        }
    };

    // Move item down
    const moveDown = (index) => {
        if (index === orderedIds.length - 1 || disabled || readOnly) return;
        
        const newOrderedIds = [...orderedIds];
        [newOrderedIds[index], newOrderedIds[index + 1]] = [newOrderedIds[index + 1], newOrderedIds[index]];
        
        setOrderedIds(newOrderedIds);
        
        if (onChange) {
            onChange(newOrderedIds);
        }
    };

    if (participants.length === 0) {
        return (
            <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
                <Typography variant="body2">
                    No participants to rank
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ width: '100%' }}>
            {/* Header */}
            <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                mb: 2, 
                p: 1, 
                bgcolor: 'background.default',
                borderRadius: 1 
            }}>
                <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                    Rank
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ flex: 3 }}>
                    Participant
                </Typography>
                {!readOnly && (
                    <Typography variant="body2" color="text.secondary" sx={{ width: 80, textAlign: 'center' }}>
                        Move
                    </Typography>
                )}
            </Box>

            {/* Ranking List */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {orderedIds.map((id, index) => {
                    const participant = getParticipant(id);
                    const placement = index + 1;
                    
                    return (
                        <Box
                            key={id}
                            draggable={!disabled && !readOnly}
                            onDragStart={() => handleDragStart(index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDragEnd={handleDragEnd}
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                p: 1.5,
                                bgcolor: draggedIndex === index ? 'action.hover' : 'background.paper',
                                border: 1,
                                borderColor: draggedIndex === index ? 'primary.main' : 'divider',
                                borderRadius: 1,
                                cursor: disabled || readOnly ? 'default' : 'move',
                                transition: 'all 0.2s',
                                '&:hover': {
                                    bgcolor: disabled || readOnly ? 'background.paper' : 'action.hover',
                                }
                            }}
                        >
                            {/* Placement Badge */}
                            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                                <Chip
                                    size="small"
                                    icon={
                                        <span style={{ fontSize: '1rem' }}>
                                            {getPlacementMedal(placement)}
                                        </span>
                                    }
                                    label={getOrdinalSuffix(placement)}
                                    color={placement <= 3 ? 'primary' : 'default'}
                                    variant={placement <= 3 ? 'filled' : 'outlined'}
                                />
                            </Box>

                            {/* Participant Name */}
                            <Box sx={{ flex: 3 }}>
                                <Typography variant="body1" fontWeight={500}>
                                    {participant.nickname || participant.name || 'Unknown'}
                                </Typography>
                            </Box>

                            {/* Move Controls (only when not read-only) */}
                            {!readOnly && (
                                <Box sx={{ 
                                    width: 80, 
                                    display: 'flex', 
                                    justifyContent: 'center',
                                    gap: 0.5 
                                }}>
                                    <Box
                                        component="button"
                                        type="button"
                                        onClick={() => moveUp(index)}
                                        disabled={index === 0 || disabled}
                                        sx={{
                                            p: 0.5,
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            borderRadius: 0.5,
                                            bgcolor: 'background.paper',
                                            cursor: index === 0 || disabled ? 'not-allowed' : 'pointer',
                                            opacity: index === 0 || disabled ? 0.5 : 1,
                                            fontSize: '0.875rem',
                                            lineHeight: 1,
                                        }}
                                    >
                                        ↑
                                    </Box>
                                    <Box
                                        component="button"
                                        type="button"
                                        onClick={() => moveDown(index)}
                                        disabled={index === orderedIds.length - 1 || disabled}
                                        sx={{
                                            p: 0.5,
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            borderRadius: 0.5,
                                            bgcolor: 'background.paper',
                                            cursor: index === orderedIds.length - 1 || disabled ? 'not-allowed' : 'pointer',
                                            opacity: index === orderedIds.length - 1 || disabled ? 0.5 : 1,
                                            fontSize: '0.875rem',
                                            lineHeight: 1,
                                        }}
                                    >
                                        ↓
                                    </Box>
                                </Box>
                            )}
                        </Box>
                    );
                })}
            </Box>

            {/* Instructions */}
            {!readOnly && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
                    Drag participants to reorder or use arrow buttons to move them up/down.
                    1st place gets the highest score.
                </Typography>
            )}
        </Box>
    );
};

RankingInput.propTypes = {
    participantIds: PropTypes.arrayOf(PropTypes.string),
    participants: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        nickname: PropTypes.string,
        name: PropTypes.string
    })),
    onChange: PropTypes.func,
    disabled: PropTypes.bool,
    readOnly: PropTypes.bool
};

export default RankingInput;
