import type { ConnectionState } from '@temp-inbox/shared';
import { useState } from 'react';
import { useLastCheck } from '../inbox/useInbox';
import { formatFullDateTime, formatRelativeTime } from '../shared/formatTime';
import { AlertCircleIcon, EnvelopeIcon } from '../shared/Icons';
import { useDisconnect } from './useConnection';

interface ConnectionBarProps {
  connection: Exclude<ConnectionState, 'not_connected'>;
  emailAddress: string | null;
  now: number;
}

export function ConnectionBar({ connection, emailAddress, now }: ConnectionBarProps) {
  const [confirming, setConfirming] = useState(false);
  const disconnect = useDisconnect();
  const { data: checkedAt } = useLastCheck();
  const isConnected = connection === 'connected';

  return (
    <header className="translucent-bar hairline sticky top-0 z-10 border-b border-zinc-950/8 bg-white/75 backdrop-blur-xl backdrop-saturate-[1.8] dark:border-white/8 dark:bg-[#19191b]/75">
      <div className="mx-auto flex min-h-14 max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
          <div className="flex items-center gap-2">
            <EnvelopeIcon className="size-4 text-[#737373] dark:text-[#85858b]" />
            <span className="text-base leading-none font-medium tracking-[-0.01em] text-[#171717] dark:text-[#ededed]">
              Temp Inbox
            </span>
          </div>

          {emailAddress && (
            <div className="hairline flex items-center gap-2 border-l border-zinc-950/8 pl-4 text-sm leading-5 text-[#525252] dark:border-white/8 dark:text-[#a1a1a6]">
              <span
                aria-hidden="true"
                className={`size-2 rounded-full transition-colors duration-200 ${
                  isConnected ? 'bg-[#16a34a] dark:bg-[#4cc38a]' : 'bg-amber-500 dark:bg-amber-400'
                }`}
              />
              <span className="truncate">{emailAddress}</span>
            </div>
          )}

          {checkedAt && (
            <span
              title={formatFullDateTime(checkedAt)}
              className="text-xs tracking-[0.01em] text-[#737373] dark:text-[#85858b]"
            >
              Checked {formatRelativeTime(checkedAt, now)}
            </span>
          )}
        </div>

        <div className="flex min-h-8 items-center gap-2">
          {confirming ? (
            <div className="flex animate-[enter_160ms_cubic-bezier(0.22,1,0.36,1)_both] items-center gap-2">
              <span className="mr-1 text-sm text-[#525252] dark:text-[#a1a1a6]">Disconnect?</span>
              <button
                type="button"
                disabled={disconnect.isPending}
                onClick={() => disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) })}
                className="pressable inline-flex h-8 items-center rounded-lg bg-[#dc2626] px-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-[background-color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#b91c1c] active:scale-[0.97] active:duration-75 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626] dark:bg-[#e5484d] dark:hover:bg-[#dc2626]"
              >
                {disconnect.isPending ? 'Disconnecting' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={disconnect.isPending}
                onClick={() => setConfirming(false)}
                className="pressable hairline inline-flex h-8 items-center rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200/70 active:scale-[0.97] active:duration-75 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="pressable hairline inline-flex h-8 items-center rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200/70 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
            >
              Disconnect
            </button>
          )}
        </div>
      </div>

      {disconnect.error && (
        <div
          role="alert"
          className="animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] border-t border-[#dc2626]/20 bg-[#dc2626]/6 px-4 py-2 text-sm text-[#991b1b] sm:px-6 dark:border-[#e5484d]/25 dark:bg-[#e5484d]/10 dark:text-[#fca5a5]"
        >
          <div className="mx-auto flex max-w-5xl items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0 text-[#dc2626] dark:text-[#e5484d]" />
            <span>{disconnect.error.message}</span>
          </div>
        </div>
      )}
    </header>
  );
}
