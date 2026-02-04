import React from 'react';
import PropTypes from 'prop-types';
import './Card.module.css';

/**
 * Card component for displaying content in a styled container
 * @param {Object} props - Component props
 * @param {string} props.title - Card title
 * @param {React.ReactNode} props.children - Card content
 * @param {React.ReactNode} props.footer - Card footer content
 * @param {string} props.image - Optional image URL
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.hoverable - Enable hover effect (default: true)
 */
const Card = ({
    title = '',
    children = null,
    footer = null,
    image = null,
    className = '',
    hoverable = true
}) => {
    const cardClasses = `card ${className}`.trim();
    const hoverClass = hoverable ? 'card--hover' : '';

    return (
        <div className={`${cardClasses} ${hoverClass}`}>
            {title && (
                <div className="card__header">
                    <h2 className="card__title">{title}</h2>
                </div>
            )}
            {image && (
                <div className="card__image">
                    <img 
                        src={image} 
                        alt={title}
                        className="card__image--img"
                        loading="lazy"
                    />
                </div>
            )}
            <div className="card__body">
                {children}
            </div>
            {footer && (
                <div className="card__footer">
                    {footer}
                </div>
            )}
        </div>
    );
};

Card.propTypes = {
    title: PropTypes.string,
    children: PropTypes.node,
    footer: PropTypes.node,
    image: PropTypes.string,
    className: PropTypes.string,
    hoverable: PropTypes.bool
};

export default Card;