import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AccountMenu } from './AccountMenu';

const ana = { id: 'user-1', email: 'ana@example.com', isDemo: false };
const demo = { id: 'user-2', email: 'demo@flashnotes.app', isDemo: true };

function renderMenu(
  props: Partial<Parameters<typeof AccountMenu>[0]> = {},
): ReturnType<typeof render> {
  return render(
    <AccountMenu
      user={props.user ?? ana}
      onSignOut={props.onSignOut ?? vi.fn()}
      onDeleteAccount={props.onDeleteAccount ?? vi.fn()}
    />,
  );
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Account' }));
}

describe('AccountMenu', () => {
  it('hides sign out until the account button opens the menu', async () => {
    const user = userEvent.setup();
    renderMenu();

    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();

    await openMenu(user);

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
    renderMenu({ onSignOut });

    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'sign out' }));

    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
  });

  it('closes the menu on Escape without signing out', async () => {
    const onSignOut = vi.fn();
    const user = userEvent.setup();
    renderMenu({ onSignOut });

    await openMenu(user);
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
        <AccountMenu
          user={ana}
          onSignOut={onSignOut}
          onDeleteAccount={vi.fn()}
        />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'Account' }));
    await user.click(screen.getByText('outside'));

    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
    expect(onSignOut).not.toHaveBeenCalled();
  });
});

describe('AccountMenu delete account', () => {
  it('toggles the menu closed when the account button is clicked again', async () => {
    const user = userEvent.setup();
    renderMenu();

    await openMenu(user);
    expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Account' }));
    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
  });

  it('deletes the account only after the inline confirm', async () => {
    const onDeleteAccount = vi.fn();
    const user = userEvent.setup();
    renderMenu({ onDeleteAccount });

    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'delete account' }));

    expect(onDeleteAccount).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'Confirm delete' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));

    expect(onDeleteAccount).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu', { name: 'Account' })).toBeNull();
  });

  it('keeps the menu open with the account actions when cancel is pressed', async () => {
    const onDeleteAccount = vi.fn();
    const user = userEvent.setup();
    renderMenu({ onDeleteAccount });

    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'delete account' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onDeleteAccount).not.toHaveBeenCalled();
    expect(
      screen.getByRole('menuitem', { name: 'sign out' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('menuitem', { name: 'delete account' }),
    ).toBeInTheDocument();
  });

  it('hides delete account for the demo user', async () => {
    const user = userEvent.setup();
    renderMenu({ user: demo });

    await openMenu(user);

    expect(
      screen.queryByRole('menuitem', { name: 'delete account' }),
    ).toBeNull();
  });

  it('shows an alert and stays open when deleting fails', async () => {
    const onDeleteAccount = vi.fn().mockRejectedValue(new Error('failed'));
    const user = userEvent.setup();
    renderMenu({ onDeleteAccount });

    await openMenu(user);
    await user.click(screen.getByRole('menuitem', { name: 'delete account' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();
  });
});
