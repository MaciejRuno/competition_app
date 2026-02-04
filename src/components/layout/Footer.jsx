import React from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';

/**
 * Footer component for copyright and links
 * Uses MUI Box and Paper components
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
        <Box
            component="footer"
            role="contentinfo"
            className={className}
            sx={{
                py: 3,
                mt: 'auto',
                backgroundColor: 'background.paper',
                borderTop: 1,
                borderColor: 'divider',
            }}
        >
            <Container maxWidth="lg">
                <Stack spacing={2} alignItems="center">
                    {/* Copyright Section */}
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        align="center"
                    >
                        {copyright}
                    </Typography>

                    {/* Footer Links */}
                    {links.length > 0 && (
                        <Stack
                            direction="row"
                            spacing={2}
                            alignItems="center"
                        >
                            {links.map((link, index) => (
                                <React.Fragment key={index}>
                                    {index > 0 && (
                                        <Typography
                                            component="span"
                                            variant="body2"
                                            color="text.secondary"
                                        >
                                            •
                                        </Typography>
                                    )}
                                    <Link
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 0.5,
                                            textDecoration: 'none',
                                            '&:hover': {
                                                textDecoration: 'underline',
                                            },
                                        }}
                                    >
                                        {link.icon && (
                                            <Box component="span" sx={{ display: 'flex' }}>
                                                {link.icon}
                                            </Box>
                                        )}
                                        {link.name}
                                    </Link>
                                </React.Fragment>
                            ))}
                        </Stack>
                    )}

                    {/* Social Media Links */}
                    {socialLinks && (
                        <Box
                            dangerouslySetInnerHTML={{ __html: socialLinks }}
                            aria-label="Social media links"
                        />
                    )}

                    {/* Additional Information */}
                    {additionalInfo && (
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            align="center"
                        >
                            {additionalInfo}
                        </Typography>
                    )}
                </Stack>
            </Container>
        </Box>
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
