import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import './Input.module.css';

/**
 * Input component with label, validation, and state management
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
 * @param {Function} props.onSubmit - Submit handler (for form inputs)
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.icon - Left icon element
 * @param {string} props.iconRight - Right icon element
 * @param {number} props.min - Minimum value
 * @param {number} props.max - Maximum value
 * @param {string} props.pattern - Input pattern validation
 * @param {number} props.step - Input step attribute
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
    onSubmit = null,
    className = '',
    icon = null,
    iconRight = null,
    min = null,
    max = null,
    pattern = null,
    step = null
}) => {
    const [value, setValue] = useState(defaultValue);
    const [isFocused, setIsFocused] = useState(false);
    const [isInvalid, setIsInvalid] = useState(false);

    useEffect(() => {
        setValue(defaultValue);
    }, [defaultValue]);

    const handleChange = (e) => {
        const newValue = e.target.value;
        setValue(newValue);

        if (onChange) {
            onChange(e.target.name, newValue, e.target);
        }

        // Validate if show error is enabled
        if (showError && pattern && new RegExp(pattern).test(newValue)) {
            setIsInvalid(false);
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

    const handleSubmit = (e) => {
        e.preventDefault();
        if (onSubmit) {
            onSubmit();
        }
    };

    const inputClasses = `input ${className}`.trim();
    const isDisabled = disabled || false;
    const isValid = !showError || !isInvalid;
    const wrapperClasses = `input__wrapper input__wrapper--${isValid ? 'valid' : 'invalid'}`;

    return (
        <div className={wrapperClasses}>
            {label && (
                <label 
                    htmlFor={name} 
                    className={`input__label ${required ? 'input__label--required' : ''}`}
                >
                    {label}
                </label>
            )}
            <div className="input__container">
                {icon && (
                    <span className="input__icon input__icon--left" aria-hidden="true">
                        {icon}
                    </span>
                )}
                <input
                    name={name}
                    type={type}
                    value={value}
                    placeholder={placeholder}
                    defaultValue={defaultValue}
                    required={required}
                    disabled={isDisabled}
                    className="input__field"
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onFocus={handleFocus}
                    min={min}
                    max={max}
                    pattern={pattern}
                    step={step}
                    aria-invalid={showError && isInvalid ? 'true' : 'false'}
                    aria-describedby={`${name}-error`}
                />
                {iconRight && (
                    <span className="input__icon input__icon--right" aria-hidden="true">
                        {iconRight}
                    </span>
                )}
            </div>
            {showError && errorMessage && (
                <p className="input__error" id={`${name}-error`}>
                    {errorMessage}
                </p>
            )}
        </div>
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
    onSubmit: PropTypes.func,
    className: PropTypes.string,
    icon: PropTypes.node,
    iconRight: PropTypes.node,
    min: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    max: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    pattern: PropTypes.string,
    step: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};

export default Input;