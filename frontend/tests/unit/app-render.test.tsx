import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppRouter } from '../../src/app/router';

describe('app rendering without credentials/backend', () => {
  it('renders the application shell and overview', async () => {
    render(<AppRouter />);
    expect(await screen.findByText('TOT')).toBeInTheDocument();
    expect(screen.getByText(/Don't just preserve knowledge/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'AI Diagnostics' })).toBeInTheDocument();
  });
});
