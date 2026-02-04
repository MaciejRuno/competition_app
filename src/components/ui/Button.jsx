import React from 'react';
import PropTypes from 'prop-types';
import './Button.module.css';

/**
 * Button component with multiple variants and states
 * @param {Object} props - Component props
 * @param {string} props.children - Button content
 * @param {string} props.variant - Button style variant (default: 'primary')
 * @param {boolean} props.disabled - Disabled state (default: false)
 * @param {boolean} props.loading - Loading state (default: false)
 * @param {Function} props.onClick - Click handler
 * @param {string} props.type - Native button type (default: 'button')
 * @param {string} props.className - Additional CSS classes
 * @param {React.ReactNode} props.icon - Icon element to display
 */
const Button = ({
    children,
    variant = 'primary',
    disabled = false,
    loading = false,
    onClick,
    type = 'button',
    className = '',
    icon = null
}) => {
    const baseClasses = 'btn';
    const variantClasses = `btn--${variant}`;
    const sizeClasses = 'btn--medium';
    const disabledClasses = disabled || loading ? 'btn--disabled' : '';
    const loadingClasses = loading ? 'btn--loading' : '';

    const handleClick = (e) => {
        if (!disabled && !loading && onClick) {
            onClick(e);
        }
    };

    return (
        <button
            type={type}
            className={`${baseClasses} ${variantClasses} ${sizeClasses} ${disabledClasses} ${loadingClasses} ${className}`.trim()}
            disabled={disabled || loading}
            onClick={handleClick}
            aria-label={loading ? 'Loading...' : typeof children === 'string' ? children : icon ? 'Button' : undefined}
        >
            {loading && (
                <span className="btn__spinner" aria-hidden="true"></span>
            )}
            {icon && (
                <span className="btn__icon" aria-hidden="true">
                    {icon}
                </span>
            )}
            {children}
        </button>
    );
};

Button.propTypes = {
    children: PropTypes.node.isRequired,
    variant: PropTypes.oneOf(['primary', 'secondary', 'outline', 'danger']),
    disabled: PropTypes.bool,
    loading: PropTypes.bool,
    onClick: PropTypes.func,
    type: PropTypes.oneOf(['button', 'submit', 'reset']),
    className: PropTypes.string,
    icon: PropTypes.node
};

export default Button;