import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import './Header.module.css';

/**
 * Header component for navigation and branding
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

    const handleMobileMenuToggle = () => {
        setMobileMenuOpen(!mobileMenuOpen);
    };

    const closeMobileMenu = () => {
        setMobileMenuOpen(false);
    };

    const isActive = (path) => location.pathname === path;

    return (
        <header className={`header ${className}`}>
            {/* Logo Section */}
            <div className="header__logo">
                <Link 
                    to="/" 
                    className="header__logo-link"
                    onClick={closeMobileMenu}
                >
                    <span className="header__logo-icon">🏆</span>
                    <span className="header__logo-text">{logo}</span>
                </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="header__nav header__nav--desktop">
                <Link
                    to="/"
                    className={`header__nav-item ${isActive('/') ? 'header__nav--active' : ''}`}
                    aria-current={isActive('/') ? 'page' : undefined}
                >
                    Create Competition
                </Link>
            </nav>

            {/* Mobile Menu Button */}
            <button 
                className={`header__mobile-toggle ${mobileMenuOpen ? 'header__mobile-toggle--open' : ''}`}
                onClick={handleMobileMenuToggle}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
            >
                <span className="header__mobile-toggle-line"></span>
                <span className="header__mobile-toggle-line"></span>
                <span className="header__mobile-toggle-line"></span>
            </button>

            {/* Mobile Navigation Menu */}
            {mobileMenuOpen && (
                <nav className="header__nav header__nav--mobile">
                    <Link
                        to="/"
                        className={`header__nav-item ${isActive('/') ? 'header__nav--active' : ''}`}
                        onClick={closeMobileMenu}
                    >
                        Create Competition
                    </Link>
                </nav>
            )}
        </header>
    );
};

Header.propTypes = {
    logo: PropTypes.string,
    className: PropTypes.string
};

export default Header;
