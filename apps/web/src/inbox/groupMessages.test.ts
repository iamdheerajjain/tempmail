import type { MessageSummary } from '@temp-inbox/shared';
import { describe, expect, it } from 'vitest';
import { groupMessages } from './groupMessages';

function makeMessage(id: string, recipients: string[]): MessageSummary {
  return {
    id,
    from: { name: 'Acme', address: 'auth@acme.example' },
    subject: 'Verify',
    snippet: 'Your code is 123456',
    receivedAt: '2026-12-22T10:00:00.000Z',
    recipients,
    code: '123456',
    link: null,
    inSpam: false,
    attachmentNames: [],
  };
}

describe('groupMessages', () => {
  it('routes exact recipient matches to their address and unmatched mail to other', () => {
    const dotAddr = 'j.doe@gmail.com';
    const tagAddr = 'jdoe+shop-k3f9@gmail.com';
    const messages = [
      makeMessage('1', [dotAddr]),
      makeMessage('2', [tagAddr]),
      makeMessage('3', ['jdoe@gmail.com']),
    ];

    const groups = groupMessages(messages, [dotAddr, tagAddr]);
    expect(groups.byAddress.get(dotAddr)?.map((m) => m.id)).toEqual(['1']);
    expect(groups.byAddress.get(tagAddr)?.map((m) => m.id)).toEqual(['2']);
    expect(groups.other.map((m) => m.id)).toEqual(['3']);
  });
});
