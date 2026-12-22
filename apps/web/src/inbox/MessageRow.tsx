import type { MessageSummary } from '@temp-inbox/shared';
import { preloadMessageView } from '../lazyViews';
import { CopyButton } from '../shared/CopyButton';
import { formatFullDateTime, formatRelativeTime } from '../shared/formatTime';
import { ExternalLinkIcon } from '../shared/Icons';

interface MessageRowProps {
  message: MessageSummary;
  now: number;
  onOpen: (id: string) => void;
}

export function MessageRow({ message, now, onOpen }: MessageRowProps) {
  return (
    <li className="transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent/55 [content-visibility:auto] [contain-intrinsic-size:auto_4rem]">
      <div className="p-4 sm:px-5">
        <button
          type="button"
          onClick={() => onOpen(message.id)}
          onPointerEnter={preloadMessageView}
          onFocus={preloadMessageView}
          className="pressable group block w-full text-left transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.995] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <div className="flex items-baseline justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="max-w-full shrink-0 truncate text-sm leading-5 font-medium text-foreground transition-colors duration-150 group-hover:text-primary-ink">
                {message.from.name}
              </span>
              <span className="hidden min-w-0 truncate font-mono text-xs leading-4 text-muted-foreground sm:inline">
                {message.from.address}
              </span>
              {message.inSpam && (
                <span className="shrink-0 rounded bg-amber-500/12 px-1.5 py-0.5 text-xs leading-4 font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                  Spam
                </span>
              )}
            </div>

            <time
              dateTime={message.receivedAt}
              title={formatFullDateTime(message.receivedAt)}
              className="shrink-0 text-xs leading-4 tracking-[0.01em] tabular-nums text-muted-foreground"
            >
              {formatRelativeTime(message.receivedAt, now)}
            </time>
          </div>

          <p className="mt-1 truncate text-sm leading-5 font-medium text-foreground">
            {message.subject}
          </p>
          {message.snippet && (
            <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted-foreground">{message.snippet}</p>
          )}
        </button>

        {(message.code || message.link) && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {message.code && (
              <div className="flex items-center gap-2">
                <span className="hairline inline-flex h-10 items-center rounded-lg border border-input bg-muted px-3 font-mono text-sm font-medium tracking-[0.08em] tabular-nums text-foreground sm:h-8">
                  {message.code}
                </span>
                <CopyButton text={message.code} label="Copy code" />
              </div>
            )}

            {message.link && (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={message.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-95 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
                >
                  <span>{message.link.label}</span>
                  <ExternalLinkIcon className="size-4 shrink-0 opacity-85" />
                </a>
                <span className="text-xs text-muted-foreground">opens {message.link.host}</span>
                {message.inSpam && (
                  <span className="text-xs text-amber-800 dark:text-amber-300">
                    Check the sender before opening links
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
