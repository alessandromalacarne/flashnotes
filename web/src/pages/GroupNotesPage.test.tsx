import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNote, deleteNote, listNotes, updateNote } from '../local/store';
import { GroupNotesPage } from './GroupNotesPage';

vi.mock('../local/store', () => ({
  createNote: vi.fn(),
  deleteNote: vi.fn(),
  listNotes: vi.fn(),
  updateNote: vi.fn(),
}));

const mockedCreateNote = vi.mocked(createNote);
const mockedDeleteNote = vi.mocked(deleteNote);
const mockedListNotes = vi.mocked(listNotes);
const mockedUpdateNote = vi.mocked(updateNote);

const notes = [
  {
    id: 'note-1',
    content: 'buy coffee',
    createdAt: '2026-10-14T12:00:00.000Z',
    groups: [{ id: 'group-1', name: 'home' }],
  },
  {
    id: 'note-2',
    content: 'fix the sink',
    createdAt: '2026-10-13T09:30:00.000Z',
    groups: [
      { id: 'group-1', name: 'home' },
      { id: 'group-2', name: 'errands' },
    ],
  },
];

function renderPage(path = '/group/home') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/group/:group" element={<GroupNotesPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function findCards() {
  return screen.findAllByRole('listitem');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListNotes.mockResolvedValue(notes);
  mockedDeleteNote.mockResolvedValue(undefined);
});

describe('GroupNotesPage', () => {
  it('shows the notes of the group from the URL', async () => {
    renderPage();

    const cards = await screen.findAllByRole('listitem');
    expect(cards).toHaveLength(2);
    expect(within(cards[0]!).getByText('buy coffee')).toBeInTheDocument();
    expect(within(cards[1]!).getByText('fix the sink')).toBeInTheDocument();
  });

  it('heads the page with the group and how many notes it holds', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: '@home' }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });

  it('uses the singular for a single note', async () => {
    mockedListNotes.mockResolvedValue([notes[0]!]);
    renderPage();

    expect(await screen.findByText('1 note')).toBeInTheDocument();
  });

  it('shows the groups and the date of each note', async () => {
    renderPage();

    const cards = await screen.findAllByRole('listitem');
    expect(within(cards[1]!).getByText('@home')).toBeInTheDocument();
    expect(
      within(cards[1]!).getByText(/Oct \d{1,2}, 2026/),
    ).toBeInTheDocument();
    expect(within(cards[0]!).queryByText('@errands')).not.toBeInTheDocument();
  });
});

describe('GroupNotesPage states', () => {
  it('shows a loading state before the notes arrive', async () => {
    renderPage();

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText(/notes$/)).not.toBeInTheDocument();

    await screen.findAllByRole('listitem');
  });

  it('invites you to note when the group has no notes', async () => {
    mockedListNotes.mockResolvedValue([]);
    renderPage();

    expect(
      await screen.findByText(/no notes with @home yet/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /note/i })).toHaveAttribute(
      'href',
      '/app',
    );
  });
});

describe('GroupNotesPage errors', () => {
  it('shows the API error when the notes cannot be loaded', async () => {
    mockedListNotes.mockRejectedValue(new Error('Database is down'));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Database is down',
    );
  });

  it('falls back to a generic message when loading fails without an error', async () => {
    mockedListNotes.mockRejectedValue('boom');
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load the notes',
    );
  });

  it('reads the decoded group from the URL', async () => {
    renderPage('/group/caf%C3%A9');

    await screen.findAllByRole('listitem');

    expect(mockedListNotes).toHaveBeenCalledWith('café');
    expect(screen.getByRole('heading', { name: '@café' })).toBeInTheDocument();
  });
});

