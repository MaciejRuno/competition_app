import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import './Modal.module.css';

/**
 * Modal component with animation and accessibility support
 * @param {Object} props - Component props
 * @param {boolean} props.isOpen - Modal open state
 * @param {string} props.title - Modal title
 * @param {React.ReactNode} props.children - Modal content
 * @param {Function} props.onClose - Close handler
 * @param {string} props.size - Modal size (default: 'medium')
 * @param {boolean} props.closeOnBackdropClick - Close on backdrop click (default: true)
 * @param {boolean} props.closeOnEscape - Close on ESC key (default: true)
 * @param {boolean} props.showCloseButton - Show close button (default: true)
 * @param {string} props.className - Additional CSS classes
 * @param {Function} props.beforeClose - Callback before closing
 * @param {boolean} props.fullscreen - Fullscreen modal (default: false)
 */
const Modal = ({
    isOpen = false,
    title = '',
    children = null,
    onClose = () => {},
    size = 'medium',
    closeOnBackdropClick = true,
    closeOnEscape = true,
    showCloseButton = true,
    className = '',
    beforeClose = null,
    fullscreen = false
}) => {
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsAnimating(true);
            document.body.style.overflow = 'hidden';
        } else {
            setIsAnimating(false);
            const timer = setTimeout(() => {
                document.body.style.overflow = '';
            }, 300);
            return () => clearTimeout(timer);
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleBackdropClick = (e) => {
        if (closeOnBackdropClick && e.target === e.currentTarget) {
            handleClose();
        }
    };

    const handleClose = () => {
        if (beforeClose && !beforeClose()) {
            return;
        }
        setIsAnimating(false);
        onClose();
    };

    useEffect(() => {
        if (isOpen && closeOnEscape) {
            const handleKeyDown = (e) => {
                if (e.key === 'Escape') {
                    handleClose();
                }
            };
            document.addEventListener('keydown', handleKeyDown);
            return () => {
                document.removeEventListener('keydown', handleKeyDown);
            };
        }
    }, [isOpen, closeOnEscape]);

    if (!isOpen) return null;

    const modalClasses = `modal ${className}`.trim();
    const animationClasses = isAnimating ? 'modal--visible' : 'modal--hidden';
    const sizeClasses = `modal--${size}`;
    const fullscreenClasses = fullscreen ? 'modal--fullscreen' : '';

    return (
        <div 
            className={`${modalClasses} ${animationClasses} ${sizeClasses} ${fullscreenClasses}`.trim()}
            onClick={handleBackdropClick}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
        >
            <div 
                className="modal__backdrop"
                role="presentation"
                aria-hidden="true"
            />
            <div className="modal__content">
                {showCloseButton && !fullscreen && (
                    <button 
                        className="modal__close"
                        onClick={handleClose}
                        aria-label="Close modal"
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                )}
                {title && (
                    <h2 
                        id="modal-title"
                        className="modal__title"
                    >
                        {title}
                    </h2>
                )}
                <div className="modal__body">
                    {children}
                </div>
            </div>
        </div>
    );
};

Modal.propTypes = {
    isOpen: PropTypes.bool,
    title: PropTypes.string,
    children: PropTypes.node,
    onClose: PropTypes.func.isRequired,
    size: PropTypes.oneOf(['small', 'medium', 'large', 'xlarge']),
    closeOnBackdropClick: PropTypes.bool,
    closeOnEscape: PropTypes.bool,
    showCloseButton: PropTypes.bool,
    className: PropTypes.string,
    beforeClose: PropTypes.func,
    fullscreen: PropTypes.bool
};

export default Modal;