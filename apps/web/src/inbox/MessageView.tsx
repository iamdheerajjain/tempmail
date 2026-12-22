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
    <section className="hairline animate-[enter_200ms_cubic-bezier(0.22,1,0.36,1)_both] rounded-xl border border-zinc-950/8 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-5 dark:border-white/8 dark:bg-[#19191b] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="pressable hairline inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-200/70 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
        >
          <ArrowLeftIcon className="size-4 shrink-0 text-[#737373] dark:text-[#85858b]" />
          <span>Back</span>
        </button>

        {data?.html && (
          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'html' && !showImages && (
              <button
                type="button"
                onClick={() => setShowImages(true)}
                className="pressable hairline inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 hover:bg-zinc-200/70 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
              >
                <ImageIcon className="size-4 shrink-0 text-[#737373] dark:text-[#85858b]" />
                <span>Load images</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode((mode) => (mode === 'html' ? 'text' : 'html'))}
              className="pressable hairline inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-950/10 bg-[#f4f4f5] px-3 text-sm font-medium text-[#171717] transition-[background-color,transform] duration-150 hover:bg-zinc-200/70 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
            >
              <FileTextIcon className="size-4 shrink-0 text-[#737373] dark:text-[#85858b]" />
              <span>{viewMode === 'html' ? 'Plain text' : 'HTML'}</span>
            </button>
          </div>
        )}
      </div>

      {isPending && (
        <div className="mt-6 flex items-center gap-3 text-sm text-[#525252] dark:text-[#a1a1a6]">
          <span
            aria-hidden="true"
            className="inline-block size-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600 dark:border-zinc-700 dark:border-t-blue-500"
          />
          <span>Loading email</span>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-[#dc2626] dark:text-[#e5484d]">
          {error.message}
        </p>
      )}

      {data && (
        <div className="mt-5 space-y-4">
          <div className="hairline border-b border-zinc-950/8 pb-4 dark:border-white/8">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg leading-snug font-medium tracking-[-0.01em] text-[#171717] dark:text-[#ededed]">
                {data.subject}
              </h2>
              {data.inSpam && (
                <span className="rounded bg-amber-500/12 px-1.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                  Spam
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-[#525252] dark:text-[#a1a1a6]">
              From <span className="font-medium text-[#171717] dark:text-[#ededed]">{data.from.name}</span>{' '}
              <span className="font-mono text-xs">&lt;{data.from.address}&gt;</span>
            </p>
            {data.recipients.length > 0 && (
              <p className="mt-0.5 text-xs text-[#737373] dark:text-[#85858b]">
                To <span className="font-mono">{data.recipients.join(', ')}</span>
              </p>
            )}
            <p className="mt-0.5 text-xs tracking-[0.01em] text-[#737373] dark:text-[#85858b]">{formatFullDateTime(data.receivedAt)}</p>
          </div>

          {(data.code || data.link) && (
            <div className="hairline flex flex-wrap items-center gap-3 rounded-lg border border-zinc-950/8 bg-[#f4f4f5] p-3 dark:border-white/8 dark:bg-[#232325]">
              {data.code && (
                <div className="flex items-center gap-2">
                  <span className="hairline rounded-md border border-zinc-950/10 bg-white px-2.5 py-1 font-mono text-base font-medium tracking-[0.08em] tabular-nums text-[#171717] dark:border-white/10 dark:bg-[#19191b] dark:text-[#ededed]">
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
                    className="pressable inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 hover:bg-blue-700 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <span>{data.link.label}</span>
                    <ExternalLinkIcon className="size-3.5 shrink-0 opacity-85" />
                  </a>
                  <span className="text-xs text-[#737373] dark:text-[#85858b]">opens {data.link.host}</span>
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
            <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              Attachments: <span className="font-mono">{data.attachmentNames.join(', ')}</span>
            </p>
          )}

          {data.html && viewMode === 'html' ? (
            <div key="html" className="animate-[enter_160ms_cubic-bezier(0.22,1,0.36,1)_both]">
              <EmailFrame html={data.html} showImages={showImages} />
            </div>
          ) : (
            <pre
              key="text"
              className="hairline max-h-[60vh] animate-[enter_160ms_cubic-bezier(0.22,1,0.36,1)_both] overflow-auto rounded-lg border border-zinc-950/8 bg-[#fafafa] p-4 font-sans text-sm leading-6 whitespace-pre-wrap text-[#171717] selection:bg-blue-600/15 sm:p-5 dark:border-white/8 dark:bg-[#141415] dark:text-[#ededed]"
            >
              {data.text}
            </pre>
          )}
        </div>
      )}
    </section>
  );
}
