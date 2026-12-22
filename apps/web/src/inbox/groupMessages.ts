import type { MessageSummary } from '@temp-inbox/shared';

export interface MessageGroups {
  byAddress: Map<string, MessageSummary[]>;
  /** Emails that match none of the saved addresses. */
  other: MessageSummary[];
}

export function groupMessages(messages: MessageSummary[], addresses: string[]): MessageGroups {
  const byAddress = new Map<string, MessageSummary[]>(addresses.map((address) => [address, []]));
  const other: MessageSummary[] = [];

  for (const message of messages) {
    const group = message.recipients.map((recipient) => byAddress.get(recipient)).find((found) => found !== undefined);
    (group ?? other).push(message);
  }
  return { byAddress, other };
}
