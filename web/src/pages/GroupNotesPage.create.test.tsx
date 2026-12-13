import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNote, listNotes, type Group, type Note } from '../local/store';
import { GroupNotesPage } from './GroupNotesPage';

vi.mock('../local/store', () => ({
  setMutationSync: vi.fn(),
  createNote: vi.fn(),
  deleteNote: vi.fn(),
  listNotes: vi.fn(),
  subscribeNotesChanged: vi.fn(() => () => undefined),
  updateNote: vi.fn(),
}));

const mockedCreateNote = vi.mocked(createNote);
const mockedListNotes = vi.mocked(listNotes);

function newHomeNote(
  groups: Group[] = [{ id: 'group-1', name: 'home' }],
): Note {
  return {
    id: 'note-3',
    content: 'water the plants',
    createdAt: '2026-10-15T10:00:00.000Z',
    updatedAt: '2026-10-15T10:00:00.000Z',
    groups,
  };
}

const notes = [
  {
    id: 'note-1',
    content: 'buy coffee',
    createdAt: '2026-10-14T12:00:00.000Z',
    updatedAt: '2026-10-14T12:00:00.000Z',
    groups: [{ id: 'group-1', name: 'home' }],
  },
  {
    id: 'note-2',
    content: 'fix the sink',
    createdAt: '2026-10-13T09:30:00.000Z',
    updatedAt: '2026-10-13T09:30:00.000Z',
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
});

describe('GroupNotesPage create and the group match', () => {
  it('matches the page group ignoring case', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue(newHomeNote());
    renderPage('/group/Home');
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.type(textarea, 'water the plants @Home{Shift>}{Enter}{/Shift}');

    expect(mockedCreateNote).toHaveBeenCalledWith('water the plants @Home');
    expect(await findCards()).toHaveLength(3);
  });

  it('matches the page group ignoring unicode normal form', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue(
      newHomeNote([{ id: 'group-1', name: 'caf\u00e9' }]),
    );
    renderPage(`/group/${encodeURIComponent('cafe\u0301')}`);
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.type(
      textarea,
      'water the plants @caf\u00e9{Shift>}{Enter}{/Shift}',
    );

    expect(await findCards()).toHaveLength(3);
  });

  it('adds a note that carries the page group along with other groups', async () => {
    const user = userEvent.setup();
    mockedCreateNote.mockResolvedValue(
      newHomeNote([
        { id: 'group-9', name: 'other' },
        { id: 'group-1', name: 'home' },
      ]),
    );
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
    mockedCreateNote.mockResolvedValue(
      newHomeNote([{ id: 'group-9', name: 'other' }]),
    );
    renderPage();
    const textarea = await screen.findByRole('textbox', { name: 'New note' });

    await user.clear(textarea);
    await user.type(textarea, 'water the plants @other{Shift>}{Enter}{/Shift}');

    await waitFor(() => expect(mockedCreateNote).toHaveBeenCalledTimes(1));
    expect(await findCards()).toHaveLength(2);
    expect(screen.getByText('2 notes')).toBeInTheDocument();
  });
});