describe('GroupNotesPage create', () => {
  it('starts the composer empty', async () => {
    renderPage();

    expect(
      await screen.findByRole('textbox', { name: 'New note' }),
    ).toHaveValue('');
  });

  it('adds the new note to the top of the list without refetching', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue({
      id: 'note-3',
      content: 'water the plants',
      createdAt: '2026-10-15T10:00:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    });
    renderPage();
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.type(textarea, 'water the plants @home{Shift>}{Enter}{/Shift}');

    expect(mockedCreateNote).toHaveBeenCalledWith('water the plants @home');
    const cards = await findCards();
    expect(cards).toHaveLength(3);
    expect(within(cards[0]!).getByText('water the plants')).toBeInTheDocument();
    expect(screen.getByText('3 notes')).toBeInTheDocument();
    expect(textarea).toHaveValue('');
    expect(mockedListNotes).toHaveBeenCalledTimes(1);
  });
});

describe('GroupNotesPage create and the group match', () => {
  it('matches the page group ignoring case', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue({
      id: 'note-3',
      content: 'water the plants',
      createdAt: '2026-10-15T10:00:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    });
    renderPage('/group/Home');
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.type(textarea, 'water the plants @Home{Shift>}{Enter}{/Shift}');

    expect(mockedCreateNote).toHaveBeenCalledWith('water the plants @Home');
    expect(await findCards()).toHaveLength(3);
  });

  it('adds a note that carries the page group along with other groups', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue({
      id: 'note-3',
      content: 'water the plants',
      createdAt: '2026-10-15T10:00:00.000Z',
      groups: [
        { id: 'group-9', name: 'other' },
        { id: 'group-1', name: 'home' },
      ],
    });
    renderPage();
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.clear(textarea);
    await user.type(
      textarea,
      'water the plants @other @home{Shift>}{Enter}{/Shift}',
    );

    expect(await findCards()).toHaveLength(3);
    const cards = await findCards();
    expect(within(cards[0]!).getByText('water the plants')).toBeInTheDocument();
  });

  it('leaves the list alone when the saved note carries another group', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue({
      id: 'note-3',
      content: 'water the plants',
      createdAt: '2026-10-15T10:00:00.000Z',
      groups: [{ id: 'group-9', name: 'other' }],
    });
    renderPage();
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.clear(textarea);
    await user.type(textarea, 'water the plants @other{Shift>}{Enter}{/Shift}');

    await waitFor(() => expect(mockedCreateNote).toHaveBeenCalledTimes(1));
    expect(await findCards()).toHaveLength(2);
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });
});

describe('GroupNotesPage create errors', () => {
  it('shows the composer error and keeps the draft when saving fails', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockRejectedValue(new Error('Database is down'));
    renderPage();
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.type(textarea, 'water the plants @home{Shift>}{Enter}{/Shift}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Database is down',
    );
    expect(textarea).toHaveValue('water the plants @home');
  });
});

describe('GroupNotesPage edit', () => {
  it('edits a note inline and keeps the order of the list', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockResolvedValue({
      id: 'note-1',
      content: 'buy tea',
      createdAt: '2026-10-14T12:00:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    });
    renderPage();
    const [first] = await findCards();
    const editButton = within(first!).getByRole('button', {
      name: 'Edit note',
    });
    expect(editButton.querySelector('svg')).not.toBeNull();

    await user.click(editButton);
    const editor = within(first!).getByRole('textbox', { name: 'Edit note' });
    expect(editor).toHaveValue('buy coffee');

    await user.clear(editor);
    await user.type(editor, 'buy tea @home');
    await user.click(within(first!).getByRole('button', { name: 'Save' }));

    expect(mockedUpdateNote).toHaveBeenCalledWith('note-1', 'buy tea @home');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const cards = await findCards();
    expect(cards).toHaveLength(2);
    expect(within(cards[0]!).getByText('buy tea')).toBeInTheDocument();
    expect(within(cards[1]!).getByText('fix the sink')).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Edit note' }),
    ).not.toBeInTheDocument();
  });

  it('saves with Shift+Enter, trimming the content', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockResolvedValue({
      id: 'note-1',
      content: 'buy tea',
      createdAt: '2026-10-14T12:00:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    });
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    const editor = within(first!).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'buy tea @home {Shift>}{Enter}{/Shift}');

    expect(mockedUpdateNote).toHaveBeenCalledWith('note-1', 'buy tea @home');
    expect(await screen.findByText('buy tea')).toBeInTheDocument();
  });
});

