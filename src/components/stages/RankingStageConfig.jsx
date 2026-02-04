import React from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';

import Input from '@/components/ui/Input';
import {
    getRankingMethodLabel,
    getRankingMethodDescription,
    DEFAULT_RANKING_METHOD,
    calculateRankingScore
} from '@/types/stage';

/**
 * RankingStageConfig component
 * Configuration UI for ranking stages (points vs placement method)
 * @param {Object} props - Component props
 * @param {Object} props.config - Current ranking configuration
 * @param {Function} props.onChange - Change handler (newConfig) => void
 * @param {number} props.participantCount - Number of participants (for dynamic scoring)
 */
const RankingStageConfig = ({ config = {}, onChange }) => {
    const method = config.method || DEFAULT_RANKING_METHOD;
    const points = config.points || [];
    const expectedParticipantCount = config.expectedParticipantCount || 5;
    
    // Use expected participant count for preview, actual count will be used at calculation time
    const participantCount = expectedParticipantCount;

    const handleMethodChange = (newMethod) => {
        onChange({
            ...config,
            method: newMethod
        });
    };

    const handlePointsChange = (index, value) => {
        const numValue = parseInt(value, 10);
        if (isNaN(numValue) || numValue < 0) return;
        
        const newPoints = [...points];
        newPoints[index] = numValue;
        onChange({
            ...config,
            points: newPoints
        });
    };

    const addPointField = () => {
        const newPoints = [...points, 0];
        onChange({
            ...config,
            points: newPoints
        });
    };

    const removePointField = (index) => {
        const newPoints = points.filter((_, i) => i !== index);
        onChange({
            ...config,
            points: newPoints
        });
    };

    // Generate preview of scores for placements
    const getScorePreview = () => {
        const preview = [];
        const count = Math.min(participantCount, 5); // Show up to 5 placements
        for (let i = 1; i <= count; i++) {
            preview.push({
                placement: i,
                score: calculateRankingScore(i, method, { points, participantCount })
            });
        }
        return preview;
    };

    // Calculate step size for placement method
    const getStepSize = () => {
        if (participantCount <= 1) return 0;
        return 100 / (participantCount - 1);
    };

    return (
        <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle2" gutterBottom>
                Ranking Configuration
            </Typography>

            {/* Method Selector */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                    Scoring Method:
                </Typography>
                <Box
                    component="select"
                    value={method}
                    onChange={(e) => handleMethodChange(e.target.value)}
                    sx={{
                        width: '100%',
                        p: 1,
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                        '&:focus': {
                            outline: 'none',
                            borderColor: 'primary.main',
                        }
                    }}
                >
                    <option value="placement">
                        {getRankingMethodLabel('placement')}
                    </option>
                    <option value="points">
                        {getRankingMethodLabel('points')}
                    </option>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    {getRankingMethodDescription(method)}
                </Typography>
            </Box>

            {/* Placement Method Info */}
            {method === 'placement' && (
                <Box sx={{ mb: 3 }}>
                    <Box sx={{ mb: 2 }}>
                        <Input
                            name="expectedParticipantCount"
                            label="Expected Number of Participants"
                            type="number"
                            value={expectedParticipantCount.toString()}
                            onChange={(name, value) => {
                                const count = parseInt(value, 10);
                                if (!isNaN(count) && count >= 2 && count <= 100) {
                                    onChange({
                                        ...config,
                                        expectedParticipantCount: count
                                    });
                                }
                            }}
                            min="2"
                            max="100"
                            helperText="Used for score preview - actual scores will be calculated based on the real participant count"
                        />
                    </Box>
                    <Alert severity="info" sx={{ mb: 2 }}>
                        <Typography variant="body2">
                            Scores are calculated dynamically based on the number of participants:
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                            • 1st place = 100 points
                        </Typography>
                        <Typography variant="body2">
                            • Last place = 0 points
                        </Typography>
                        <Typography variant="body2">
                            • Step size = {getStepSize().toFixed(2)} points per placement
                        </Typography>
                        <Typography variant="caption" sx={{ mt: 1, display: 'block', opacity: 0.8 }}>
                            (Scores adjust automatically when participants join)
                        </Typography>
                    </Alert>
                </Box>
            )}

            {/* Points Method Config */}
            {method === 'points' && (
                <Box sx={{ mb: 3 }}>
                    <Typography variant="body2" gutterBottom>
                        Points per Placement:
                    </Typography>
                    {points.length === 0 ? (
                        <Typography variant="caption" color="text.secondary">
                            No points configured. Add points for each placement.
                        </Typography>
                    ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                            {points.map((point, index) => (
                                <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Typography variant="body2" sx={{ minWidth: 60 }}>
                                        {index + 1}{getOrdinalSuffix(index + 1)}:
                                    </Typography>
                                    <Input
                                        name={`points-${index}`}
                                        type="number"
                                        value={point.toString()}
                                        onChange={(name, value) => handlePointsChange(index, value)}
                                        min="0"
                                        placeholder="0"
                                    />
                                    <Box
                                        component="button"
                                        type="button"
                                        onClick={() => removePointField(index)}
                                        sx={{
                                            p: 0.5,
                                            border: 'none',
                                            bgcolor: 'transparent',
                                            cursor: 'pointer',
                                            color: 'error.main',
                                            fontSize: '1.2rem',
                                            lineHeight: 1,
                                        }}
                                    >
                                        ×
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    )}
                    <Box
                        component="button"
                        type="button"
                        onClick={addPointField}
                        sx={{
                            py: 0.5,
                            px: 2,
                            border: '1px dashed',
                            borderColor: 'primary.main',
                            borderRadius: 1,
                            bgcolor: 'transparent',
                            cursor: 'pointer',
                            color: 'primary.main',
                            fontSize: '0.875rem',
                        }}
                    >
                        + Add Placement
                    </Box>
                </Box>
            )}

            {/* Score Preview */}
            <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="body2" gutterBottom>
                    Score Preview (with {participantCount} participants):
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {getScorePreview().map(({ placement, score }) => (
                        <Chip
                            key={placement}
                            size="small"
                            label={`${placement}${getOrdinalSuffix(placement)}: ${score}`}
                            color={placement <= 3 ? 'primary' : 'default'}
                            variant={placement <= 3 ? 'filled' : 'outlined'}
                        />
                    ))}
                    {participantCount > 5 && (
                        <Chip
                            size="small"
                            label={`... (${participantCount - 5} more)`}
                            variant="outlined"
                        />
                    )}
                </Box>
            </Box>
        </Box>
    );
};

// Helper function for ordinal suffix
function getOrdinalSuffix(n) {
    const lastDigit = n % 10;
    const lastTwoDigits = n % 100;
    if (lastTwoDigits >= 11 && lastTwoDigits <= 13) return 'th';
    switch (lastDigit) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}

RankingStageConfig.propTypes = {
    config: PropTypes.shape({
        method: PropTypes.oneOf(['placement', 'points']),
        expectedParticipantCount: PropTypes.number,
        points: PropTypes.arrayOf(PropTypes.number)
    }),
    onChange: PropTypes.func.isRequired
};

export default RankingStageConfig;
