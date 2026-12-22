import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fafafa] px-6 py-12 text-[#171717] dark:bg-[#141415] dark:text-[#ededed]">
        <section className="hairline w-full max-w-md animate-[enter_240ms_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl border border-zinc-950/8 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)] dark:border-white/8 dark:bg-[#19191b] dark:shadow-none">
          <h1 className="text-lg leading-[1.3] font-medium tracking-[-0.01em]">Something went wrong</h1>
          <p className="mt-2 text-sm leading-5 text-[#525252] dark:text-[#a1a1a6]">
            Your addresses and emails are safe. Reload the page to continue.
          </p>
          <button
            type="button"
            className="pressable mt-5 inline-flex h-9 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-blue-700 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </section>
      </main>
    );
  }
}
