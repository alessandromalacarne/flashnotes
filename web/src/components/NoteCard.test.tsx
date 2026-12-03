import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Note } from '../local/store';
import { NoteCard } from './NoteCard';

const note: Note = {
  id: 'note-2',
  content: 'fix the sink',
  createdAt: '2026-10-13T09:30:00.000Z',
  updatedAt: '2026-10-13T09:30:00.000Z',
  groups: [
    { id: 'group-1', name: 'home' },
    { id: 'group-2', name: 'errands' },
  ],
};

function renderCard(overrides: Partial<Note> = {}) {
  const onUpdate = vi.fn().mockResolvedValue(undefined);
  render(
    <ul>
      <NoteCard
        note={{ ...note, ...overrides }}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
      />
    </ul>,
  );
  return { onUpdate };
}

describe('NoteCard group chips', () => {
  it('removes the group from a multi-group note without confirmation', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderCard();

    await user.click(
      screen.getByRole('button', { name: 'Remove group @errands' }),
    );

    expect(onUpdate).toHaveBeenCalledWith('note-2', 'fix the sink @home');
  });

  it('hides the remove button on the last remaining group', () => {
    renderCard({ groups: [{ id: 'group-1', name: 'home' }] });

    expect(
      screen.queryByRole('button', { name: /Remove group/ }),
    ).not.toBeInTheDocument();
  });

  it('shows the error and keeps the chip when removing a group fails', async () => {
    const user = userEvent.setup();
    const { onUpdate } = renderCard();
    onUpdate.mockRejectedValue(new Error('Database is down'));

    await user.click(
      screen.getByRole('button', { name: 'Remove group @errands' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Database is down',
    );
    expect(screen.getByText('@errands')).toBeInTheDocument();
  });
});
