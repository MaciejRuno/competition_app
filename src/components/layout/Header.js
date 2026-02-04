import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import './Header.module.css';

/**
 * Header component for navigation and branding
 * @param {Object} props - Component props
 * @param {string} props.logo - Logo text or URL
 * @param {Array} props.navItems - Navigation menu items: [{ name, path, icon }]
 * @param {boolean} props.isAuthenticated - User authentication status
 * @param {Function} props.onNavigate - Navigation handler
 * @param {Function} props.onSignOut - Sign out handler
 * @param {string} props.userNickname - Current user's nickname
 * @param {string} props.className - Additional CSS classes
 * @param {React.ReactNode} props.rightContent - Additional content for header right side
 */
const Header = ({
    logo = 'Scoring App',
    navItems = [],
    isAuthenticated = false,
    onNavigate = () => {},
    onSignOut = () => {},
    userNickname = '',
    className = '',
    rightContent = null
}) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleMobileMenuToggle = () => {
        setMobileMenuOpen(!mobileMenuOpen);
    };

    const handleNavigation = (path, e) => {
        e?.preventDefault();
        onNavigate(path);
        if (mobileMenuOpen) {
            setMobileMenuOpen(false);
        }
    };

    const handleSignOut = (e) => {
        e?.preventDefault();
        onSignOut();
        setMobileMenuOpen(false);
    };

    const activeNavClass = 'header__nav--active';
    const disabledClass = 'header__nav--disabled';

    return (
        <header className={`header ${className}`}>
            {/* Logo Section */}
            <div className="header__logo">
                <a 
                    href="/" 
                    className="header__logo-link"
                    onClick={(e) => handleNavigation('/', e)}
                >
                    <span className="header__logo-icon">🏆</span>
                    <span className="header__logo-text">{logo}</span>
                </a>
            </div>

            {/* Desktop Navigation */}
            <nav className="header__nav header__nav--desktop">
                {navItems.map((item) => (
                    <a
                        key={item.path}
                        href={item.path}
                        className={`header__nav-item ${item.path === '/' ? activeNavClass : ''}`}
                        onClick={(e) => handleNavigation(item.path, e)}
                        aria-current={item.path === '/' ? 'page' : undefined}
                    >
                        {item.icon && (
                            <span className="header__nav-item-icon" aria-hidden="true">
                                {item.icon}
                            </span>
                        )}
                        {item.name}
                    </a>
                ))}
            </nav>

            {/* User Section */}
            <div className="header__user-section">
                {rightContent}
                {isAuthenticated ? (
                    <>
                        <span className="header__user-name">
                            {userNickname}
                        </span>
                    </>
                ) : null}
            </div>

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
                    {navItems.map((item) => (
                        <a
                            key={item.path}
                            href={item.path}
                            className={`header__nav-item ${item.path === '/' ? activeNavClass : ''}`}
                            onClick={(e) => handleNavigation(item.path, e)}
                        >
                            {item.icon && (
                                <span className="header__nav-item-icon" aria-hidden="true">
                                    {item.icon}
                                </span>
                            )}
                            {item.name}
                        </a>
                    ))}
                    {isAuthenticated && (
                        <a
                            href="#"
                            className="header__nav-item header__nav--signout"
                            onClick={handleSignOut}
                        >
                            Sign Out
                        </a>
                    )}
                    {!isAuthenticated && (
                        <a
                            href="#"
                            className="header__nav-item header__nav--signout"
                            onClick={handleSignOut}
                        >
                            Sign In
                        </a>
                    )}
                </nav>
            )}
        </header>
    );
};

Header.propTypes = {
    logo: PropTypes.string,
    navItems: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            path: PropTypes.string.isRequired,
            icon: PropTypes.node
        })
    ),
    isAuthenticated: PropTypes.bool,
    onNavigate: PropTypes.func,
    onSignOut: PropTypes.func,
    userNickname: PropTypes.string,
    className: PropTypes.string,
    rightContent: PropTypes.node
};

export default Header;