import type { MessageSummary } from '@temp-inbox/shared';
import { useState } from 'react';
import type { SavedAddress } from '../addresses/addressStore';
import { CopyButton } from '../shared/CopyButton';
import { formatRelativeTime } from '../shared/formatTime';
import { EnvelopeIcon, TrashIcon } from '../shared/Icons';
import { MessageRow } from './MessageRow';

interface MessageListProps {
  messages: MessageSummary[];
  selectedAddress: SavedAddress | null;
  hasAnyAddress: boolean;
  search: string;
  onClearSearch: () => void;
  onRemoveAddress: (address: string) => void;
  onOpenMessage: (id: string) => void;
  now: number;
}

export function MessageList({
  messages,
  selectedAddress,
  hasAnyAddress,
  search,
  onClearSearch,
  onRemoveAddress,
  onOpenMessage,
  now,
}: MessageListProps) {
  const [copyError, setCopyError] = useState<string | null>(null);
  const isWaitingLong =
    selectedAddress !== null && now - new Date(selectedAddress.createdAt).getTime() >= 60_000;

  return (
    <section className="hairline overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] desktop:flex desktop:h-full desktop:min-h-0 desktop:flex-col dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      {selectedAddress && !search && (
        <div className="hairline flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-sm leading-5 font-medium text-foreground">
              {selectedAddress.address}
            </p>
            <p className="mt-1 text-xs leading-4 tracking-[0.01em] text-muted-foreground">
              {selectedAddress.label ? `For ${selectedAddress.label} · ` : ''}
              {selectedAddress.expiresAt === null
                ? 'Never expires'
                : new Date(selectedAddress.expiresAt).getTime() > now
                  ? `Expires ${formatRelativeTime(selectedAddress.expiresAt, now)}`
                  : `Expired ${formatRelativeTime(selectedAddress.expiresAt, now)}`}
            </p>
            {copyError && <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">{copyError}</p>}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <CopyButton
              text={selectedAddress.address}
              onCopyError={(msg) => setCopyError(msg)}
            />
            <button
              type="button"
              onClick={() => onRemoveAddress(selectedAddress.address)}
              className="pressable hairline inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
            >
              <TrashIcon className="size-4 shrink-0 text-muted-foreground" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {messages.length === 0 ? (
        <div className="p-6 sm:px-5 text-sm text-muted-foreground desktop:flex desktop:min-h-0 desktop:flex-1 desktop:flex-col desktop:justify-center">
          {search ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>Nothing matches &ldquo;{search}&rdquo;</span>
              <button
                type="button"
                onClick={onClearSearch}
                className="pressable hairline inline-flex h-10 items-center rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
              >
                Clear search
              </button>
            </div>
          ) : selectedAddress ? (
            <div className="flex min-h-56 animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] flex-col items-center justify-center py-6 text-center">
              <div className="hairline flex size-10 items-center justify-center rounded-xl border border-border bg-muted">
                <span
                  aria-hidden="true"
                  className="inline-block size-4 animate-spin rounded-full border-2 border-input border-t-primary"
                />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">
                Waiting for mail
              </p>
              <p className="mt-1 max-w-full truncate font-mono text-xs text-muted-foreground">
                {selectedAddress.address}
              </p>
              {isWaitingLong && (
                <p className="mt-3 max-w-sm text-xs leading-5 text-muted-foreground">
                  Nothing yet? Ask the site to send it again, look in Other mail, or try another address type.
                </p>
              )}
            </div>
          ) : (
            <div className="flex min-h-56 animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] flex-col items-center justify-center py-6 text-center">
              <div className="hairline flex size-10 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
                <EnvelopeIcon className="size-4" />
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">
                {!hasAnyAddress ? 'Generate an address to start' : 'No emails in the last 24 hours'}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {!hasAnyAddress
                  ? 'Create a temporary address above and paste it into any sign-up form'
                  : 'New messages will appear here automatically'}
              </p>
            </div>
          )}
        </div>
      ) : (
        <ul className="hairline divide-y divide-border desktop:min-h-0 desktop:flex-1 desktop:overflow-y-auto">
          {messages.map((message) => (
            <MessageRow key={message.id} message={message} now={now} onOpen={onOpenMessage} />
          ))}
        </ul>
      )}
    </section>
  );
}
