import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';

import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import AuthService from '@/services/authService';

/**
 * AuthModal - Login/Register modal component
 * Allows users to register to reserve nicknames or login to use their reserved nickname
 */
const AuthModal = ({ open, onClose, initialMode = 'login', prefillNickname = '' }) => {
    const [mode, setMode] = useState(initialMode);
    const [nickname, setNickname] = useState(prefillNickname);
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // Reset form when modal opens
    useEffect(() => {
        if (open) {
            setMode(initialMode);
            setNickname(prefillNickname);
            setPassword('');
            setConfirmPassword('');
            setEmail('');
            setError('');
            setSuccess('');
        }
    }, [open, initialMode, prefillNickname]);

    const handleModeChange = (event, newMode) => {
        setMode(newMode);
        setError('');
        setSuccess('');
    };

    const validateForm = () => {
        if (!nickname.trim()) {
            setError('Nickname is required');
            return false;
        }
        if (nickname.trim().length < 2) {
            setError('Nickname must be at least 2 characters');
            return false;
        }
        if (nickname.trim().length > 30) {
            setError('Nickname must be less than 30 characters');
            return false;
        }
        if (!password) {
            setError('Password is required');
            return false;
        }
        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return false;
        }
        if (mode === 'register' && password !== confirmPassword) {
            setError('Passwords do not match');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setIsLoading(true);
        setError('');
        setSuccess('');

        try {
            if (mode === 'register') {
                await AuthService.register(
                    nickname.trim(),
                    password,
                    email.trim() || null
                );
                setSuccess('Registration successful! You can now use your reserved nickname.');
                
                // Close modal after a short delay
                setTimeout(() => {
                    onClose(true); // true indicates successful auth
                }, 1500);
            } else {
                await AuthService.login(nickname.trim(), password);
                setSuccess('Login successful!');
                
                // Close modal immediately on login
                setTimeout(() => {
                    onClose(true);
                }, 500);
            }
        } catch (err) {
            const message = err.message || 'An error occurred';
            
            // Provide user-friendly error messages
            if (message.includes('already registered')) {
                setError('This nickname is already registered. Please try logging in instead.');
            } else if (message.includes('Invalid')) {
                setError('Invalid nickname or password. Please try again.');
            } else {
                setError(message);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSubmit();
        }
    };

    return (
        <Modal
            isOpen={open}
            onClose={() => onClose(false)}
            title={mode === 'login' ? 'Login' : 'Register'}
            size="small"
        >
            <Box sx={{ width: '100%' }}>
                <Tabs
                    value={mode}
                    onChange={handleModeChange}
                    variant="fullWidth"
                    sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
                >
                    <Tab label="Login" value="login" />
                    <Tab label="Register" value="register" />
                </Tabs>

                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    {mode === 'login' 
                        ? 'Login to use your reserved nickname in competitions.'
                        : 'Register to reserve your nickname. Unregistered users can still join competitions but cannot use reserved nicknames.'}
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                {success && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        {success}
                    </Alert>
                )}

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Input
                        name="nickname"
                        label="Nickname"
                        placeholder="Enter your nickname"
                        value={nickname}
                        onChange={(name, value) => setNickname(value)}
                        onKeyDown={handleKeyDown}
                        required
                        autoFocus
                    />

                    {mode === 'register' && (
                        <Input
                            name="email"
                            label="Email (Optional)"
                            placeholder="Enter your email"
                            type="email"
                            value={email}
                            onChange={(name, value) => setEmail(value)}
                            onKeyDown={handleKeyDown}
                        />
                    )}

                    <Input
                        name="password"
                        label="Password"
                        placeholder="Enter your password"
                        type="password"
                        value={password}
                        onChange={(name, value) => setPassword(value)}
                        onKeyDown={handleKeyDown}
                        required
                    />

                    {mode === 'register' && (
                        <Input
                            name="confirmPassword"
                            label="Confirm Password"
                            placeholder="Confirm your password"
                            type="password"
                            value={confirmPassword}
                            onChange={(name, value) => setConfirmPassword(value)}
                            onKeyDown={handleKeyDown}
                            required
                        />
                    )}

                    <Box sx={{ mt: 2, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                        <Button
                            variant="outline"
                            onClick={() => onClose(false)}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleSubmit}
                            loading={isLoading}
                        >
                            {mode === 'login' ? 'Login' : 'Register'}
                        </Button>
                    </Box>
                </Box>

                <Typography variant="caption" color="text.secondary" sx={{ mt: 3, display: 'block', textAlign: 'center' }}>
                    {mode === 'login' ? (
                        <>Don&apos;t have an account? <Link href="#" onClick={(e) => { e.preventDefault(); setMode('register'); }}>Register</Link></>
                    ) : (
                        <>Already have an account? <Link href="#" onClick={(e) => { e.preventDefault(); setMode('login'); }}>Login</Link></>
                    )}
                </Typography>
            </Box>
        </Modal>
    );
};

export default AuthModal;
