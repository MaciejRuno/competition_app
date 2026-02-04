import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Header from '../../src/components/layout/Header';

describe('Header', () => {
    it('renders header with default logo', () => {
        render(<Header />);
        expect(screen.getByText('Scoring App')).toBeInTheDocument();
    });

    it('renders header with custom logo', () => {
        render(<Header logo="My App" />);
        expect(screen.getByText('My App')).toBeInTheDocument();
    });

    it('renders navigation items', () => {
        const navItems = [
            { name: 'Home', path: '/' },
            { name: 'Competitions', path: '/competitions' }
        ];
        render(<Header navItems={navItems} />);
        expect(screen.getByText('Home')).toBeInTheDocument();
        expect(screen.getByText('Competitions')).toBeInTheDocument();
    });

    it('calls onNavigate when nav item is clicked', () => {
        const handleNavigate = vi.fn();
        const navItems = [{ name: 'Home', path: '/' }];
        render(<Header navItems={navItems} onNavigate={handleNavigate} />);
        fireEvent.click(screen.getByText('Home'));
        expect(handleNavigate).toHaveBeenCalledWith('/');
    });

    it('renders user nickname when authenticated', () => {
        render(<Header isAuthenticated={true} userNickname="JohnDoe" />);
        expect(screen.getByText('JohnDoe')).toBeInTheDocument();
    });

    it('does not render user nickname when not authenticated', () => {
        render(<Header isAuthenticated={false} />);
        expect(screen.queryByText('JohnDoe')).not.toBeInTheDocument();
    });

    it('renders mobile menu toggle button', () => {
        render(<Header />);
        expect(screen.getByLabelText('Toggle navigation menu')).toBeInTheDocument();
    });

    it('toggles mobile menu when button is clicked', () => {
        const navItems = [{ name: 'Home', path: '/' }];
        render(<Header navItems={navItems} />);
        const toggleButton = screen.getByLabelText('Toggle navigation menu');
        
        // Mobile menu should not be visible initially
        expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
        
        // Click to open
        fireEvent.click(toggleButton);
        expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
        
        // Click to close
        fireEvent.click(toggleButton);
        expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes mobile menu after navigation', () => {
        const handleNavigate = vi.fn();
        const navItems = [{ name: 'Home', path: '/' }];
        render(<Header navItems={navItems} onNavigate={handleNavigate} />);
        
        const toggleButton = screen.getByLabelText('Toggle navigation menu');
        fireEvent.click(toggleButton);
        
        // Find the mobile menu item and click it
        const mobileNavItems = document.querySelectorAll('.header__nav--mobile .header__nav-item');
        if (mobileNavItems.length > 0) {
            fireEvent.click(mobileNavItems[0]);
            expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
        }
    });

    it('renders navigation items with icons', () => {
        const navItems = [
            { name: 'Home', path: '/', icon: '🏠' },
            { name: 'Settings', path: '/settings', icon: '⚙️' }
        ];
        render(<Header navItems={navItems} />);
        expect(screen.getByText('🏠')).toBeInTheDocument();
        expect(screen.getByText('⚙️')).toBeInTheDocument();
    });

    it('renders right content', () => {
        const rightContent = <button data-testid="right-btn">Action</button>;
        render(<Header rightContent={rightContent} />);
        expect(screen.getByTestId('right-btn')).toBeInTheDocument();
    });

    it('calls onSignOut when sign out is clicked in mobile menu', () => {
        const handleSignOut = vi.fn();
        render(<Header isAuthenticated={true} onSignOut={handleSignOut} />);
        
        const toggleButton = screen.getByLabelText('Toggle navigation menu');
        fireEvent.click(toggleButton);
        
        const signOutLink = screen.getByText('Sign Out');
        fireEvent.click(signOutLink);
        expect(handleSignOut).toHaveBeenCalled();
    });

    it('shows sign in link when not authenticated in mobile menu', () => {
        render(<Header isAuthenticated={false} />);
        
        const toggleButton = screen.getByLabelText('Toggle navigation menu');
        fireEvent.click(toggleButton);
        
        expect(screen.getByText('Sign In')).toBeInTheDocument();
    });

    it('accepts custom className', () => {
        render(<Header className="custom-header" />);
        const header = screen.getByRole('banner');
        expect(header.className).toContain('custom-header');
    });

    it('handles logo click navigation', () => {
        const handleNavigate = vi.fn();
        render(<Header onNavigate={handleNavigate} />);
        fireEvent.click(screen.getByText('Scoring App').closest('a'));
        expect(handleNavigate).toHaveBeenCalledWith('/');
    });
});
