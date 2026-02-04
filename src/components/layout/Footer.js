import React from 'react';
import PropTypes from 'prop-types';
import './Footer.module.css';

/**
 * Footer component for copyright and links
 * @param {Object} props - Component props
 * @param {string} props.copyright - Copyright text
 * @param {Array} props.links - Footer links: [{ name, url, icon }]
 * @param {string} props.socialLinks - Social media links HTML
 * @param {string} props.additionalInfo - Additional footer content
 * @param {string} props.className - Additional CSS classes
 */
const Footer = ({
    copyright = '© 2026 Scoring App. All rights reserved.',
    links = [],
    socialLinks = '',
    additionalInfo = '',
    className = ''
}) => {
    return (
        <footer className={`footer ${className}`}>
            {/* Main Footer Content */}
            <div className="footer__content">
                {/* Copyright Section */}
                <div className="footer__copyright">
                    <p>{copyright}</p>
                </div>

                {/* Footer Links */}
                <div className="footer__links">
                    {links.map((link, index) => (
                        <React.Fragment key={index}>
                            <a
                                href={link.url}
                                className="footer__link"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {link.icon && (
                                    <span className="footer__link-icon" aria-hidden="true">
                                        {link.icon}
                                    </span>
                                )}
                                {link.name}
                            </a>
                            {index < links.length - 1 && (
                                <span className="footer__separator">•</span>
                            )}
                        </React.Fragment>
                    ))}
                </div>

                {/* Social Media Links */}
                {socialLinks && (
                    <div className="footer__social">
                        <div
                            dangerouslySetInnerHTML={{ __html: socialLinks }}
                            aria-label="Social media links"
                        />
                    </div>
                )}

                {/* Additional Information */}
                {additionalInfo && (
                    <div className="footer__info">
                        {additionalInfo}
                    </div>
                )}
            </div>
        </footer>
    );
};

Footer.propTypes = {
    copyright: PropTypes.string,
    links: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            url: PropTypes.string.isRequired,
            icon: PropTypes.node
        })
    ),
    socialLinks: PropTypes.string,
    additionalInfo: PropTypes.string,
    className: PropTypes.string
};

export default Footer;