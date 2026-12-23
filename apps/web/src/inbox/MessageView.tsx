import { useState } from 'react';
import { CopyButton } from '../shared/CopyButton';
import { formatFullDateTime } from '../shared/formatTime';
import { ArrowLeftIcon, ExternalLinkIcon, FileTextIcon, ImageIcon } from '../shared/Icons';
import { EmailFrame } from './EmailFrame';
import { useMessage } from './useInbox';

interface MessageViewProps {
  messageId: string;
  onBack: () => void;
}

export function MessageView({ messageId, onBack }: MessageViewProps) {
  const { data, error, isPending } = useMessage(messageId);
  const [viewMode, setViewMode] = useState<'html' | 'text'>('html');
  const [showImages, setShowImages] = useState(false);

  return (
    <section className="hairline animate-[enter_200ms_cubic-bezier(0.22,1,0.36,1)_both] rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-5 desktop:flex desktop:h-full desktop:min-h-0 desktop:flex-col desktop:overflow-hidden dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onBack}
          className="pressable hairline inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
        >
          <ArrowLeftIcon className="size-4 shrink-0 text-muted-foreground" />
          <span>Back</span>
        </button>

        {data?.html && (
          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'html' && !showImages && (
              <button
                type="button"
                onClick={() => setShowImages(true)}
                className="pressable hairline inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
              >
                <ImageIcon className="size-4 shrink-0 text-muted-foreground" />
                <span>Load images</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode((mode) => (mode === 'html' ? 'text' : 'html'))}
              className="pressable hairline inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
            >
              <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
              <span>{viewMode === 'html' ? 'Plain text' : 'HTML'}</span>
            </button>
          </div>
        )}
      </div>

      {isPending && (
        <div className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
          <span
            aria-hidden="true"
            className="inline-block size-4 animate-spin rounded-full border-2 border-input border-t-primary"
          />
          <span>Loading email</span>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error.message}
        </p>
      )}

      {data && (
        <div className="mt-4 space-y-4 desktop:flex desktop:min-h-0 desktop:flex-1 desktop:flex-col desktop:space-y-3">
          <div className="hairline shrink-0 border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl leading-snug font-semibold tracking-[-0.01em] text-foreground">
                {data.subject}
              </h2>
              {data.inSpam && (
                <span className="shrink-0 rounded bg-amber-500/12 px-1.5 py-0.5 text-xs leading-4 font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                  Spam
                </span>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-2 gap-y-1 text-sm leading-5">
              <dt className="text-muted-foreground">From</dt>
              <dd className="min-w-0 break-all text-muted-foreground sm:truncate sm:break-normal">
                <span className="font-semibold text-foreground">{data.from.name}</span>{' '}
                <span className="font-mono">&lt;{data.from.address}&gt;</span>
              </dd>
              {data.recipients.length > 0 && (
                <>
                  <dt className="text-muted-foreground">To</dt>
                  <dd className="min-w-0 break-all font-mono text-muted-foreground sm:truncate sm:break-normal">
                    {data.recipients.join(', ')}
                  </dd>
                </>
              )}
              <dt className="text-muted-foreground">Date</dt>
              <dd className="tracking-[0.01em] tabular-nums text-muted-foreground">
                {formatFullDateTime(data.receivedAt)}
              </dd>
            </dl>
          </div>

          {(data.code || data.link) && (
            <div className="hairline flex shrink-0 flex-wrap items-center gap-3 rounded-lg border border-border bg-muted p-3">
              {data.code && (
                <div className="flex items-center gap-2">
                  <span className="hairline inline-flex h-10 items-center rounded-md border border-input bg-card px-3 font-mono text-base font-bold tracking-[0.08em] tabular-nums text-foreground sm:h-8">
                    {data.code}
                  </span>
                  <CopyButton text={data.code} label="Copy code" />
                </div>
              )}
              {data.link && (
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={data.link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pressable inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8"
                  >
                    <span>{data.link.label}</span>
                    <ExternalLinkIcon className="size-4 shrink-0 opacity-85" />
                  </a>
                  <span className="text-sm text-muted-foreground">opens {data.link.host}</span>
                  {data.inSpam && (
                    <span className="text-xs text-amber-800 dark:text-amber-300">
                      Check the sender before opening links
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {data.attachmentNames.length > 0 && (
            <p className="shrink-0 text-sm text-muted-foreground">
              Attachments: <span className="font-mono">{data.attachmentNames.join(', ')}</span>
            </p>
          )}

          {data.html && viewMode === 'html' ? (
            <div key="html" className="animate-[enter_160ms_cubic-bezier(0.22,1,0.36,1)_both] desktop:flex desktop:min-h-0 desktop:flex-1 desktop:flex-col">
              <EmailFrame html={data.html} showImages={showImages} />
            </div>
          ) : (
            <pre
              key="text"
              className="hairline max-h-[65dvh] animate-[enter_160ms_cubic-bezier(0.22,1,0.36,1)_both] overflow-auto rounded-lg border border-border bg-background p-4 font-sans text-[15px] leading-6 whitespace-pre-wrap text-foreground selection:bg-primary/25 sm:p-5 desktop:max-h-none desktop:min-h-0 desktop:flex-1"
            >
              {data.text}
            </pre>
          )}
        </div>
      )}
    </section>
  );
}
