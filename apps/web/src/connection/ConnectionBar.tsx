import type { ConnectionState } from '@temp-inbox/shared';
import { useState } from 'react';
import { useLastCheck, useRefreshMessages } from '../inbox/useInbox';
import { formatFullDateTime, formatRelativeTime } from '../shared/formatTime';
import { AlertCircleIcon, EnvelopeIcon, RefreshIcon } from '../shared/Icons';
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
  const { isFetching, refresh } = useRefreshMessages();
  const isConnected = connection === 'connected';

  return (
    <header className="translucent-bar hairline sticky top-0 z-10 shrink-0 border-b border-border bg-card/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-[1.8]">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] py-2 pr-[max(1rem,env(safe-area-inset-right))] sm:gap-4 sm:px-6">
        <div
          className={`min-w-0 flex-1 items-center gap-x-3 gap-y-0.5 sm:flex sm:flex-nowrap sm:gap-x-4 ${
            confirming ? 'hidden sm:flex' : 'flex flex-col items-start sm:flex-row sm:items-center'
          }`}
        >
          <div className="flex shrink-0 items-center gap-2">
            <EnvelopeIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="text-sm leading-none font-medium tracking-[-0.01em] text-card-foreground sm:text-base">
              Temp Inbox
            </span>
          </div>

          {emailAddress && (
            <div className="hairline flex w-full min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground sm:w-auto sm:gap-2 sm:border-l sm:border-border sm:pl-4 sm:text-sm sm:leading-5">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full transition-colors duration-200 ${
                  isConnected ? 'bg-[#16a34a] dark:bg-[#4cc38a]' : 'bg-amber-500 dark:bg-amber-400'
                }`}
              />
              <span className="truncate">{emailAddress}</span>
            </div>
          )}

          {checkedAt && (
            <span
              title={formatFullDateTime(checkedAt)}
              className="hidden shrink-0 text-xs leading-5 tracking-[0.01em] tabular-nums text-muted-foreground md:inline"
            >
              Checked {formatRelativeTime(checkedAt, now)}
            </span>
          )}
        </div>

        <div className={`flex min-h-9 shrink-0 items-center gap-2 sm:min-h-8 ${confirming ? 'w-full justify-between sm:w-auto sm:justify-end' : ''}`}>
          {confirming ? (
            <div className="flex w-full animate-[enter_160ms_cubic-bezier(0.22,1,0.36,1)_both] items-center justify-between gap-2 sm:w-auto sm:justify-end">
              <span className="mr-1 text-sm text-muted-foreground">Disconnect?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={disconnect.isPending}
                  onClick={() => disconnect.mutate(undefined, { onSuccess: () => setConfirming(false) })}
                  className="pressable inline-flex h-9 items-center rounded-lg bg-[#dc2626] px-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-[background-color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#b91c1c] active:scale-[0.97] active:duration-75 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8 dark:bg-[#e5484d] dark:hover:bg-[#dc2626]"
                >
                  {disconnect.isPending ? 'Disconnecting' : 'Confirm'}
                </button>
                <button
                  type="button"
                  disabled={disconnect.isPending}
                  onClick={() => setConfirming(false)}
                  className="pressable hairline inline-flex h-9 items-center rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.97] active:duration-75 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {isConnected && (
                <button
                  type="button"
                  onClick={refresh}
                  disabled={isFetching}
                  aria-label="Refresh inbox"
                  title="Refresh inbox"
                  className="pressable hairline inline-flex size-9 items-center justify-center rounded-lg border border-input bg-secondary text-secondary-foreground transition-[background-color,transform,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.97] active:duration-75 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-8"
                >
                  <RefreshIcon className={`size-4 ${isFetching ? 'animate-spin' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="pressable hairline inline-flex h-9 items-center rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
              >
                Disconnect
              </button>
            </>
          )}
        </div>
      </div>

      {disconnect.error && (
        <div
          role="alert"
          className="animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] border-t border-[#dc2626]/20 bg-[#dc2626]/6 px-4 py-2 text-sm text-[#991b1b] sm:px-6 dark:border-[#e5484d]/25 dark:bg-[#e5484d]/10 dark:text-destructive"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0 text-[#dc2626] dark:text-[#e5484d]" />
            <span>{disconnect.error.message}</span>
          </div>
        </div>
      )}
    </header>
  );
}
