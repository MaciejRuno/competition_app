import React from 'react';
import PropTypes from 'prop-types';
import Slider from '@mui/material/Slider';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import { styled } from '@mui/material/styles';

/**
 * Styled Slider with gradient based on value
 */
const StyledSlider = styled(Slider)(({ theme, value }) => {
    const numValue = Number(value) || 0;
    const isNegative = numValue < 0;
    const isPositive = numValue > 0;
    
    return {
        height: 8,
        '& .MuiSlider-track': {
            border: 'none',
            background: isNegative 
                ? `linear-gradient(to left, ${theme.palette.error.main}, ${theme.palette.error.light})`
                : isPositive 
                    ? `linear-gradient(to right, ${theme.palette.success.light}, ${theme.palette.success.main})`
                    : theme.palette.grey[400],
        },
        '& .MuiSlider-rail': {
            background: `linear-gradient(to right, 
                ${theme.palette.error.light} 0%, 
                ${theme.palette.grey[300]} 50%, 
                ${theme.palette.success.light} 100%)`,
            opacity: 0.5,
        },
        '& .MuiSlider-thumb': {
            backgroundColor: isNegative 
                ? theme.palette.error.main 
                : isPositive 
                    ? theme.palette.success.main 
                    : theme.palette.grey[600],
            '&:hover, &.Mui-focusVisible': {
                boxShadow: isNegative 
                    ? `0 0 0 8px ${theme.palette.error.main}20`
                    : isPositive 
                        ? `0 0 0 8px ${theme.palette.success.main}20`
                        : `0 0 0 8px ${theme.palette.grey[600]}20`,
            },
        },
        '& .MuiSlider-mark': {
            backgroundColor: theme.palette.grey[400],
            width: 2,
            height: 2,
        },
        '& .MuiSlider-markActive': {
            backgroundColor: 'transparent',
        },
    };
});

/**
 * WeightSlider component
 * Bidirectional slider for selecting stage weights (-100 to +100)
 * Visual center at 0, green gradient for positive, red for negative
 * @param {Object} props - Component props
 * @param {number} props.value - Current weight value
 * @param {Function} props.onChange - Change handler (value) => void
 * @param {number} props.min - Minimum value (default: -100)
 * @param {number} props.max - Maximum value (default: 100)
 * @param {number} props.step - Step size (default: 1)
 * @param {string} props.label - Optional label
 * @param {boolean} props.disabled - Disabled state
 */
const WeightSlider = ({
    value = 0,
    onChange,
    min = -100,
    max = 100,
    step = 1,
    label = 'Weight',
    disabled = false,
}) => {
    const handleChange = (event, newValue) => {
        if (onChange) {
            onChange(newValue);
        }
    };
    
    // Determine color and icon based on value
    const getChipProps = () => {
        if (value > 0) {
            return {
                color: 'success',
                icon: <AddCircleOutlineIcon />,
                label: `+${value}`,
            };
        } else if (value < 0) {
            return {
                color: 'error',
                icon: <RemoveCircleOutlineIcon />,
                label: `${value}`,
            };
        } else {
            return {
                color: 'default',
                icon: null,
                label: '0',
            };
        }
    };
    
    const chipProps = getChipProps();
    
    // Generate marks at -100, -50, 0, 50, 100
    const marks = [
        { value: min, label: min.toString() },
        { value: min / 2, label: (min / 2).toString() },
        { value: 0, label: '0' },
        { value: max / 2, label: (max / 2).toString() },
        { value: max, label: max.toString() },
    ];
    
    return (
        <Box sx={{ width: '100%', px: 1 }}>
            {label && (
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, gap: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                        {label}
                    </Typography>
                    <Chip
                        size="small"
                        color={chipProps.color}
                        icon={chipProps.icon}
                        label={chipProps.label}
                        sx={{ fontWeight: 600 }}
                    />
                </Box>
            )}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                    <StyledSlider
                        value={value}
                        onChange={handleChange}
                        min={min}
                        max={max}
                        step={step}
                        disabled={disabled}
                        marks={marks}
                        valueLabelDisplay="auto"
                        valueLabelFormat={(val) => val > 0 ? `+${val}` : val}
                    />
                </Box>
                {!label && (
                    <Chip
                        size="small"
                        color={chipProps.color}
                        icon={chipProps.icon}
                        label={chipProps.label}
                        sx={{ fontWeight: 600, minWidth: 60 }}
                    />
                )}
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                <Typography variant="caption" color="error.main">
                    Penalty
                </Typography>
                <Typography variant="caption" color="text.secondary">
                    Neutral
                </Typography>
                <Typography variant="caption" color="success.main">
                    Bonus
                </Typography>
            </Box>
        </Box>
    );
};

WeightSlider.propTypes = {
    value: PropTypes.number,
    onChange: PropTypes.func.isRequired,
    min: PropTypes.number,
    max: PropTypes.number,
    step: PropTypes.number,
    label: PropTypes.string,
    disabled: PropTypes.bool,
};

export default WeightSlider;
