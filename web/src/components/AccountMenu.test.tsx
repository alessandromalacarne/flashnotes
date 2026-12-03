import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AccountMenu } from './AccountMenu';

const ana = { id: 'user-1', email: 'ana@example.com', isDemo: false };

describe('AccountMenu', () => {
  it('hides sign out until the account button opens the menu', async () => {
    const user = userEvent.setup();
    render(<AccountMenu user={ana} onSignOut={vi.fn()} />);

    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'account' }));

    expect(screen.getByRole('menu', { name: 'Account' })).toHaveTextContent(
      'ana@example.com',
    );
    expect(
      screen.getByRole('menuitem', { name: 'sign out' }),
    ).toBeInTheDocument();
  });

  it('signs out and closes the menu', async () => {
    const onSignOut = vi.fn();
    const user = userEvent.setup();
    render(<AccountMenu user={ana} onSignOut={onSignOut} />);

    await user.click(screen.getByRole('button', { name: 'account' }));
    await user.click(screen.getByRole('menuitem', { name: 'sign out' }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
  });

  it('closes the menu on Escape without signing out', async () => {
    const onSignOut = vi.fn();
    const user = userEvent.setup();
    render(<AccountMenu user={ana} onSignOut={onSignOut} />);

    await user.click(screen.getByRole('button', { name: 'account' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
    expect(onSignOut).not.toHaveBeenCalled();
  });

  it('closes the menu on an outside click without signing out', async () => {
    const onSignOut = vi.fn();
    const user = userEvent.setup();
    render(
      <div>
        <p>outside</p>
        <AccountMenu user={ana} onSignOut={onSignOut} />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'account' }));
    await user.click(screen.getByText('outside'));

    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
    expect(onSignOut).not.toHaveBeenCalled();
  });

  it('toggles the menu closed when the account button is clicked again', async () => {
    const user = userEvent.setup();
    render(<AccountMenu user={ana} onSignOut={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'account' }));
    expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'account' }));
    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
  });
});
