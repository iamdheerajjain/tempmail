import { Injectable } from '@nestjs/common';
import type { gmail_v1 } from '@googleapis/gmail';
import type { MessageDetail, MessagesResponse, MessageSummary } from '@temp-inbox/shared';
import { ApiException } from '../common/api-exception.js';
import { GoogleAuthService } from './google-auth.service.js';
import { toApiException } from './google-error.js';
import { parseMessage } from './parse-message.js';

const LOOKBACK_SECONDS = 24 * 60 * 60;
const MAX_INBOX_MESSAGES = 50;
const MAX_SPAM_MESSAGES = 20;
const MIN_SYNC_GAP_MS = 3_000;
const PARALLEL_DOWNLOADS = 5;

@Injectable()
export class MessagesService {
  /** Keyed by Gmail message ID. Null marks an email that was downloaded but should not be shown. */
  private cache = new Map<string, MessageDetail | null>();
  private checkedAt = 0;
  private cachedMailbox: string | null = null;
  private runningSync: Promise<void> | null = null;

  constructor(private readonly google: GoogleAuthService) {}

  async list(): Promise<MessagesResponse> {
    await this.syncIfStale();
    const messages = [...this.cache.values()]
      .filter((message) => message !== null)
      .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
      .map(toSummary);
    return { messages, checkedAt: new Date(this.checkedAt).toISOString() };
  }

  async get(id: string): Promise<MessageDetail> {
    // After a restart the cache is empty, so check Gmail before giving up.
    if (!this.cache.has(id)) await this.syncIfStale();
    const message = this.cache.get(id);
    if (!message) throw new ApiException(404, 'MESSAGE_NOT_FOUND', 'This email is no longer in the inbox.');
    return message;
  }

  /** Forgets all emails. Call this when the account connects or disconnects. */
  clear(): void {
    this.cache = new Map();
    this.checkedAt = 0;
    this.cachedMailbox = null;
    this.runningSync = null;
  }

  /** Several tabs can ask at once. They share one check. */
  private syncIfStale(): Promise<void> {
    const currentMailbox = this.google.emailAddress;
    if (this.cachedMailbox !== currentMailbox) {
      this.clear();
      this.cachedMailbox = currentMailbox;
    }
    if (Date.now() - this.checkedAt < MIN_SYNC_GAP_MS) return Promise.resolve();
    if (!this.runningSync) {
      const run = this.sync().finally(() => {
        if (this.runningSync === run) this.runningSync = null;
      });
      this.runningSync = run;
    }
    return this.runningSync;
  }

  private async sync(): Promise<void> {
    const cacheAtStart = this.cache;
    try {
      const client = this.google.gmailClient();
      const [inboxIds, spamIds] = await Promise.all([listIds(client, false), listIds(client, true)]);
      const ids = [...new Set([...inboxIds, ...spamIds])];

      const downloads = await download(
        client,
        ids.filter((id) => !cacheAtStart.has(id)),
      );

      // The account changed while this was running, so these emails belong to the old one.
      if (this.cache !== cacheAtStart) return;

      // Rebuilding from the lists drops emails that got too old or were deleted in Gmail.
      this.cache = new Map(
        ids.map((id) => {
          const message = downloads.get(id) ?? cacheAtStart.get(id) ?? null;
          return [id, message && { ...message, inSpam: spamIds.includes(id) }];
        }),
      );
      this.checkedAt = Date.now();
    } catch (error) {
      const problem = toApiException(error);
      if (problem.code === 'RECONNECT_REQUIRED') this.google.markReconnectRequired();
      throw problem;
    }
  }
}

/** Gmail leaves out spam and trash unless asked. Verification emails often land in spam, so ask for it. */
async function listIds(client: gmail_v1.Gmail, inSpam: boolean): Promise<string[]> {
  const since = Math.floor(Date.now() / 1000) - LOOKBACK_SECONDS;
  const { data } = await client.users.messages.list({
    userId: 'me',
    q: `after:${since}`,
    maxResults: inSpam ? MAX_SPAM_MESSAGES : MAX_INBOX_MESSAGES,
    // `fields` asks Google to send only what the app uses.
    fields: 'messages/id',
    ...(inSpam ? { labelIds: ['SPAM'], includeSpamTrash: true } : {}),
  });
  return (data.messages ?? []).flatMap(({ id }) => (id ? [id] : []));
}

/** Gmail limits parallel requests per user, so download a few at a time. */
async function download(client: gmail_v1.Gmail, ids: string[]): Promise<Map<string, MessageDetail | null>> {
  const messages = new Map<string, MessageDetail | null>();
  for (let start = 0; start < ids.length; start += PARALLEL_DOWNLOADS) {
    const batch = ids.slice(start, start + PARALLEL_DOWNLOADS);
    await Promise.all(
      batch.map(async (id) => {
        const { data } = await client.users.messages.get({
          userId: 'me',
          id,
          format: 'full',
          fields: 'id,labelIds,internalDate,payload',
        });
        messages.set(id, parseMessage(data));
      }),
    );
  }
  return messages;
}

function toSummary({ text: _text, html: _html, ...summary }: MessageDetail): MessageSummary {
  return summary;
}
