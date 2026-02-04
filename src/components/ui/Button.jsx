import React from 'react';
import PropTypes from 'prop-types';
import MuiButton from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';

/**
 * Button component with multiple variants and states
 * Uses MUI Button as the underlying component
 * @param {Object} props - Component props
 * @param {string} props.children - Button content
 * @param {string} props.variant - Button style variant (default: 'primary')
 * @param {boolean} props.disabled - Disabled state (default: false)
 * @param {boolean} props.loading - Loading state (default: false)
 * @param {Function} props.onClick - Click handler
 * @param {string} props.type - Native button type (default: 'button')
 * @param {string} props.className - Additional CSS classes
 * @param {React.ReactNode} props.icon - Icon element to display
 * @param {string} props.size - Button size (small, medium, large)
 * @param {string} props.color - Button color (primary, secondary, error, warning, success, info)
 */
const Button = ({
    children,
    variant = 'primary',
    disabled = false,
    loading = false,
    onClick,
    type = 'button',
    className = '',
    icon = null,
    size = 'medium',
    color = 'primary'
}) => {
    // Map custom variants to MUI variants and colors
    const variantMap = {
        primary: { variant: 'contained', color: 'primary' },
        secondary: { variant: 'contained', color: 'secondary' },
        outline: { variant: 'outlined', color: 'primary' },
        danger: { variant: 'contained', color: 'error' },
        text: { variant: 'text', color: 'primary' },
    };

    const muiConfig = variantMap[variant] || variantMap.primary;
    const finalColor = color !== 'primary' ? color : muiConfig.color;

    // Build className with BEM style classes for testing
    const classes = ['btn', `btn--${variant}`];
    if (disabled) classes.push('btn--disabled');
    if (loading) classes.push('btn--loading');
    if (className) classes.push(className);
    const finalClassName = classes.join(' ');

    const handleClick = (e) => {
        if (!disabled && !loading && onClick) {
            onClick(e);
        }
    };

    return (
        <MuiButton
            type={type}
            variant={muiConfig.variant}
            color={finalColor}
            disabled={disabled || loading}
            onClick={handleClick}
            size={size}
            className={finalClassName}
            startIcon={icon && !loading ? icon : null}
            aria-label={loading ? 'Loading...' : typeof children === 'string' ? children : undefined}
            sx={{
                position: 'relative',
                minWidth: loading ? '100px' : undefined,
            }}
        >
            {loading && (
                <Box
                    sx={{
                        position: 'absolute',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <CircularProgress size={20} color="inherit" />
                </Box>
            )}
            <Box
                sx={{
                    visibility: loading ? 'hidden' : 'visible',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                }}
            >
                {children}
            </Box>
        </MuiButton>
    );
};

Button.propTypes = {
    children: PropTypes.node.isRequired,
    variant: PropTypes.oneOf(['primary', 'secondary', 'outline', 'danger', 'text']),
    disabled: PropTypes.bool,
    loading: PropTypes.bool,
    onClick: PropTypes.func,
    type: PropTypes.oneOf(['button', 'submit', 'reset']),
    className: PropTypes.string,
    icon: PropTypes.node,
    size: PropTypes.oneOf(['small', 'medium', 'large']),
    color: PropTypes.oneOf(['primary', 'secondary', 'error', 'warning', 'success', 'info']),
};

export default Button;
