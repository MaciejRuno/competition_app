import React from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';

import {
    getTournamentFormatLabel,
    getTournamentFormatDescription,
    getTournamentFormatIcon,
    DEFAULT_TOURNAMENT_FORMAT
} from '@/types/stage';

/**
 * MatchmakingStageConfig component
 * Configuration UI for matchmaking stages (tournament format, best of)
 * @param {Object} props - Component props
 * @param {Object} props.config - Current matchmaking configuration
 * @param {Function} props.onChange - Change handler (newConfig) => void
 */
const MatchmakingStageConfig = ({ config = {}, onChange }) => {
    const format = config.format || DEFAULT_TOURNAMENT_FORMAT;
    const bestOf = config.bestOf || 1;

    const handleFormatChange = (newFormat) => {
        onChange({
            ...config,
            format: newFormat
        });
    };

    const handleBestOfChange = (value) => {
        const numValue = parseInt(value, 10);
        if (isNaN(numValue) || numValue < 1) return;
        // Ensure odd numbers only (1, 3, 5, 7)
        const oddValue = numValue % 2 === 0 ? numValue + 1 : numValue;
        onChange({
            ...config,
            bestOf: Math.min(oddValue, 7) // Max best of 7
        });
    };

    // Get description of the format
    const getFormatDetails = () => {
        switch (format) {
            case 'single_elimination':
                return {
                    title: 'Single Elimination',
                    description: 'Players are eliminated after one loss.',
                    features: [
                        'Fast tournament format',
                        'Best for large groups',
                        'Upsets are impactful'
                    ]
                };
            case 'double_elimination':
                return {
                    title: 'Double Elimination',
                    description: 'Players need to lose twice to be eliminated.',
                    features: [
                        'More forgiving format',
                        'Winners and losers brackets',
                        'Longer tournament duration'
                    ]
                };
            case 'round_robin':
                return {
                    title: 'Round Robin',
                    description: 'Everyone plays against everyone else.',
                    features: [
                        'Fair and comprehensive',
                        'Best for small groups (≤8)',
                        'Takes more time to complete'
                    ]
                };
            default:
                return { title: '', description: '', features: [] };
        }
    };

    const formatDetails = getFormatDetails();

    return (
        <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
            <Typography variant="subtitle2" gutterBottom>
                Tournament Configuration
            </Typography>

            {/* Format Selector */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                    Tournament Format:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {['single_elimination', 'double_elimination', 'round_robin'].map((fmt) => (
                        <Chip
                            key={fmt}
                            icon={<span>{getTournamentFormatIcon(fmt)}</span>}
                            label={getTournamentFormatLabel(fmt)}
                            onClick={() => handleFormatChange(fmt)}
                            color={format === fmt ? 'primary' : 'default'}
                            variant={format === fmt ? 'filled' : 'outlined'}
                            sx={{ cursor: 'pointer' }}
                        />
                    ))}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    {getTournamentFormatDescription(format)}
                </Typography>
            </Box>

            {/* Format Details */}
            <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="body2" fontWeight={500}>
                    {formatDetails.title}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                    {formatDetails.description}
                </Typography>
                <Box component="ul" sx={{ mt: 0.5, mb: 0, pl: 2 }}>
                    {formatDetails.features.map((feature, idx) => (
                        <Typography component="li" variant="caption" key={idx}>
                            {feature}
                        </Typography>
                    ))}
                </Box>
            </Alert>

            {/* Best Of Selector */}
            <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                    Match Length - Best Of:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    {[1, 3, 5, 7].map((num) => (
                        <Chip
                            key={num}
                            label={`${num} ${num === 1 ? 'game' : 'games'}`}
                            onClick={() => handleBestOfChange(num)}
                            color={bestOf === num ? 'primary' : 'default'}
                            variant={bestOf === num ? 'filled' : 'outlined'}
                            sx={{ cursor: 'pointer' }}
                        />
                    ))}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    {bestOf === 1 
                        ? 'Single game matches - fastest' 
                        : `First to win ${Math.ceil(bestOf / 2)} games wins the match`}
                </Typography>
            </Box>

            {/* Summary */}
            <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="body2" gutterBottom>
                    Configuration Summary:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip 
                        size="small" 
                        icon={<span>{getTournamentFormatIcon(format)}</span>}
                        label={getTournamentFormatLabel(format)} 
                    />
                    <Chip 
                        size="small" 
                        label={`Best of ${bestOf}`} 
                    />
                </Box>
            </Box>
        </Box>
    );
};

MatchmakingStageConfig.propTypes = {
    config: PropTypes.shape({
        format: PropTypes.oneOf(['single_elimination', 'double_elimination', 'round_robin']),
        bestOf: PropTypes.number
    }),
    onChange: PropTypes.func.isRequired
};

export default MatchmakingStageConfig;
