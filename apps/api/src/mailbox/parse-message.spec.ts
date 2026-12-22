import type { gmail_v1 } from '@googleapis/gmail';
import { describe, expect, it } from 'vitest';
import { parseMessage } from './parse-message.js';

function encode(text: string): string {
  return Buffer.from(text, 'utf8').toString('base64url');
}

describe('parseMessage', () => {
  it('parses sender, subject, recipients, code, link, spam, and attachments', () => {
    const message: gmail_v1.Schema$Message = {
      id: 'msg-1',
      labelIds: ['INBOX', 'SPAM'],
      internalDate: '1700000000000',
      payload: {
        headers: [
          { name: 'From', value: '"Acme Auth" <no-reply@acme.example>' },
          { name: 'To', value: 'user.name+test@gmail.com' },
          { name: 'Subject', value: 'Verify your account' },
        ],
        parts: [
          {
            mimeType: 'text/plain',
            body: { data: encode('Your code is 482913.') },
          },
          {
            mimeType: 'text/html',
            body: { data: encode('<p><a href="https://acme.example/verify?token=abc">Verify email</a></p>') },
          },
          {
            mimeType: 'application/pdf',
            filename: 'receipt.pdf',
            headers: [],
            body: {},
          },
        ],
      },
    };

    const parsed = parseMessage(message);
    expect(parsed).not.toBeNull();
    expect(parsed?.from).toEqual({ name: 'Acme Auth', address: 'no-reply@acme.example' });
    expect(parsed?.subject).toBe('Verify your account');
    expect(parsed?.recipients).toEqual(['user.name+test@gmail.com']);
    expect(parsed?.code).toBe('482913');
    expect(parsed?.link?.url).toBe('https://acme.example/verify?token=abc');
    expect(parsed?.inSpam).toBe(true);
    expect(parsed?.attachmentNames).toEqual(['receipt.pdf']);
  });

  it('ignores outgoing and draft messages', () => {
    expect(parseMessage({ id: '1', labelIds: ['SENT'], payload: { headers: [] } })).toBeNull();
    expect(parseMessage({ id: '2', labelIds: ['DRAFT', 'INBOX'], payload: { headers: [] } })).toBeNull();
  });

  it('survives 50,000 nested <div> tags in under a second', () => {
    const html = `${'<div>'.repeat(50_000)}Your code is 482913${'</div>'.repeat(50_000)}`;
    const started = performance.now();
    const parsed = parseMessage({
      id: 'deep',
      labelIds: ['INBOX'],
      payload: {
        mimeType: 'text/html',
        headers: [{ name: 'Subject', value: 'Verify' }],
        body: { data: encode(html) },
      },
    });
    expect(performance.now() - started).toBeLessThan(1_000);
    expect(parsed).not.toBeNull();
  });

  it('survives 1,000,000 letters in the To header in under a second', () => {
    const started = performance.now();
    const parsed = parseMessage({
      id: 'long-to',
      labelIds: ['INBOX'],
      payload: {
        mimeType: 'text/plain',
        headers: [
          { name: 'To', value: 'a'.repeat(1_000_000) },
          { name: 'Subject', value: 'Hello' },
        ],
        body: { data: encode('Hi') },
      },
    });
    expect(performance.now() - started).toBeLessThan(1_000);
    expect(parsed).not.toBeNull();
  });
});
