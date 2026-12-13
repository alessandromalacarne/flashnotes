import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  broadcastNotesChanged,
  notifyNotesChanged,
  setNotesChangedUserIdProvider,
  subscribeNotesChanged,
} from './notes-changed';

// Delivers synchronously to every other instance with the same name, the
// way a real BroadcastChannel never echoes back to its poster. Instances
// stay registered for the file: the module's channel is a singleton.
class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  readonly posted: unknown[] = [];
  readonly name: string;

  constructor(name: string) {
    this.name = name;
    FakeBroadcastChannel.instances.push(this);
  }

  postMessage(message: unknown): void {
    this.posted.push(message);
    for (const other of FakeBroadcastChannel.instances) {
      if (other !== this && other.name === this.name) {
        other.onmessage?.({ data: message } as MessageEvent);
      }
    }
  }
}

beforeEach(() => {
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  setNotesChangedUserIdProvider(() => 'user-1');
});

describe('notes-changed', () => {
  it('notifies local listeners and broadcasts the current user id', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeNotesChanged(listener);
    const channel = FakeBroadcastChannel.instances[0]!;
    const postedBefore = channel.posted.length;

    notifyNotesChanged();
    expect(listener).toHaveBeenCalledTimes(1);

    broadcastNotesChanged();
    expect(channel.posted.slice(postedBefore)).toEqual([{ userId: 'user-1' }]);

    unsubscribe();
    notifyNotesChanged();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('notifies on another tab message for the same user only', () => {
    const listener = vi.fn();
    subscribeNotesChanged(listener);
    const otherTab = new FakeBroadcastChannel(
      FakeBroadcastChannel.instances[0]!.name,
    );

    otherTab.postMessage({ userId: 'user-1' });
    expect(listener).toHaveBeenCalledTimes(1);

    otherTab.postMessage({ userId: 'user-2' });
    otherTab.postMessage({ nope: true });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
