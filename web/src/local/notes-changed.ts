// Tabs tell each other when the shared local database changed, so open
// pages can re-read instead of serving what they loaded at mount. The store
// supplies which database the messages belong to: a tab only hears about
// changes to its own database, never another account's.
type Listener = () => void;
type UserIdProvider = () => string;

const CHANNEL_NAME = 'flashnotes-notes-changed';

const listeners = new Set<Listener>();
let channel: BroadcastChannel | null = null;
let userIdProvider: UserIdProvider = () => '';

export function setNotesChangedUserIdProvider(provider: UserIdProvider): void {
  userIdProvider = provider;
}

// Listeners fire for changes applied in this tab and reported by other
// tabs. Own mutations are not reported locally: the originating page
// already updated itself, and other tabs hear about those by broadcast.
export function subscribeNotesChanged(listener: Listener): () => void {
  listeners.add(listener);
  channelFor();
  return () => {
    listeners.delete(listener);
  };
}

export function notifyNotesChanged(): void {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch {
      // A broken listener must not fail a write that already landed.
    }
  }
}

export function broadcastNotesChanged(): void {
  try {
    channelFor()?.postMessage({ userId: userIdProvider() });
  } catch {
    // The channel is gone; pages in other tabs re-read on their next mount.
  }
}

function channelFor(): BroadcastChannel | null {
  if (channel) {
    return channel;
  }
  if (typeof BroadcastChannel === 'undefined') {
    return null;
  }

  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (
        isNotesChangedMessage(event.data) &&
        event.data.userId === userIdProvider()
      ) {
        notifyNotesChanged();
      }
    };
  } catch {
    channel = null;
  }
  return channel;
}

function isNotesChangedMessage(data: unknown): data is { userId: string } {
  return (
    typeof data === 'object' &&
    data !== null &&
    'userId' in data &&
    typeof (data as { userId: unknown }).userId === 'string'
  );
}
