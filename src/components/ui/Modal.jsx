import React from 'react';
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

    const handleClose = (event, reason) => {
        if (!closeOnBackdropClick && reason === 'backdropClick') {
            return;
        }

        if (beforeClose && !beforeClose()) {
            return;
        }

        onClose();
    };

    return (
        <Dialog
            open={isOpen}
            onClose={handleClose}
            maxWidth={maxWidth}
            fullWidth
            fullScreen={fullscreen || fullScreen}
            className={className}
            aria-labelledby={title ? 'modal-title' : undefined}
            PaperProps={{
                sx: {
                    borderRadius: fullscreen ? 0 : 2,
                },
            }}
        >
            {title && (
                <DialogTitle
                    id="modal-title"
                    sx={{
                        pr: showCloseButton ? 6 : 3,
                        display: 'flex',
                        alignItems: 'center',
                    }}
                >
                    {title}
                    {showCloseButton && !fullscreen && (
                        <IconButton
                            aria-label="close"
                            onClick={handleClose}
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
    actions: PropTypes.node,
    divider: PropTypes.bool,
};

export default Modal;
