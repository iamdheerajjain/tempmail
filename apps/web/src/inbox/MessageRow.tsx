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
    <li className="transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#fafafa] dark:hover:bg-[#1f1f22] [content-visibility:auto] [contain-intrinsic-size:auto_4rem]">
      <div className="p-4">
        <button
          type="button"
          onClick={() => onOpen(message.id)}
          onPointerEnter={preloadMessageView}
          onFocus={preloadMessageView}
          className="pressable group block w-full text-left transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.995] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[#171717] transition-colors duration-150 group-hover:text-blue-600 dark:text-[#ededed] dark:group-hover:text-blue-400">
                {message.from.name}
              </span>
              <span className="truncate font-mono text-xs text-[#737373] dark:text-[#85858b]">
                {message.from.address}
              </span>
              {message.inSpam && (
                <span className="rounded bg-amber-500/12 px-1.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                  Spam
                </span>
              )}
            </div>

            <time
              dateTime={message.receivedAt}
              title={formatFullDateTime(message.receivedAt)}
              className="shrink-0 text-xs tracking-[0.01em] tabular-nums text-[#737373] dark:text-[#85858b]"
            >
              {formatRelativeTime(message.receivedAt, now)}
            </time>
          </div>

          <p className="mt-1 text-sm font-medium text-[#171717] dark:text-[#ededed]">{message.subject}</p>
          {message.snippet && (
            <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#525252] dark:text-[#a1a1a6]">{message.snippet}</p>
          )}
        </button>

        {(message.code || message.link) && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {message.code && (
              <div className="flex items-center gap-2">
                <span className="hairline rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 py-1 font-mono text-base font-medium tracking-[0.08em] tabular-nums text-[#171717] dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed]">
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
                  className="pressable inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-blue-700 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <span>{message.link.label}</span>
                  <ExternalLinkIcon className="size-3.5 shrink-0 opacity-85" />
                </a>
                <span className="text-xs text-[#737373] dark:text-[#85858b]">opens {message.link.host}</span>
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
