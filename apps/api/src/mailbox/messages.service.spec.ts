import type { gmail_v1 } from '@googleapis/gmail';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiException } from '../common/api-exception.js';
import type { GoogleAuthService } from './google-auth.service.js';
import { MessagesService } from './messages.service.js';

function makeRawMessage(id: string, subject: string, receivedMs: number): gmail_v1.Schema$Message {
  return {
    id,
    labelIds: ['INBOX'],
    internalDate: String(receivedMs),
    payload: {
      mimeType: 'text/plain',
      headers: [
        { name: 'From', value: 'Acme <auth@acme.example>' },
        { name: 'To', value: 'temp@gmail.com' },
        { name: 'Subject', value: subject },
      ],
      body: { data: Buffer.from('Your code is 482913', 'utf8').toString('base64url') },
    },
  };
}

function createFakeGoogle(
  listImpl: (params: { labelIds?: string[] }) => Promise<{ data: { messages?: { id?: string }[] } }>,
  getImpl: (params: { id: string }) => Promise<{ data: gmail_v1.Schema$Message }>,
) {
  const markReconnectRequired = vi.fn();
  const gmailClient = vi.fn(() => ({
    users: {
      messages: {
        list: vi.fn(listImpl),
        get: vi.fn(getImpl),
      },
    },
  })) as unknown as () => gmail_v1.Gmail;

  const google = { gmailClient, markReconnectRequired } as unknown as GoogleAuthService;
  return { google, markReconnectRequired };
}

describe('MessagesService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('downloads each email only once across several checks', async () => {
    const getImpl = vi.fn(async ({ id }: { id: string }) => ({
      data: makeRawMessage(id, 'Verify', Date.now()),
    }));
    const { google } = createFakeGoogle(
      async ({ labelIds }) => ({ data: { messages: labelIds ? [] : [{ id: 'm1' }] } }),
      getImpl,
    );
    const service = new MessagesService(google);

    await service.list();
    vi.advanceTimersByTime(4_000);
    await service.list();

    expect(getImpl).toHaveBeenCalledTimes(1);
  });

  it('shares one check when two calls happen at the same moment', async () => {
    let listCalls = 0;
    const { google } = createFakeGoogle(
      async ({ labelIds }) => {
        listCalls++;
        return { data: { messages: labelIds ? [] : [{ id: 'm1' }] } };
      },
      async ({ id }) => ({ data: makeRawMessage(id, 'Verify', Date.now()) }),
    );
    const service = new MessagesService(google);

    const [a, b] = await Promise.all([service.list(), service.list()]);
    expect(a.messages).toHaveLength(1);
    expect(b.messages).toHaveLength(1);
    expect(listCalls).toBe(2); // 1 inbox list + 1 spam list for a single sync
  });

  it('drops emails that disappear from Gmail list', async () => {
    let present = true;
    const { google } = createFakeGoogle(
      async ({ labelIds }) => ({
        data: { messages: labelIds || !present ? [] : [{ id: 'm1' }] },
      }),
      async ({ id }) => ({ data: makeRawMessage(id, 'Verify', Date.now()) }),
    );
    const service = new MessagesService(google);

    expect((await service.list()).messages).toHaveLength(1);
    present = false;
    vi.advanceTimersByTime(4_000);
    expect((await service.list()).messages).toHaveLength(0);
  });

  it('marks emails in the spam list with inSpam: true', async () => {
    const { google } = createFakeGoogle(
      async ({ labelIds }) => ({
        data: { messages: labelIds ? [{ id: 'spam-1' }] : [{ id: 'inbox-1' }] },
      }),
      async ({ id }) => ({ data: makeRawMessage(id, id, Date.now()) }),
    );
    const service = new MessagesService(google);

    const { messages } = await service.list();
    expect(messages.find((m) => m.id === 'spam-1')?.inSpam).toBe(true);
    expect(messages.find((m) => m.id === 'inbox-1')?.inSpam).toBe(false);
  });

  it('discards emails arriving after clear() from an older check', async () => {
    let resolveList!: (value: { data: { messages: { id: string }[] } }) => void;
    const { google } = createFakeGoogle(
      ({ labelIds }) =>
        labelIds
          ? Promise.resolve({ data: { messages: [] } })
          : new Promise((resolve) => {
              resolveList = resolve;
            }),
      async ({ id }) => ({ data: makeRawMessage(id, 'Old', Date.now()) }),
    );
    const service = new MessagesService(google);

    const pending = service.list();
    service.clear();
    resolveList({ data: { messages: [{ id: 'old-1' }] } });

    const result = await pending;
    expect(result.messages).toHaveLength(0);
  });

  it('converts invalid_grant into RECONNECT_REQUIRED and calls markReconnectRequired()', async () => {
    const { google, markReconnectRequired } = createFakeGoogle(
      async () => {
        throw { response: { status: 400, data: { error: 'invalid_grant' } } };
      },
      async () => ({ data: {} }),
    );
    const service = new MessagesService(google);

    const err = await service.list().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiException);
    expect((err as ApiException).code).toBe('RECONNECT_REQUIRED');
    expect(markReconnectRequired).toHaveBeenCalledOnce();
  });
});
