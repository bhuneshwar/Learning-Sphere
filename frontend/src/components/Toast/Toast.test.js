import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import Toast from '../Toast/Toast';

describe('Toast Component', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    mockOnClose.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders toast with message', () => {
    render(
      <Toast message="Test message" type="info" onClose={mockOnClose} />
    );
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('renders info toast by default', () => {
    render(
      <Toast message="Info message" onClose={mockOnClose} />
    );
    
    const toast = screen.getByText('Info message').closest('.toast');
    expect(toast).toHaveClass('toast-info');
  });

  it('renders success toast with correct icon', () => {
    render(
      <Toast message="Success message" type="success" onClose={mockOnClose} />
    );
    
    const toast = screen.getByText('Success message').closest('.toast');
    expect(toast).toHaveClass('toast-success');
    expect(screen.getByText('✅')).toBeInTheDocument();
  });

  it('renders error toast with correct icon', () => {
    render(
      <Toast message="Error message" type="error" onClose={mockOnClose} />
    );
    
    const toast = screen.getByText('Error message').closest('.toast');
    expect(toast).toHaveClass('toast-error');
    expect(screen.getByText('❌')).toBeInTheDocument();
  });

  it('renders warning toast with correct icon', () => {
    render(
      <Toast message="Warning message" type="warning" onClose={mockOnClose} />
    );
    
    const toast = screen.getByText('Warning message').closest('.toast');
    expect(toast).toHaveClass('toast-warning');
    expect(screen.getByText('⚠️')).toBeInTheDocument();
  });

  it('auto-closes after duration', async () => {
    render(
      <Toast message="Auto close" duration={3000} onClose={mockOnClose} />
    );
    
    expect(mockOnClose).not.toHaveBeenCalled();
    
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    
    // fade out animation
 Wait for the    act(() => {
      jest.advanceTimersByTime(300);
    });
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('closes when close button is clicked', () => {
    render(
      <Toast message="Click to close" onClose={mockOnClose} />
    );
    
    const closeButton = screen.getByRole('button', { name: /×/ });
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('respects custom duration', () => {
    render(
      <Toast message="Custom duration" duration={5000} onClose={mockOnClose} />
    );
    
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    
    expect(mockOnClose).not.toHaveBeenCalled();
    
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('clears timer on unmount', () => {
    const { unmount } = render(
      <Toast message="Unmount test" onClose={mockOnClose} />
    );
    
    unmount();
    
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('renders with correct visibility classes', () => {
    render(
      <Toast message="Visibility test" onClose={mockOnClose} />
    );
    
    const toast = screen.getByText('Visibility test').closest('.toast');
    expect(toast).toHaveClass('toast-visible');
  });
});