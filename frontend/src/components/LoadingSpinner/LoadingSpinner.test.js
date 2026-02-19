import React from 'react';
import { render, screen } from '@testing-library/react';
import LoadingSpinner from '../LoadingSpinner/LoadingSpinner';

describe('LoadingSpinner Component', () => {
  it('renders default spinner', () => {
    render(<LoadingSpinner />);
    
    const spinner = document.querySelector('.loading-spinner');
    expect(spinner).toBeInTheDocument();
  });

  it('renders spinner with correct size classes', () => {
    const { container: smallContainer } = render(<LoadingSpinner size="sm" />);
    expect(smallContainer.querySelector('.spinner-sm')).toBeInTheDocument();

    const { container: mediumContainer } = render(<LoadingSpinner size="md" />);
    expect(mediumContainer.querySelector('.spinner-md')).toBeInTheDocument();

    const { container: largeContainer } = render(<LoadingSpinner size="lg" />);
    expect(largeContainer.querySelector('.spinner-lg')).toBeInTheDocument();

    const { container: xlContainer } = render(<LoadingSpinner size="xl" />);
    expect(xlContainer.querySelector('.spinner-xl')).toBeInTheDocument();
  });

  it('renders spinner with correct color classes', () => {
    const { container: primaryContainer } = render(<LoadingSpinner color="primary" />);
    expect(primaryContainer.querySelector('.spinner-primary')).toBeInTheDocument();

    const { container: secondaryContainer } = render(<LoadingSpinner color="secondary" />);
    expect(secondaryContainer.querySelector('.spinner-secondary')).toBeInTheDocument();

    const { container: whiteContainer } = render(<LoadingSpinner color="white" />);
    expect(whiteContainer.querySelector('.spinner-white')).toBeInTheDocument();

    const { container: neutralContainer } = render(<LoadingSpinner color="neutral" />);
    expect(neutralContainer.querySelector('.spinner-neutral')).toBeInTheDocument();
  });

  it('renders text when provided', () => {
    render(<LoadingSpinner text="Loading..." />);
    
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('does not render text when not provided', () => {
    render(<LoadingSpinner />);
    
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
  });

  it('renders fullscreen container when fullScreen is true', () => {
    render(<LoadingSpinner fullScreen />);
    
    const fullScreenContainer = document.querySelector('.spinner-container-fullscreen');
    expect(fullScreenContainer).toBeInTheDocument();
  });

  it('renders regular container when fullScreen is false', () => {
    render(<LoadingSpinner fullScreen={false} />);
    
    const container = document.querySelector('.spinner-container');
    expect(container).toBeInTheDocument();
  });

  it('renders with custom className', () => {
    render(<LoadingSpinner className="custom-class" />);
    
    const spinner = document.querySelector('.custom-class');
    expect(spinner).toBeInTheDocument();
  });

  it('has four spinner rings', () => {
    render(<LoadingSpinner />);
    
    const rings = document.querySelectorAll('.spinner-ring');
    expect(rings).toHaveLength(4);
  });

  it('combines size and color classes correctly', () => {
    render(<LoadingSpinner size="lg" color="secondary" />);
    
    const spinner = document.querySelector('.loading-spinner');
    expect(spinner).toHaveClass('spinner-lg');
    expect(spinner).toHaveClass('spinner-secondary');
  });
});