import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import HomePage from '@/pages/HomePage';

// Mock the storage service
vi.mock('@/services/storageService', () => ({
    generateId: vi.fn(() => 'mock-id'),
    saveCompetition: vi.fn()
}));

// Mock the WeightSlider component
vi.mock('@/components/ui/WeightSlider', () => ({
    default: function MockWeightSlider({ value, onChange }) {
        return React.createElement('input', {
            type: 'range',
            value: value || 0,
            onChange: (e) => onChange && onChange(Number(e.target.value)),
            'data-testid': 'weight-slider',
            min: -100,
            max: 100
        });
    }
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate
    };
});

describe('HomePage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        sessionStorage.clear();
    });

    it('should render the create competition form', () => {
        render(
            <BrowserRouter>
                <HomePage />
            </BrowserRouter>
        );

        expect(screen.getByText('Create a Competition')).toBeInTheDocument();
        expect(screen.getByLabelText(/Your Nickname/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Competition Name/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Create Competition/i })).toBeInTheDocument();
    });

    it('should show validation error for empty nickname', async () => {
        render(
            <BrowserRouter>
                <HomePage />
            </BrowserRouter>
        );

        const createButton = screen.getByRole('button', { name: /Create Competition/i });
        fireEvent.click(createButton);

        await waitFor(() => {
            expect(screen.getByText(/Nickname is required/i)).toBeInTheDocument();
        });
    });

    it('should show validation error for short competition name', async () => {
        render(
            <BrowserRouter>
                <HomePage />
            </BrowserRouter>
        );

        const nicknameInput = screen.getByLabelText(/Your Nickname/i);
        const competitionInput = screen.getByLabelText(/Competition Name/i);
        const createButton = screen.getByRole('button', { name: /Create Competition/i });

        fireEvent.change(nicknameInput, { target: { value: 'TestUser' } });
        fireEvent.change(competitionInput, { target: { value: 'AB' } });
        fireEvent.click(createButton);

        await waitFor(() => {
            expect(screen.getByText(/Competition name must be at least 3 characters/i)).toBeInTheDocument();
        });
    });

    it('should add a stage when clicking add button', () => {
        render(
            <BrowserRouter>
                <HomePage />
            </BrowserRouter>
        );

        const initialStages = screen.getAllByPlaceholderText(/Stage name/i);
        expect(initialStages.length).toBe(2);

        const addButton = screen.getByRole('button', { name: /Add Stage/i });
        fireEvent.click(addButton);

        const updatedStages = screen.getAllByPlaceholderText(/Stage name/i);
        expect(updatedStages.length).toBe(3);
    });

    it('should remove a stage when clicking remove button', () => {
        render(
            <BrowserRouter>
                <HomePage />
            </BrowserRouter>
        );

        const initialStages = screen.getAllByPlaceholderText(/Stage name/i);
        expect(initialStages.length).toBe(2);

        const removeButtons = screen.getAllByLabelText(/Remove stage/i);
        fireEvent.click(removeButtons[0]);

        const updatedStages = screen.getAllByPlaceholderText(/Stage name/i);
        expect(updatedStages.length).toBe(1);
    });

    it('should prevent removing the last stage', () => {
        render(
            <BrowserRouter>
                <HomePage />
            </BrowserRouter>
        );

        const removeButtons = screen.getAllByLabelText(/Remove stage/i);
        // Remove first stage
        fireEvent.click(removeButtons[0]);
        // Remove second stage (now the only one)
        fireEvent.click(screen.getByLabelText(/Remove stage/i));

        expect(screen.getByText(/At least one stage is required/i)).toBeInTheDocument();
    });
});
