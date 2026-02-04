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
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const handleMobileMenuToggle = () => {
        setMobileMenuOpen(!mobileMenuOpen);
    };

    const handleMobileMenuClose = () => {
        setMobileMenuOpen(false);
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
                        </List>
                    </Box>
                </Drawer>
            </Toolbar>
        </AppBar>
    );
};

Header.propTypes = {
    logo: PropTypes.string,
    className: PropTypes.string
};

export default Header;
