import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Button from '../../src/components/ui/Button';

describe('Button', () => {
    it('renders button with text', () => {
        render(<Button>Click me</Button>);
        expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
    });

    it('renders primary variant by default', () => {
        render(<Button>Primary</Button>);
        const button = screen.getByRole('button');
        expect(button.className).toContain('btn--primary');
    });

    it('renders secondary variant', () => {
        render(<Button variant="secondary">Secondary</Button>);
        const button = screen.getByRole('button');
        expect(button.className).toContain('btn--secondary');
    });

    it('renders outline variant', () => {
        render(<Button variant="outline">Outline</Button>);
        const button = screen.getByRole('button');
        expect(button.className).toContain('btn--outline');
    });

    it('renders danger variant', () => {
        render(<Button variant="danger">Danger</Button>);
        const button = screen.getByRole('button');
        expect(button.className).toContain('btn--danger');
    });

    it('handles click events', () => {
        const handleClick = vi.fn();
        render(<Button onClick={handleClick}>Click me</Button>);
        fireEvent.click(screen.getByRole('button'));
        expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('is disabled when disabled prop is true', () => {
        render(<Button disabled>Disabled</Button>);
        const button = screen.getByRole('button');
        expect(button).toBeDisabled();
        expect(button.className).toContain('btn--disabled');
    });

    it('is disabled when loading prop is true', () => {
        render(<Button loading>Loading</Button>);
        const button = screen.getByRole('button');
        expect(button).toBeDisabled();
        expect(button.className).toContain('btn--loading');
    });

    it('shows loading spinner when loading', () => {
        render(<Button loading>Loading</Button>);
        expect(screen.getByLabelText('Loading...')).toBeInTheDocument();
    });

    it('does not call onClick when disabled', () => {
        const handleClick = vi.fn();
        render(<Button disabled onClick={handleClick}>Disabled</Button>);
        fireEvent.click(screen.getByRole('button'));
        expect(handleClick).not.toHaveBeenCalled();
    });

    it('renders with icon', () => {
        const icon = <span data-testid="icon">★</span>;
        render(<Button icon={icon}>With Icon</Button>);
        expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('accepts type prop', () => {
        render(<Button type="submit">Submit</Button>);
        const button = screen.getByRole('button');
        expect(button).toHaveAttribute('type', 'submit');
    });

    it('accepts custom className', () => {
        render(<Button className="custom-class">Custom</Button>);
        const button = screen.getByRole('button');
        expect(button.className).toContain('custom-class');
    });

    it('combines multiple classes correctly', () => {
        render(<Button variant="primary" className="extra-class">Combined</Button>);
        const button = screen.getByRole('button');
        expect(button.className).toContain('btn');
        expect(button.className).toContain('btn--primary');
        expect(button.className).toContain('extra-class');
    });

    it('has aria-label when loading', () => {
        render(<Button loading>Submit</Button>);
        const button = screen.getByRole('button');
        expect(button).toHaveAttribute('aria-label', 'Loading...');
    });
});
