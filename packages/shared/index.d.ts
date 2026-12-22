export type ConnectionState = 'not_connected' | 'connected' | 'reconnect_required';

export interface StatusResponse {
  connection: ConnectionState;
  /** The connected Gmail address, or null when not connected. */
  emailAddress: string | null;
  /** The domain for own-domain addresses, or null when that is not set up. */
  ownDomain: string | null;
}

export interface MessageLink {
  url: string;
  /** Button text taken from the email, such as "Verify email". */
  label: string;
  /** Where the link really goes, such as "accounts.example.com". */
  host: string;
}

export interface MessageSummary {
  id: string;
  from: { name: string; address: string };
  subject: string;
  snippet: string;
  /** ISO 8601 in UTC. */
  receivedAt: string;
  /** Every address this email may have been sent to, in lowercase. */
  recipients: string[];
  /** Best guess at the verification code, or null. */
  code: string | null;
  /** Best guess at the verification link, or null. */
  link: MessageLink | null;
  inSpam: boolean;
  attachmentNames: string[];
}

export interface MessageDetail extends MessageSummary {
  text: string;
  /** The original HTML. Untrusted: only ever show it inside EmailFrame. */
  html: string | null;
}

export interface MessagesResponse {
  /** Newest first. */
  messages: MessageSummary[];
  /** When Gmail was last checked. ISO 8601 in UTC. */
  checkedAt: string;
}

/** Phase 7 only. */
export interface BlockedAddressesResponse {
  addresses: string[];
}

export type ApiErrorCode =
  | 'NOT_CONNECTED'
  | 'RECONNECT_REQUIRED'
  | 'GMAIL_API_DISABLED'
  | 'GMAIL_BUSY'
  | 'GMAIL_UNAVAILABLE'
  | 'MESSAGE_NOT_FOUND'
  | 'CLOUDFLARE_ERROR'
  | 'FORBIDDEN'
  | 'TOO_MANY_REQUESTS'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'INTERNAL';

export interface ApiErrorResponse {
  error: { code: ApiErrorCode; message: string };
}
