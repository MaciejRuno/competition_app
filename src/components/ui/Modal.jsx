import React, { useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';

/**
 * Modal component with animation and accessibility support
 * Uses MUI Dialog as the underlying component
 * @param {Object} props - Component props
 * @param {boolean} props.isOpen - Modal open state
 * @param {string} props.title - Modal title
 * @param {React.ReactNode} props.children - Modal content
 * @param {Function} props.onClose - Close handler
 * @param {string} props.size - Modal size (default: 'medium')
 * @param {boolean} props.closeOnBackdropClick - Close on backdrop click (default: true)
 * @param {boolean} props.showCloseButton - Show close button (default: true)
 * @param {string} props.className - Additional CSS classes
 * @param {Function} props.beforeClose - Callback before closing
 * @param {boolean} props.fullscreen - Fullscreen modal (default: false)
 * @param {boolean} props.closeOnEscape - Close on Escape key (default: true)
 * @param {React.ReactNode} props.actions - Footer actions/buttons
 * @param {boolean} props.divider - Show divider between title and content
 */
const Modal = ({
    isOpen = false,
    title = '',
    children = null,
    onClose = () => {},
    size = 'medium',
    closeOnBackdropClick = true,
    showCloseButton = true,
    className = '',
    beforeClose = null,
    fullscreen = false,
    closeOnEscape = true,
    actions = null,
    divider = false,
}) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

    // Map size to MUI maxWidth
    const sizeMap = {
        small: 'xs',
        medium: 'sm',
        large: 'md',
        xlarge: 'lg',
    };

    const maxWidth = sizeMap[size] || 'sm';

    // Build className with BEM style classes
    const classes = ['modal'];
    if (size) classes.push(`modal--${size}`);
    if (fullscreen) classes.push('modal--fullscreen');
    if (className) classes.push(className);
    const finalClassName = classes.join(' ');

    const executeClose = useCallback(() => {
        if (beforeClose) {
            const shouldClose = beforeClose();
            if (!shouldClose) {
                return;
            }
        }
        onClose();
    }, [beforeClose, onClose]);

    const handleClose = useCallback((event, reason) => {
        if (!closeOnBackdropClick && reason === 'backdropClick') {
            return;
        }
        executeClose();
    }, [closeOnBackdropClick, executeClose]);

    // Handle Escape key
    useEffect(() => {
        if (!isOpen || !closeOnEscape) return;

        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                executeClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, closeOnEscape, executeClose]);

    // Determine if close button should be shown
    const shouldShowCloseButton = showCloseButton && !fullscreen;

    return (
        <Dialog
            open={isOpen}
            onClose={handleClose}
            maxWidth={maxWidth}
            fullWidth
            fullScreen={fullscreen || fullScreen}
            className={finalClassName}
            aria-modal="true"
            aria-labelledby={title ? 'modal-title' : undefined}
            PaperProps={{
                className: finalClassName,
                sx: {
                    borderRadius: fullscreen ? 0 : 2,
                },
                // Handle click on the Paper element for testing
                onClick: (e) => {
                    // If clicking the Paper itself (not its children), close
                    if (e.target === e.currentTarget && closeOnBackdropClick) {
                        executeClose();
                    }
                },
            }}
        >
            {(title || shouldShowCloseButton) && (
                <DialogTitle
                    id={title ? 'modal-title' : undefined}
                    sx={{
                        pr: shouldShowCloseButton ? 6 : 3,
                        display: 'flex',
                        alignItems: 'center',
                        minHeight: 48,
                    }}
                >
                    {title}
                    {shouldShowCloseButton && (
                        <IconButton
                            aria-label="Close modal"
                            onClick={executeClose}
                            sx={{
                                position: 'absolute',
                                right: 8,
                                top: 8,
                                color: (theme) => theme.palette.grey[500],
                            }}
                        >
                            <CloseIcon />
                        </IconButton>
                    )}
                </DialogTitle>
            )}
            <DialogContent dividers={divider}>
                {children}
            </DialogContent>
            {actions && (
                <DialogActions>
                    {actions}
                </DialogActions>
            )}
        </Dialog>
    );
};

Modal.propTypes = {
    isOpen: PropTypes.bool,
    title: PropTypes.string,
    children: PropTypes.node,
    onClose: PropTypes.func.isRequired,
    size: PropTypes.oneOf(['small', 'medium', 'large', 'xlarge']),
    closeOnBackdropClick: PropTypes.bool,
    showCloseButton: PropTypes.bool,
    className: PropTypes.string,
    beforeClose: PropTypes.func,
    fullscreen: PropTypes.bool,
    closeOnEscape: PropTypes.bool,
    actions: PropTypes.node,
    divider: PropTypes.bool,
};

export default Modal;
