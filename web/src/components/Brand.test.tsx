import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Brand } from './Brand';

describe('Brand', () => {
  it('shows the feather logo next to the wordmark', () => {
    const { container } = render(
      <MemoryRouter>
        <Brand />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /flashnotes/i })).toHaveAttribute(
      'href',
      '/',
    );
    const logo = container.querySelector('img');
    expect(logo).toHaveAttribute('src', '/logo-128.png');
    expect(logo).toHaveAttribute('alt', '');
  });
});
