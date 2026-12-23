import { AlertCircleIcon, EnvelopeIcon } from '../shared/Icons';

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
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <section className="hairline w-full max-w-md animate-[enter_260ms_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)] sm:p-8 dark:shadow-none">
        <div className="flex items-center gap-2 text-base font-semibold tracking-normal text-muted-foreground">
          <EnvelopeIcon className="size-4 text-primary-ink" />
          <span>Temp Inbox</span>
        </div>

        <h1 className="mt-4 text-2xl leading-[1.25] font-semibold tracking-[-0.015em] text-card-foreground">
          Connect your temp Gmail account
        </h1>
        <p className="mt-2 text-base leading-6 tracking-normal text-muted-foreground">
          Temp Inbox gets read-only access. Use the separate account you made for it, not your main one.
        </p>

        <dl className="hairline mt-5 divide-y divide-border rounded-lg border border-border bg-muted text-sm leading-5">
          <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Permission</dt>
            <dd className="font-mono font-medium text-foreground">gmail.readonly</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
            <dt className="text-muted-foreground">Token storage</dt>
            <dd className="font-mono font-medium text-foreground">This computer only</dd>
          </div>
        </dl>

        {problemMessage && (
          <div
            role="alert"
            className="mt-4 flex animate-[enter_200ms_cubic-bezier(0.22,1,0.36,1)_both] items-start gap-2.5 rounded-lg border border-[#dc2626]/20 bg-[#dc2626]/6 p-3 text-sm leading-5 text-[#991b1b] dark:border-[#e5484d]/25 dark:bg-[#e5484d]/10 dark:text-destructive"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-[#dc2626] dark:text-[#e5484d]" />
            <p>{problemMessage}</p>
          </div>
        )}

        <a
          href="/api/google/connect"
          className="pressable mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-95 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Connect Gmail
        </a>
      </section>
    </main>
  );
}
