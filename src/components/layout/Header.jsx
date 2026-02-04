import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Box from '@mui/material/Box';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';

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
    const [mobileMenuAnchor, setMobileMenuAnchor] = useState(null);
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const handleMobileMenuOpen = (event) => {
        setMobileMenuAnchor(event.currentTarget);
    };

    const handleMobileMenuClose = () => {
        setMobileMenuAnchor(null);
    };

    const isActive = (path) => location.pathname === path;

    const navLinks = [
        { path: '/', label: 'Create Competition' },
    ];

    return (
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
                <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1 }}>
                    {navLinks.map((link) => (
                        <Button
                            key={link.path}
                            component={Link}
                            to={link.path}
                            color="inherit"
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
                </Box>

                {/* Mobile Menu Button */}
                <IconButton
                    color="inherit"
                    aria-label="open menu"
                    edge="end"
                    onClick={handleMobileMenuOpen}
                    sx={{ display: { sm: 'none' } }}
                >
                    <MenuIcon />
                </IconButton>

                {/* Mobile Navigation Menu */}
                <Menu
                    anchorEl={mobileMenuAnchor}
                    open={Boolean(mobileMenuAnchor)}
                    onClose={handleMobileMenuClose}
                    anchorOrigin={{
                        vertical: 'bottom',
                        horizontal: 'right',
                    }}
                    transformOrigin={{
                        vertical: 'top',
                        horizontal: 'right',
                    }}
                    sx={{ display: { sm: 'none' } }}
                >
                    {navLinks.map((link) => (
                        <MenuItem
                            key={link.path}
                            component={Link}
                            to={link.path}
                            onClick={handleMobileMenuClose}
                            selected={isActive(link.path)}
                        >
                            {link.label}
                        </MenuItem>
                    ))}
                </Menu>
            </Toolbar>
        </AppBar>
    );
};

Header.propTypes = {
    logo: PropTypes.string,
    className: PropTypes.string
};

export default Header;
