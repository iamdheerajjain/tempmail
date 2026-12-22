import type { gmail_v1 } from '@googleapis/gmail';
import type { MessageDetail } from '@temp-inbox/shared';
import { extractCode } from './extract-code.js';
import { extractLink } from './extract-link.js';
import { htmlToPlainText, tidyText } from './html-to-plain-text.js';

type Part = gmail_v1.Schema$MessagePart;

const MAX_BODY_LENGTH = 1_000_000;
const RECIPIENT_HEADERS = ['to', 'cc', 'delivered-to', 'x-original-to', 'x-forwarded-to', 'envelope-to'];
const EMAIL_ADDRESS =
  /(?<![a-z0-9.!#$%&'*+/=?^_`{|}~-])[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;

/** Turns a Gmail API message into what the app needs, or null if it should not be shown. */
export function parseMessage(message: gmail_v1.Schema$Message): MessageDetail | null {
  const { id, payload } = message;
  const labels = message.labelIds ?? [];
  // An email you send to yourself is both SENT and INBOX, and should be shown.
  const isOutgoing = labels.includes('SENT') && !labels.includes('INBOX');
  if (!id || !payload || isOutgoing || labels.includes('DRAFT')) return null;

  const parts = flattenParts(payload);
  const html = joinBodies(parts, 'text/html');
  const htmlText = html ? htmlToPlainText(html) : '';
  const plainText = tidyText(joinBodies(parts, 'text/plain'));
  const subject = headerValues(payload, 'subject')[0] ?? '';

  return {
    id,
    from: parseSender(headerValues(payload, 'from')[0] ?? ''),
    subject: subject || '(no subject)',
    snippet: makeSnippet(htmlText || plainText),
    receivedAt: new Date(Number(message.internalDate ?? Date.now())).toISOString(),
    recipients: findRecipients(payload),
    // The plain text version is cleaner for codes. The HTML version has better link names.
    code: extractCode(subject, plainText) ?? extractCode(subject, htmlText),
    link: extractLink(htmlText) ?? extractLink(plainText),
    inSpam: labels.includes('SPAM'),
    attachmentNames: parts.flatMap((part) =>
      part.filename && headerValues(part, 'content-id').length === 0 ? [part.filename] : [],
    ),
    text: plainText || htmlText,
    html: html || null,
  };
}

function flattenParts(part: Part): Part[] {
  // Do not look inside an email that is attached to this one.
  if (part.mimeType === 'message/rfc822') return [];
  return [part, ...(part.parts ?? []).flatMap(flattenParts)];
}

function headerValues(part: Part, name: string): string[] {
  return (part.headers ?? []).flatMap((header) =>
    header.name?.toLowerCase() === name && header.value ? [header.value] : [],
  );
}

function joinBodies(parts: Part[], mimeType: string): string {
  return parts
    .filter((part) => part.mimeType === mimeType && !part.filename && part.body?.data)
    .map(decodeBody)
    .join('\n')
    .slice(0, MAX_BODY_LENGTH);
}

function decodeBody(part: Part): string {
  const bytes = Buffer.from(part.body?.data ?? '', 'base64url');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // Not UTF-8, so use the character set the email declares.
    const contentType = headerValues(part, 'content-type')[0] ?? '';
    const charset = /charset="?([^";\s]+)/i.exec(contentType)?.[1] ?? 'windows-1252';
    try {
      return new TextDecoder(charset).decode(bytes);
    } catch {
      return bytes.toString('utf8');
    }
  }
}

function parseSender(value: string): { name: string; address: string } {
  const address = value.match(EMAIL_ADDRESS)?.at(-1) ?? value;
  const name = value
    .replace(/<[^<>]*>/, '')
    .replaceAll('"', '')
    .trim();
  return { name: name || address, address };
}

/** Looks in several headers, because senders and forwarders do not all use the same one. */
function findRecipients(payload: Part): string[] {
  const values = RECIPIENT_HEADERS.flatMap((name) => headerValues(payload, name));
  // Mail servers note the delivery address as: for <someone@example.com>
  const received = headerValues(payload, 'received').flatMap((value) => value.match(/\bfor\s+<[^<>]+>/gi) ?? []);
  const found = [...values, ...received].flatMap((value) => value.match(EMAIL_ADDRESS) ?? []);
  return [...new Set(found.map((address) => address.toLowerCase()))];
}

function makeSnippet(text: string): string {
  return text
    .slice(0, 5_000)
    .replace(/\[?https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}
