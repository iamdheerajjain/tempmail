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
    <section className="hairline overflow-hidden rounded-xl border border-zinc-950/8 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/8 dark:bg-[#19191b] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      {selectedAddress && !search && (
        <div className="hairline flex flex-wrap items-start justify-between gap-3 border-b border-zinc-950/8 p-4 dark:border-white/8">
          <div className="min-w-0">
            <p className="truncate font-mono text-sm font-medium text-[#171717] dark:text-[#ededed]">
              {selectedAddress.address}
            </p>
            <p className="mt-1 text-xs tracking-[0.01em] text-[#525252] dark:text-[#a1a1a6]">
              {selectedAddress.label ? `For ${selectedAddress.label} · ` : ''}
              {selectedAddress.expiresAt === null
                ? 'Never expires'
                : new Date(selectedAddress.expiresAt).getTime() > now
                  ? `Expires ${formatRelativeTime(selectedAddress.expiresAt, now)}`
                  : `Expired ${formatRelativeTime(selectedAddress.expiresAt, now)}`}
            </p>
            {copyError && <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">{copyError}</p>}
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={selectedAddress.address}
              onCopyError={(msg) => setCopyError(msg)}
            />
            <button
              type="button"
              onClick={() => onRemoveAddress(selectedAddress.address)}
              className="pressable hairline inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200/70 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
            >
              <TrashIcon className="size-4 shrink-0 text-[#737373] dark:text-[#85858b]" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {messages.length === 0 ? (
        <div className="p-6 text-sm text-[#525252] dark:text-[#a1a1a6]">
          {search ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>Nothing matches &ldquo;{search}&rdquo;</span>
              <button
                type="button"
                onClick={onClearSearch}
                className="pressable hairline inline-flex h-8 items-center rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 hover:bg-zinc-200/70 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
              >
                Clear search
              </button>
            </div>
          ) : selectedAddress ? (
            <div className="flex animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] flex-col items-center py-6 text-center">
              <div className="hairline flex size-10 items-center justify-center rounded-xl border border-zinc-950/8 bg-[#f4f4f5] dark:border-white/8 dark:bg-[#232325]">
                <span
                  aria-hidden="true"
                  className="inline-block size-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600 dark:border-zinc-700 dark:border-t-blue-500"
                />
              </div>
              <p className="mt-3 text-sm font-medium text-[#171717] dark:text-[#ededed]">
                Waiting for mail
              </p>
              <p className="mt-1 max-w-full truncate font-mono text-xs text-[#525252] dark:text-[#a1a1a6]">
                {selectedAddress.address}
              </p>
              {isWaitingLong && (
                <p className="mt-3 max-w-sm text-xs leading-5 text-[#737373] dark:text-[#85858b]">
                  Nothing yet? Ask the site to send it again, look in Other mail, or try another address type.
                </p>
              )}
            </div>
          ) : (
            <div className="flex animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] flex-col items-center py-6 text-center">
              <div className="hairline flex size-10 items-center justify-center rounded-xl border border-zinc-950/8 bg-[#f4f4f5] text-[#737373] dark:border-white/8 dark:bg-[#232325] dark:text-[#85858b]">
                <EnvelopeIcon className="size-4" />
              </div>
              <p className="mt-3 text-sm font-medium text-[#171717] dark:text-[#ededed]">
                {!hasAnyAddress ? 'Generate an address to start' : 'No emails in the last 24 hours'}
              </p>
              <p className="mt-1 text-xs text-[#737373] dark:text-[#85858b]">
                {!hasAnyAddress
                  ? 'Create a temporary address above and paste it into any sign-up form'
                  : 'New messages will appear here automatically'}
              </p>
            </div>
          )}
        </div>
      ) : (
        <ul className="hairline divide-y divide-zinc-950/8 dark:divide-white/8">
          {messages.map((message) => (
            <MessageRow key={message.id} message={message} now={now} onOpen={onOpenMessage} />
          ))}
        </ul>
      )}
    </section>
  );
}
