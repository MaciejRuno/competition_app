import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Card from '../../src/components/ui/Card';

describe('Card', () => {
    it('renders card with content', () => {
        render(<Card>Card Content</Card>);
        expect(screen.getByText('Card Content')).toBeInTheDocument();
    });

    it('renders card with title', () => {
        render(<Card title="Card Title">Content</Card>);
        expect(screen.getByRole('heading', { name: 'Card Title' })).toBeInTheDocument();
    });

    it('renders card without title when not provided', () => {
        render(<Card>No Title Card</Card>);
        expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    });

    it('renders card with footer', () => {
        render(<Card footer={<span>Footer Content</span>}>Body</Card>);
        expect(screen.getByText('Footer Content')).toBeInTheDocument();
    });

    it('renders card with image', () => {
        render(<Card image="https://example.com/image.jpg" title="Card with Image">Content</Card>);
        const img = screen.getByRole('img');
        expect(img).toBeInTheDocument();
        expect(img).toHaveAttribute('src', 'https://example.com/image.jpg');
        expect(img).toHaveAttribute('alt', 'Card with Image');
    });

    it('has hover effect by default', () => {
        render(<Card>Hoverable Card</Card>);
        const card = screen.getByText('Hoverable Card').parentElement;
        expect(card.className).toContain('card--hover');
    });

    it('disables hover effect when hoverable is false', () => {
        render(<Card hoverable={false}>Non-hoverable Card</Card>);
        const card = screen.getByText('Non-hoverable Card').parentElement;
        expect(card.className).not.toContain('card--hover');
    });

    it('accepts custom className', () => {
        render(<Card className="custom-card">Custom</Card>);
        const card = screen.getByText('Custom').parentElement;
        expect(card.className).toContain('custom-card');
    });

    it('renders complex content', () => {
        render(
            <Card title="Complex Card" footer={<button>Action</button>}>
                <p>Paragraph content</p>
                <span>Span content</span>
            </Card>
        );
        expect(screen.getByText('Complex Card')).toBeInTheDocument();
        expect(screen.getByText('Paragraph content')).toBeInTheDocument();
        expect(screen.getByText('Span content')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
    });

    it('has lazy loading for images', () => {
        render(<Card image="test.jpg" title="Lazy">Content</Card>);
        const img = screen.getByRole('img');
        expect(img).toHaveAttribute('loading', 'lazy');
    });
});
