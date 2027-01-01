import type { SyncNote } from '../api';

export type { SyncNote };

export type LocalOperation =
  | { op: 'createNote'; content: string }
  | { op: 'listNotes'; group: string }
  | { op: 'updateNote'; noteId: string; content: string }
  | { op: 'deleteNote'; noteId: string }
  | { op: 'listGroups' }
  | { op: 'deleteGroup'; groupId: string }
  | { op: 'readAllNotes' }
  | { op: 'readSyncNote'; noteId: string }
  | { op: 'applyServerNotes'; notes: SyncNote[] }
  | { op: 'clearUserData' }
  | { op: 'migrateLegacyUser'; legacyUserId: string }
  | { op: 'protocolProbe' };

// Answered only by workers that understand the current protocol. A legacy
// worker never produces this result, which lets clearUserData tell a real
// wipe apart from a silent no-op in an older leader tab.
export const PROTOCOL_PROBE_RESULT = 'flashnotes-protocol-v2';

export const STORAGE_UNAVAILABLE =
  'Local storage is unavailable. This browser cannot open the local notes database.';

export type WorkerRequest = LocalOperation & {
  requestId: number;
  userId: string;
};

export type WorkerResponse =
  | { requestId: number; ok: true; result: unknown }
  | { requestId: number; ok: false; error: string };

// Tab <-> SharedWorker-router messages. The router owns no storage: the
// first tab to say hello leads and runs the database worker; every other
// tab relays its requests through the router to the leader.
export type TabToRouter =
  | { kind: 'hello'; tabId: string }
  | { kind: 'claim'; tabId: string }
  | {
      kind: 'request';
      tabId: string;
      requestId: number;
      request: WorkerRequest;
    }
  | {
      kind: 'response';
      tabId: string;
      requestId: number;
      response: WorkerResponse;
    };

export type RouterToTab =
  | { kind: 'role'; leader: boolean; leaderTabId: string | null }
  | {
      kind: 'request';
      tabId: string;
      requestId: number;
      request: WorkerRequest;
    }
  | {
      kind: 'response';
      tabId: string;
      requestId: number;
      response: WorkerResponse;
    };