describe('GroupNotesPage edit shortcut', () => {
  it('Enter only breaks the line while editing', async () => {
    const user = userEvent.setup();
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    const editor = within(first!).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'buy tea{Enter}@home');

    expect(mockedUpdateNote).not.toHaveBeenCalled();
    expect(editor).toHaveValue('buy tea\n@home');
  });
});

describe('GroupNotesPage edit cancelling', () => {
  it('cancels the edit on Escape without calling the API', async () => {
    const user = userEvent.setup();
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    const editor = within(first!).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'throw this away{Escape}');

    expect(mockedUpdateNote).not.toHaveBeenCalled();
    expect(within(first!).getByText('buy coffee')).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Edit note' }),
    ).not.toBeInTheDocument();
  });

  it('cancels the edit on the Cancel button', async () => {
    const user = userEvent.setup();
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    await user.click(within(first!).getByRole('button', { name: 'Cancel' }));

    expect(mockedUpdateNote).not.toHaveBeenCalled();
    expect(within(first!).getByText('buy coffee')).toBeInTheDocument();
  });
});

describe('GroupNotesPage edit and the current groups', () => {
  it('keeps the groups of the note when the draft does not repeat them', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockResolvedValue({
      id: 'note-1',
      content: 'buy tea',
      createdAt: '2026-10-14T12:00:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    });
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    const editor = within(first!).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'buy tea{Shift>}{Enter}{/Shift}');

    expect(mockedUpdateNote).toHaveBeenCalledWith('note-1', 'buy tea @home');
    const cards = await findCards();
    expect(cards).toHaveLength(2);
    expect(within(cards[0]!).getByText('buy tea')).toBeInTheDocument();
    expect(within(cards[0]!).getByText('@home')).toBeInTheDocument();
    expect(screen.queryByText('buy coffee')).not.toBeInTheDocument();
  });

  it('adds a new group while keeping the groups of the note', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockResolvedValue({
      id: 'note-2',
      content: 'fix the leak',
      createdAt: '2026-10-13T09:30:00.000Z',
      groups: [
        { id: 'group-1', name: 'home' },
        { id: 'group-2', name: 'errands' },
        { id: 'group-3', name: 'plumbing' },
      ],
    });
    renderPage();
    const [, second] = await findCards();

    await user.click(
      within(second!).getByRole('button', { name: 'Edit note' }),
    );
    const editor = within(second!).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'fix the leak @plumbing{Shift>}{Enter}{/Shift}');

    expect(mockedUpdateNote).toHaveBeenCalledWith(
      'note-2',
      'fix the leak @plumbing @home @errands',
    );
    expect(await findCards()).toHaveLength(2);
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });
});

describe('GroupNotesPage edit errors', () => {
  it('shows the API error inside the card and keeps the draft', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockRejectedValue(new Error('Database is down'));
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    const editor = within(first!).getByRole('textbox', { name: 'Edit note' });
    await user.clear(editor);
    await user.type(editor, 'buy tea @home{Shift>}{Enter}{/Shift}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Database is down',
    );
    expect(
      within(first!).getByRole('textbox', { name: 'Edit note' }),
    ).toHaveValue('buy tea @home');
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });

  it('falls back to a generic message when the update fails without an error', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockRejectedValue('boom');
    renderPage();
    const [first] = await findCards();

    await user.click(within(first!).getByRole('button', { name: 'Edit note' }));
    await user.click(within(first!).getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not update the note',
    );
  });
});

