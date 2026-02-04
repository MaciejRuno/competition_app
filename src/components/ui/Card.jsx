import React from 'react';
import PropTypes from 'prop-types';
import MuiCard from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import CardActions from '@mui/material/CardActions';
import CardMedia from '@mui/material/CardMedia';
import Divider from '@mui/material/Divider';
import { styled } from '@mui/material/styles';

/**
 * Styled Card component with hover effect support
 */
const StyledCard = styled(MuiCard, {
    shouldForwardProp: (prop) => prop !== 'hoverable',
})(({ theme, hoverable }) => ({
    transition: 'box-shadow 0.3s ease, transform 0.2s ease',
    ...(hoverable && {
        '&:hover': {
            boxShadow: theme.shadows[8],
            transform: 'translateY(-2px)',
        },
    }),
}));

/**
 * Card component for displaying content in a styled container
 * Uses MUI Card as the underlying component
 * @param {Object} props - Component props
 * @param {string} props.title - Card title
 * @param {React.ReactNode} props.children - Card content
 * @param {React.ReactNode} props.footer - Card footer content
 * @param {string} props.image - Optional image URL
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.hoverable - Enable hover effect (default: true)
 * @param {string} props.subheader - Card subheader text
 * @param {Function} props.onClick - Click handler for the card
 * @param {Object} props.sx - Additional MUI sx styles
 */
const Card = ({
    title = '',
    children = null,
    footer = null,
    image = null,
    className = '',
    hoverable = true,
    subheader = '',
    onClick = null,
    sx = {},
}) => {
    // Build className with BEM style classes
    const classes = ['card'];
    if (hoverable) classes.push('card--hover');
    if (className) classes.push(className);
    const finalClassName = classes.join(' ');

    return (
        <StyledCard
            className={finalClassName}
            hoverable={hoverable}
            onClick={onClick}
            sx={{
                cursor: onClick ? 'pointer' : 'default',
                ...sx,
            }}
        >
            {image && (
                <CardMedia
                    component="img"
                    height="140"
                    image={image}
                    alt={title}
                    loading="lazy"
                />
            )}
            {title && (
                <CardHeader
                    title={title}
                    subheader={subheader}
                    titleTypographyProps={{ variant: 'h6', component: 'h2' }}
                />
            )}
            <CardContent>
                {children}
            </CardContent>
            {footer && (
                <>
                    <Divider />
                    <CardActions>
                        {footer}
                    </CardActions>
                </>
            )}
        </StyledCard>
    );
};

Card.propTypes = {
    title: PropTypes.string,
    children: PropTypes.node,
    footer: PropTypes.node,
    image: PropTypes.string,
    className: PropTypes.string,
    hoverable: PropTypes.bool,
    subheader: PropTypes.string,
    onClick: PropTypes.func,
    sx: PropTypes.object,
};

export default Card;
