import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import Chip from '@mui/material/Chip';


import AuthModal from '@/components/auth/AuthModal';
import AuthService from '@/services/authService';

/**
 * Header component for navigation and branding
 * Uses MUI AppBar as the underlying component
 * @param {Object} props - Component props
 * @param {string} props.logo - Logo text or URL
 * @param {string} props.className - Additional CSS classes
 */
const Header = ({
    logo = 'Scoring App',
    className = ''
}) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [authMode, setAuthMode] = useState('login');
    const [currentUser, setCurrentUser] = useState(() => AuthService.getCurrentUser());
    const location = useLocation();

    const handleMobileMenuToggle = () => {
        setMobileMenuOpen(prev => !prev);
    };

    const handleMobileMenuClose = () => {
        setMobileMenuOpen(false);
    };

    const isActive = (path) => location.pathname === path;

    const handleLoginClick = () => {
        setAuthMode('login');
        setAuthModalOpen(true);
    };

    const handleRegisterClick = () => {
        setAuthMode('register');
        setAuthModalOpen(true);
    };

    const handleAuthModalClose = (success) => {
        setAuthModalOpen(false);
        if (success) {
            setCurrentUser(AuthService.getCurrentUser());
        }
    };

    const handleLogout = () => {
        AuthService.logout();
        setCurrentUser(null);
    };

    const navLinks = [
        { path: '/', label: 'Create Competition' },
    ];

    return (
        <>
            <AppBar 
                position="static" 
                className={className}
                elevation={1}
            >
                <Toolbar>
                    {/* Logo Section */}
                    <EmojiEventsIcon sx={{ mr: 1 }} />
                    <Typography
                        variant="h6"
                        component={Link}
                        to="/"
                        sx={{
                            flexGrow: 1,
                            textDecoration: 'none',
                            color: 'inherit',
                            display: 'flex',
                            alignItems: 'center',
                        }}
                    >
                        {logo}
                    </Typography>

                    {/* Desktop Navigation */}
                    <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1, alignItems: 'center' }}>
                        {navLinks.map((link) => (
                            <Button
                                key={link.path}
                                component={Link}
                                to={link.path}
                                color="inherit"
                                className={isActive(link.path) ? 'header__nav--active' : ''}
                                sx={{
                                    fontWeight: isActive(link.path) ? 600 : 400,
                                    borderBottom: isActive(link.path) ? 2 : 0,
                                    borderRadius: 0,
                                    borderColor: 'currentColor',
                                }}
                            >
                                {link.label}
                            </Button>
                        ))}

                        {/* Auth Buttons / User Info */}
                        {currentUser ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 2 }}>
                                <Chip
                                    icon={<PersonIcon />}
                                    label={currentUser.nickname}
                                    color="primary"
                                    variant="outlined"
                                    size="small"
                                    sx={{ color: 'inherit', borderColor: 'rgba(255,255,255,0.5)' }}
                                />
                                <Button
                                    color="inherit"
                                    onClick={handleLogout}
                                    size="small"
                                    startIcon={<LogoutIcon />}
                                    sx={{ minWidth: 'auto' }}
                                >
                                    Logout
                                </Button>
                            </Box>
                        ) : (
                            <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
                                <Button
                                    color="inherit"
                                    onClick={handleLoginClick}
                                    size="small"
                                >
                                    Login
                                </Button>
                                <Button
                                    color="inherit"
                                    onClick={handleRegisterClick}
                                    size="small"
                                    variant="outlined"
                                    sx={{ borderColor: 'rgba(255,255,255,0.5)' }}
                                >
                                    Register
                                </Button>
                            </Box>
                        )}
                    </Box>

                    {/* Mobile Menu Button */}
                    <IconButton
                        color="inherit"
                        aria-label="Toggle navigation menu"
                        aria-expanded={mobileMenuOpen}
                        edge="end"
                        onClick={handleMobileMenuToggle}
                        sx={{ display: { sm: 'none' } }}
                    >
                        {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
                    </IconButton>
                </Toolbar>

                {/* Mobile Navigation Drawer */}
                <Drawer
                    anchor="right"
                    open={mobileMenuOpen}
                    onClose={handleMobileMenuClose}
                    sx={{ display: { sm: 'none' } }}
                >
                    <Box
                        sx={{ width: 250 }}
                        role="presentation"
                    >
                        <List>
                            {navLinks.map((link) => (
                                <ListItem key={link.path} disablePadding>
                                    <ListItemButton
                                        component={Link}
                                        to={link.path}
                                        onClick={handleMobileMenuClose}
                                        selected={isActive(link.path)}
                                    >
                                        <ListItemText primary={link.label} />
                                    </ListItemButton>
                                </ListItem>
                            ))}
                            
                            <ListItem sx={{ mt: 2, borderTop: 1, borderColor: 'divider' }}>
                                <ListItemText 
                                    primary="Account" 
                                    primaryTypographyProps={{ variant: 'caption', color: 'text.secondary' }}
                                />
                            </ListItem>
                            
                            {currentUser ? (
                                <>
                                    <ListItem disablePadding>
                                        <ListItemButton disabled>
                                            <PersonIcon fontSize="small" sx={{ mr: 1 }} />
                                            <ListItemText primary={currentUser.nickname} />
                                        </ListItemButton>
                                    </ListItem>
                                    <ListItem disablePadding>
                                        <ListItemButton onClick={() => { handleLogout(); handleMobileMenuClose(); }}>
                                            <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                                            <ListItemText primary="Logout" />
                                        </ListItemButton>
                                    </ListItem>
                                </>
                            ) : (
                                <>
                                    <ListItem disablePadding>
                                        <ListItemButton onClick={() => { handleLoginClick(); handleMobileMenuClose(); }}>
                                            <ListItemText primary="Login" />
                                        </ListItemButton>
                                    </ListItem>
                                    <ListItem disablePadding>
                                        <ListItemButton onClick={() => { handleRegisterClick(); handleMobileMenuClose(); }}>
                                            <ListItemText primary="Register" />
                                        </ListItemButton>
                                    </ListItem>
                                </>
                            )}
                        </List>
                    </Box>
                </Drawer>
            </AppBar>

            {/* Auth Modal */}
            <AuthModal
                open={authModalOpen}
                onClose={handleAuthModalClose}
                initialMode={authMode}
            />
        </>
    );
};

Header.propTypes = {
    logo: PropTypes.string,
    className: PropTypes.string
};

export default Header;
