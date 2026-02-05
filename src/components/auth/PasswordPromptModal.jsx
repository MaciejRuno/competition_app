import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';

import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

/**
 * PasswordPromptModal - Modal to prompt for password when joining with reserved nickname
 */
const PasswordPromptModal = ({ open, onClose, onSubmit, nickname }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async () => {
        if (!password) {
            setError('Password is required');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            await onSubmit(password);
            setPassword('');
        } catch (err) {
            const message = err.message || 'Invalid password';
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSubmit();
        }
    };

    const handleClose = () => {
        setPassword('');
        setError('');
        onClose();
    };

    return (
        <Modal
            isOpen={open}
            onClose={handleClose}
            title="Reserved Nickname"
            size="small"
        >
            <Box sx={{ width: '100%' }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    The nickname <strong>&quot;{nickname}&quot;</strong> is reserved. 
                    Please enter the password to use this nickname.
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Input
                        name="password"
                        label="Password"
                        placeholder="Enter password"
                        type="password"
                        value={password}
                        onChange={(name, value) => setPassword(value)}
                        onKeyDown={handleKeyDown}
                        required
                        autoFocus
                    />

                    <Box sx={{ mt: 2, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                        <Button
                            variant="outline"
                            onClick={handleClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            loading={isLoading}
                        >
                            Join
                        </Button>
                    </Box>
                </Box>

                <Typography variant="caption" color="text.secondary" sx={{ mt: 3, display: 'block', textAlign: 'center' }}>
                    This nickname is reserved. <Link href="/" onClick={(e) => { e.preventDefault(); handleClose(); }}>Use a different nickname</Link>
                </Typography>
            </Box>
        </Modal>
    );
};

export default PasswordPromptModal;