describe('GroupNotesPage delete', () => {
  it('asks for confirmation before deleting', async () => {
    const user = userEvent.setup();
    renderPage();
    const [first] = await findCards();

    const deleteButton = within(first!).getByRole('button', {
      name: 'Delete note',
    });
    expect(deleteButton.querySelector('svg')).not.toBeNull();

    await user.click(deleteButton);

    expect(mockedDeleteNote).not.toHaveBeenCalled();
    expect(
      within(first!).getByRole('button', { name: 'Confirm delete' }),
    ).toBeInTheDocument();
  });

  it('deletes the note on the second click', async () => {
    const user = userEvent.setup();
    renderPage();
    const [first] = await findCards();

    await user.click(
      within(first!).getByRole('button', { name: 'Delete note' }),
    );
    await user.click(
      within(first!).getByRole('button', { name: 'Confirm delete' }),
    );

    expect(mockedDeleteNote).toHaveBeenCalledWith('note-1');
    expect(await screen.findByText('1 note')).toBeInTheDocument();
    expect(screen.queryByText('buy coffee')).not.toBeInTheDocument();
    expect(mockedListNotes).toHaveBeenCalledTimes(1);
  });

  it('drops the confirmation when the focus moves to another note', async () => {
    const user = userEvent.setup();
    renderPage();
    const [first, second] = await findCards();

    await user.click(
      within(first!).getByRole('button', { name: 'Delete note' }),
    );
    await user.click(
      within(second!).getByRole('button', { name: 'Delete note' }),
    );

    expect(
      within(first!).queryByRole('button', { name: 'Confirm delete' }),
    ).not.toBeInTheDocument();
    expect(
      within(second!).getByRole('button', { name: 'Confirm delete' }),
    ).toBeInTheDocument();
  });
});

describe('GroupNotesPage remove group chip', () => {
  it('removes the group from a multi-group note without confirmation', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockResolvedValue({
      id: 'note-2',
      content: 'fix the sink',
      createdAt: '2026-10-13T09:30:00.000Z',
      groups: [{ id: 'group-1', name: 'home' }],
    });
    renderPage();
    const [, second] = await findCards();

    await user.click(
      within(second!).getByRole('button', { name: 'Remove group @errands' }),
    );

    expect(mockedUpdateNote).toHaveBeenCalledWith(
      'note-2',
      'fix the sink @home',
    );
    expect(screen.queryByText('@errands')).not.toBeInTheDocument();
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });

  it('hides the remove button on the last remaining group', async () => {
    renderPage();
    const [first] = await findCards();

    expect(
      within(first!).queryByRole('button', { name: /Remove group/ }),
    ).not.toBeInTheDocument();
  });

  it('drops the note from the list when its page group is removed', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockResolvedValue({
      id: 'note-2',
      content: 'fix the sink',
      createdAt: '2026-10-13T09:30:00.000Z',
      groups: [{ id: 'group-2', name: 'errands' }],
    });
    renderPage();
    const [, second] = await findCards();

    await user.click(
      within(second!).getByRole('button', { name: 'Remove group @home' }),
    );

    expect(mockedUpdateNote).toHaveBeenCalledWith(
      'note-2',
      'fix the sink @errands',
    );
    expect(screen.queryByText('fix the sink')).not.toBeInTheDocument();
    expect(screen.getByText('1 note')).toBeInTheDocument();
  });

  it('keeps the chip and shows the error when removing a group fails', async () => {
    const user = userEvent.setup();
    mockedUpdateNote.mockRejectedValue(new Error('Database is down'));
    renderPage();
    const [, second] = await findCards();

    await user.click(
      within(second!).getByRole('button', { name: 'Remove group @errands' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Database is down',
    );
    expect(within(second!).getByText('@errands')).toBeInTheDocument();
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });
});

describe('GroupNotesPage delete errors', () => {
  it('keeps the note and shows the API error when the delete fails', async () => {
    const user = userEvent.setup();
    mockedDeleteNote.mockRejectedValue(new Error('Note not found'));
    renderPage();
    const [first] = await findCards();

    await user.click(
      within(first!).getByRole('button', { name: 'Delete note' }),
    );
    await user.click(
      within(first!).getByRole('button', { name: 'Confirm delete' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Note not found',
    );
    expect(within(first!).getByText('buy coffee')).toBeInTheDocument();
    expect(
      within(first!).getByRole('button', { name: 'Delete note' }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });

  it('falls back to a generic message when the delete fails without an error', async () => {
    const user = userEvent.setup();
    mockedDeleteNote.mockRejectedValue('boom');
    renderPage();
    const [first] = await findCards();

    await user.click(
      within(first!).getByRole('button', { name: 'Delete note' }),
    );
    await user.click(
      within(first!).getByRole('button', { name: 'Confirm delete' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not delete the note',
    );
  });
});
