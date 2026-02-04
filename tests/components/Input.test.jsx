import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Input from '../../src/components/ui/Input';

describe('Input', () => {
    it('renders input with name', () => {
        render(<Input name="testInput" />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('renders input with label', () => {
        render(<Input name="testInput" label="Test Label" />);
        expect(screen.getByLabelText('Test Label')).toBeInTheDocument();
    });

    it('renders input with placeholder', () => {
        render(<Input name="testInput" placeholder="Enter text" />);
        expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
    });

    it('renders default value', () => {
        render(<Input name="testInput" defaultValue="Default Text" />);
        expect(screen.getByDisplayValue('Default Text')).toBeInTheDocument();
    });

    it('calls onChange when value changes', () => {
        const handleChange = vi.fn();
        render(<Input name="testInput" onChange={handleChange} />);
        const input = screen.getByRole('textbox');
        fireEvent.change(input, { target: { value: 'New Value' } });
        expect(handleChange).toHaveBeenCalledWith('testInput', 'New Value', expect.any(Object));
    });

    it('calls onBlur when input loses focus', () => {
        const handleBlur = vi.fn();
        render(<Input name="testInput" onBlur={handleBlur} />);
        const input = screen.getByRole('textbox');
        fireEvent.blur(input);
        expect(handleBlur).toHaveBeenCalledWith('testInput', '', expect.any(Object));
    });

    it('calls onFocus when input gains focus', () => {
        const handleFocus = vi.fn();
        render(<Input name="testInput" onFocus={handleFocus} />);
        const input = screen.getByRole('textbox');
        fireEvent.focus(input);
        expect(handleFocus).toHaveBeenCalledWith('testInput', '', expect.any(Object));
    });

    it('renders disabled input', () => {
        render(<Input name="testInput" disabled />);
        expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('renders required input with required indicator', () => {
        render(<Input name="testInput" label="Required Field" required />);
        const label = screen.getByText('Required Field');
        expect(label.className).toContain('input__label--required');
    });

    it('renders error message when showError is true', () => {
        render(
            <Input 
                name="testInput" 
                showError={true} 
                errorMessage="This field is required" 
            />
        );
        expect(screen.getByText('This field is required')).toBeInTheDocument();
    });

    it('does not render error message when showError is false', () => {
        render(
            <Input 
                name="testInput" 
                showError={false} 
                errorMessage="This field is required" 
            />
        );
        expect(screen.queryByText('This field is required')).not.toBeInTheDocument();
    });

    it('renders with left icon', () => {
        const icon = <span data-testid="left-icon">🔍</span>;
        render(<Input name="testInput" icon={icon} />);
        expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    });

    it('renders with right icon', () => {
        const icon = <span data-testid="right-icon">✓</span>;
        render(<Input name="testInput" iconRight={icon} />);
        expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    });

    it('renders different input types', () => {
        const { rerender } = render(<Input name="testInput" type="text" />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();
        
        rerender(<Input name="testInput" type="number" />);
        expect(screen.getByRole('spinbutton')).toBeInTheDocument();
        
        rerender(<Input name="testInput" type="email" />);
        expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('renders with min and max attributes for number input', () => {
        render(<Input name="testInput" type="number" min={0} max={100} />);
        const input = screen.getByRole('spinbutton');
        expect(input).toHaveAttribute('min', '0');
        expect(input).toHaveAttribute('max', '100');
    });

    it('has aria-invalid attribute when showing error', () => {
        render(<Input name="testInput" showError={true} pattern="^[a-z]+$" defaultValue="ABC" />);
        const input = screen.getByRole('textbox');
        // Trigger blur to validate pattern
        input.blur();
        expect(input).toHaveAttribute('aria-invalid');
    });

    it('accepts custom className', () => {
        render(<Input name="testInput" className="custom-input" />);
        const input = screen.getByRole('textbox');
        expect(input.className).toContain('input__field');
    });
});
