import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Modal from '../../src/components/ui/Modal';

describe('Modal', () => {
    it('does not render when isOpen is false', () => {
        render(
            <Modal isOpen={false} onClose={() => {}}>
                Modal Content
            </Modal>
        );
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('renders when isOpen is true', () => {
        render(
            <Modal isOpen={true} onClose={() => {}}>
                Modal Content
            </Modal>
        );
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('renders with title', () => {
        render(
            <Modal isOpen={true} onClose={() => {}} title="Test Modal">
                Content
            </Modal>
        );
        expect(screen.getByRole('heading', { name: 'Test Modal' })).toBeInTheDocument();
    });

    it('calls onClose when close button is clicked', () => {
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose} title="Modal">
                Content
            </Modal>
        );
        fireEvent.click(screen.getByLabelText('Close modal'));
        expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when backdrop is clicked', () => {
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose}>
                Content
            </Modal>
        );
        const backdrop = screen.getByRole('dialog');
        fireEvent.click(backdrop);
        expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('does not call onClose when backdrop click is disabled', () => {
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose} closeOnBackdropClick={false}>
                Content
            </Modal>
        );
        const backdrop = screen.getByRole('dialog');
        fireEvent.click(backdrop);
        expect(handleClose).not.toHaveBeenCalled();
    });

    it('calls onClose when Escape key is pressed', async () => {
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose}>
                Content
            </Modal>
        );
        fireEvent.keyDown(document, { key: 'Escape' });
        await waitFor(() => {
            expect(handleClose).toHaveBeenCalledTimes(1);
        });
    });

    it('does not call onClose on Escape when disabled', () => {
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose} closeOnEscape={false}>
                Content
            </Modal>
        );
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(handleClose).not.toHaveBeenCalled();
    });

    it('hides close button when showCloseButton is false', () => {
        render(
            <Modal isOpen={true} onClose={() => {}} showCloseButton={false}>
                Content
            </Modal>
        );
        expect(screen.queryByLabelText('Close modal')).not.toBeInTheDocument();
    });

    it('renders different sizes', () => {
        const { rerender } = render(
            <Modal isOpen={true} onClose={() => {}} size="small">
                Small
            </Modal>
        );
        expect(screen.getByRole('dialog').className).toContain('modal--small');

        rerender(
            <Modal isOpen={true} onClose={() => {}} size="large">
                Large
            </Modal>
        );
        expect(screen.getByRole('dialog').className).toContain('modal--large');
    });

    it('renders fullscreen mode', () => {
        render(
            <Modal isOpen={true} onClose={() => {}} fullscreen={true}>
                Fullscreen
            </Modal>
        );
        expect(screen.getByRole('dialog').className).toContain('modal--fullscreen');
        expect(screen.queryByLabelText('Close modal')).not.toBeInTheDocument();
    });

    it('calls beforeClose callback before closing', () => {
        const beforeClose = vi.fn(() => true);
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose} beforeClose={beforeClose}>
                Content
            </Modal>
        );
        fireEvent.click(screen.getByLabelText('Close modal'));
        expect(beforeClose).toHaveBeenCalled();
        expect(handleClose).toHaveBeenCalled();
    });

    it('prevents closing when beforeClose returns false', () => {
        const beforeClose = vi.fn(() => false);
        const handleClose = vi.fn();
        render(
            <Modal isOpen={true} onClose={handleClose} beforeClose={beforeClose}>
                Content
            </Modal>
        );
        fireEvent.click(screen.getByLabelText('Close modal'));
        expect(beforeClose).toHaveBeenCalled();
        expect(handleClose).not.toHaveBeenCalled();
    });

    it('has aria-modal attribute', () => {
        render(
            <Modal isOpen={true} onClose={() => {}} title="Accessible Modal">
                Content
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    it('has aria-labelledby attribute', () => {
        render(
            <Modal isOpen={true} onClose={() => {}} title="Labeled Modal">
                Content
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
    });

    it('accepts custom className', () => {
        render(
            <Modal isOpen={true} onClose={() => {}} className="custom-modal">
                Content
            </Modal>
        );
        const dialog = screen.getByRole('dialog');
        expect(dialog.className).toContain('custom-modal');
    });
});
