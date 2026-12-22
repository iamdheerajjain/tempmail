import { AlertCircleIcon, EnvelopeIcon, ShieldCheckIcon } from '../shared/Icons';

const PROBLEM_MESSAGES: Record<string, string> = {
  expired: 'The sign-in took too long or was interrupted. Try again.',
  denied: 'Google did not connect because access was not allowed. Try again and allow it.',
  no_permission: 'Temp Inbox needs permission to read this Gmail account. Try again and tick the Gmail permission.',
  api_disabled:
    'The Gmail API is turned off in your Google Cloud project. Turn it on, wait a few minutes and try again.',
  failed:
    'Could not finish connecting to Google. Check your internet connection and the two Google values in .env, then try again.',
};

interface ConnectScreenProps {
  problem: string | null;
}

export function ConnectScreen({ problem }: ConnectScreenProps) {
  const problemMessage = problem ? (PROBLEM_MESSAGES[problem] ?? PROBLEM_MESSAGES.failed) : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fafafa] px-6 py-12 text-[#171717] dark:bg-[#141415] dark:text-[#ededed]">
      <section className="hairline w-full max-w-md animate-[enter_260ms_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl border border-zinc-950/8 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)] sm:p-8 dark:border-white/8 dark:bg-[#19191b] dark:shadow-none">
        <div className="flex items-center gap-2 text-sm font-medium tracking-normal text-[#525252] dark:text-[#a1a1a6]">
          <EnvelopeIcon className="size-4 text-blue-600 dark:text-blue-500" />
          <span>Temp Inbox</span>
        </div>

        <h1 className="mt-4 text-xl leading-[1.25] font-medium tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
          Connect your temp Gmail account
        </h1>
        <p className="mt-2 text-sm leading-5 tracking-normal text-[#525252] dark:text-[#a1a1a6]">
          Temp Inbox gets read-only access. Use the separate account you made for it, not your main one.
        </p>

        <dl className="hairline mt-5 divide-y divide-zinc-950/8 rounded-lg border border-zinc-950/8 bg-[#f4f4f5] text-xs leading-4 tracking-[0.01em] dark:divide-white/8 dark:border-white/8 dark:bg-[#232325]">
          <div className="flex items-center justify-between gap-4 px-3 py-2.5">
            <dt className="flex items-center gap-2 text-[#525252] dark:text-[#a1a1a6]">
              <ShieldCheckIcon className="size-4 text-[#737373] dark:text-[#85858b]" />
              <span>Permission</span>
            </dt>
            <dd className="font-mono text-[#171717] dark:text-[#ededed]">gmail.readonly</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-3 py-2.5">
            <dt className="text-[#525252] dark:text-[#a1a1a6]">Token storage</dt>
            <dd className="font-mono text-[#171717] dark:text-[#ededed]">This computer only</dd>
          </div>
        </dl>

        {problemMessage && (
          <div
            role="alert"
            className="mt-4 flex animate-[enter_200ms_cubic-bezier(0.22,1,0.36,1)_both] items-start gap-2.5 rounded-lg border border-[#dc2626]/20 bg-[#dc2626]/6 p-3 text-sm leading-5 text-[#991b1b] dark:border-[#e5484d]/25 dark:bg-[#e5484d]/10 dark:text-[#fca5a5]"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-[#dc2626] dark:text-[#e5484d]" />
            <p>{problemMessage}</p>
          </div>
        )}

        <a
          href="/api/google/connect"
          className="pressable mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-blue-700 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Connect Gmail
        </a>
      </section>
    </main>
  );
}
