import React, { useState, useEffect, useId } from 'react';
import PropTypes from 'prop-types';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';

/**
 * Input component with label, validation, and state management
 * Uses MUI TextField as the underlying component
 * @param {Object} props - Component props
 * @param {string} props.name - Input name attribute
 * @param {string} props.defaultValue - Default input value
 * @param {string} props.placeholder - Input placeholder text
 * @param {string} props.type - Input type (default: 'text')
 * @param {string} props.label - Input label text
 * @param {boolean} props.required - Mark as required (default: false)
 * @param {boolean} props.disabled - Disabled state (default: false)
 * @param {boolean} props.showError - Show error message (default: false)
 * @param {string} props.errorMessage - Error message text
 * @param {Function} props.onChange - Change handler
 * @param {Function} props.onBlur - Blur handler
 * @param {Function} props.onFocus - Focus handler
 * @param {string} props.className - Additional CSS classes for the input element
 * @param {React.ReactNode} props.icon - Left icon element
 * @param {React.ReactNode} props.iconRight - Right icon element
 * @param {number} props.min - Minimum value
 * @param {number} props.max - Maximum value
 * @param {string} props.pattern - Input pattern validation
 * @param {number} props.step - Input step attribute
 * @param {boolean} props.fullWidth - Whether the input should take full width (default: true)
 * @param {string} props.helperText - Helper text to display below input
 * @param {string} props.value - Controlled input value
 * @param {boolean} props.multiline - Enable multiline input (textarea)
 * @param {number} props.rows - Number of rows for multiline input
 * @param {number} props.maxRows - Maximum rows for multiline input
 */
const Input = ({
    name = '',
    defaultValue = '',
    placeholder = '',
    type = 'text',
    label = '',
    required = false,
    disabled = false,
    showError = false,
    errorMessage = '',
    onChange = null,
    onBlur = null,
    onFocus = null,
    className = '',
    icon = null,
    iconRight = null,
    min = null,
    max = null,
    pattern = null,
    step = null,
    fullWidth = true,
    helperText = '',
    value: controlledValue,
    multiline = false,
    rows = 1,
    maxRows = 4,
    readOnly = false,
}) => {
    const [internalValue, setInternalValue] = useState(defaultValue);
    const [isFocused, setIsFocused] = useState(false);
    const [isInvalid, setIsInvalid] = useState(false);
    const inputId = useId();

    const isControlled = controlledValue !== undefined;
    const value = isControlled ? controlledValue : internalValue;

    useEffect(() => {
        if (!isControlled) {
            setInternalValue(defaultValue);
        }
    }, [defaultValue, isControlled]);

    const handleChange = (e) => {
        const newValue = e.target.value;
        
        if (!isControlled) {
            setInternalValue(newValue);
        }

        if (onChange) {
            onChange(e.target.name, newValue, e.target);
        }

        // Validate if show error is enabled
        if (showError && pattern) {
            const patternRegex = new RegExp(pattern);
            setIsInvalid(!patternRegex.test(newValue));
        }
    };

    const handleBlur = (e) => {
        setIsFocused(false);

        if (onBlur) {
            onBlur(e.target.name, value, e.target);
        }

        if (showError && pattern) {
            const patternRegex = new RegExp(pattern);
            setIsInvalid(!patternRegex.test(value));
        }
    };

    const handleFocus = (e) => {
        setIsFocused(true);

        if (onFocus) {
            onFocus(e.target.name, value, e.target);
        }
    };

    // Build input props (HTML attributes on the input element itself)
    const inputProps = { className: `input__field ${className}`.trim() };
    if (min !== null) inputProps.min = min;
    if (max !== null) inputProps.max = max;
    if (step !== null) inputProps.step = step;
    if (pattern) inputProps.pattern = pattern;
    if (readOnly) inputProps.readOnly = true;

    const displayError = showError && (isInvalid || errorMessage);

    return (
        <TextField
            id={inputId}
            name={name}
            type={type}
            value={value}
            placeholder={placeholder}
            label={label || undefined}
            required={required}
            disabled={disabled}
            onChange={handleChange}
            onBlur={handleBlur}
            onFocus={handleFocus}
            fullWidth={fullWidth}
            error={displayError}
            helperText={displayError ? errorMessage : helperText}
            className="input-wrapper"
            multiline={multiline}
            rows={multiline ? rows : undefined}
            maxRows={multiline ? maxRows : undefined}
            inputProps={inputProps}
            InputProps={{
                startAdornment: icon ? (
                    <InputAdornment position="start">
                        {typeof icon === 'string' ? icon : icon}
                    </InputAdornment>
                ) : undefined,
                endAdornment: iconRight ? (
                    <InputAdornment position="end">
                        {typeof iconRight === 'string' ? (
                            iconRight
                        ) : (
                            <IconButton edge="end" size="small">
                                {iconRight}
                            </IconButton>
                        )}
                    </InputAdornment>
                ) : undefined,
            }}
            InputLabelProps={{
                className: required ? 'input__label--required' : undefined,
            }}
            variant="outlined"
            size="medium"
        />
    );
};

Input.propTypes = {
    name: PropTypes.string.isRequired,
    defaultValue: PropTypes.string,
    placeholder: PropTypes.string,
    type: PropTypes.string,
    label: PropTypes.string,
    required: PropTypes.bool,
    disabled: PropTypes.bool,
    showError: PropTypes.bool,
    errorMessage: PropTypes.string,
    onChange: PropTypes.func,
    onBlur: PropTypes.func,
    onFocus: PropTypes.func,
    className: PropTypes.string,
    icon: PropTypes.node,
    iconRight: PropTypes.node,
    min: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    max: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    pattern: PropTypes.string,
    step: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    fullWidth: PropTypes.bool,
    helperText: PropTypes.string,
    value: PropTypes.string,
    multiline: PropTypes.bool,
    rows: PropTypes.number,
    maxRows: PropTypes.number,
    readOnly: PropTypes.bool,
};

export default Input;
