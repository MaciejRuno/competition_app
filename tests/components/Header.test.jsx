import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import Header from '../../src/components/layout/Header';

describe('Header', () => {
    it('renders header with default logo', () => {
        render(
            <BrowserRouter>
                <Header />
            </BrowserRouter>
        );
        expect(screen.getByText('Scoring App')).toBeInTheDocument();
    });

    it('renders header with custom logo', () => {
        render(
            <BrowserRouter>
                <Header logo="My App" />
            </BrowserRouter>
        );
        expect(screen.getByText('My App')).toBeInTheDocument();
    });

    it('renders navigation link', () => {
        render(
            <BrowserRouter>
                <Header />
            </BrowserRouter>
        );
        expect(screen.getByText('Create Competition')).toBeInTheDocument();
    });

    it('renders mobile menu toggle button', () => {
        render(
            <BrowserRouter>
                <Header />
            </BrowserRouter>
        );
        expect(screen.getByLabelText('Toggle navigation menu')).toBeInTheDocument();
    });

    it('toggles mobile menu when button is clicked', () => {
        render(
            <BrowserRouter>
                <Header />
            </BrowserRouter>
        );
        
        const toggleButton = screen.getByLabelText('Toggle navigation menu');
        expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
        
        fireEvent.click(toggleButton);
        expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
        
        // Mobile menu should be visible
        expect(screen.getAllByText('Create Competition')).toHaveLength(2);
    });

    it('closes mobile menu after navigation', () => {
        render(
            <BrowserRouter>
                <Header />
            </BrowserRouter>
        );
        
        const toggleButton = screen.getByLabelText('Toggle navigation menu');
        fireEvent.click(toggleButton);
        
        // Click on a nav link in mobile menu
        const mobileLinks = screen.getAllByText('Create Competition');
        fireEvent.click(mobileLinks[1]);
        
        expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('has active state on home page', () => {
        render(
            <MemoryRouter initialEntries={['/']}>
                <Header />
            </MemoryRouter>
        );
        
        const navLink = screen.getByText('Create Competition');
        expect(navLink).toHaveClass('header__nav--active');
    });

    it('accepts custom className', () => {
        const { container } = render(
            <BrowserRouter>
                <Header className="custom-class" />
            </BrowserRouter>
        );
        expect(container.querySelector('.custom-class')).toBeInTheDocument();
    });

    it('logo links to home page', () => {
        render(
            <BrowserRouter>
                <Header />
            </BrowserRouter>
        );
        
        const logoLink = screen.getByText('Scoring App').closest('a');
        expect(logoLink).toHaveAttribute('href', '/');
    });
});
