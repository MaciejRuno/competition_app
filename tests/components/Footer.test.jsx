import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Footer from '../../src/components/layout/Footer';

describe('Footer', () => {
    it('renders footer with default copyright', () => {
        render(<Footer />);
        expect(screen.getByText(/© 2026 Scoring App/i)).toBeInTheDocument();
    });

    it('renders footer with custom copyright', () => {
        render(<Footer copyright="© 2025 My Company" />);
        expect(screen.getByText('© 2025 My Company')).toBeInTheDocument();
    });

    it('renders footer links', () => {
        const links = [
            { name: 'Privacy', url: '/privacy' },
            { name: 'Terms', url: '/terms' }
        ];
        render(<Footer links={links} />);
        expect(screen.getByText('Privacy')).toBeInTheDocument();
        expect(screen.getByText('Terms')).toBeInTheDocument();
    });

    it('footer links have correct href', () => {
        const links = [
            { name: 'About', url: '/about' }
        ];
        render(<Footer links={links} />);
        const link = screen.getByText('About');
        expect(link).toHaveAttribute('href', '/about');
    });

    it('footer links open in new tab', () => {
        const links = [
            { name: 'External', url: 'https://example.com' }
        ];
        render(<Footer links={links} />);
        const link = screen.getByText('External');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('renders footer links with icons', () => {
        const links = [
            { name: 'GitHub', url: 'https://github.com', icon: '🐙' }
        ];
        render(<Footer links={links} />);
        expect(screen.getByText('🐙')).toBeInTheDocument();
    });

    it('renders separators between links', () => {
        const links = [
            { name: 'Link1', url: '/1' },
            { name: 'Link2', url: '/2' },
            { name: 'Link3', url: '/3' }
        ];
        render(<Footer links={links} />);
        const separators = screen.getAllByText('•');
        expect(separators.length).toBe(2);
    });

    it('does not render separator for single link', () => {
        const links = [
            { name: 'Link1', url: '/1' }
        ];
        render(<Footer links={links} />);
        expect(screen.queryByText('•')).not.toBeInTheDocument();
    });

    it('renders social links section', () => {
        const socialLinks = '<a href="#">Facebook</a><a href="#">Twitter</a>';
        render(<Footer socialLinks={socialLinks} />);
        expect(screen.getByLabelText('Social media links')).toBeInTheDocument();
    });

    it('renders additional information', () => {
        render(<Footer additionalInfo={<p>Extra info</p>} />);
        expect(screen.getByText('Extra info')).toBeInTheDocument();
    });

    it('accepts custom className', () => {
        render(<Footer className="custom-footer" />);
        const footer = screen.getByRole('contentinfo');
        expect(footer.className).toContain('custom-footer');
    });

    it('renders empty links array', () => {
        render(<Footer links={[]} />);
        expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    });
});
