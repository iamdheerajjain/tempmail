import type { StatusResponse } from '@temp-inbox/shared';
import { Suspense, useEffect, useRef, useState } from 'react';
import { AddressGenerator } from './addresses/AddressGenerator';
import { AddressList, type Selection } from './addresses/AddressList';
import { pruneExpiredAddresses, removeAddress, setExpiry, useAddresses } from './addresses/addressStore';
import { useBlockAddress, useBlockedAddresses, useUnblockAddress } from './addresses/useBlockedAddresses';
import { ConnectionBar } from './connection/ConnectionBar';
import { useStatus } from './connection/useConnection';
import { groupMessages } from './inbox/groupMessages';
import { matchesSearch } from './inbox/matchesSearch';
import { MessageList } from './inbox/MessageList';
import { useMessages } from './inbox/useInbox';
import { ConnectScreen, MessageView } from './lazyViews';
import { AlertCircleIcon } from './shared/Icons';
import { useDebouncedValue } from './shared/useDebouncedValue';

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return now;
}

function LoadingScreen({ label }: { label: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="flex items-center gap-3 text-sm leading-5 text-muted-foreground">
        <span
          aria-hidden="true"
          className="inline-block size-4 animate-spin rounded-full border-2 border-input border-t-primary"
        />
        <span>{label}</span>
      </div>
    </main>
  );
}

interface WorkspaceProps {
  status: StatusResponse;
  now: number;
}

function Workspace({ status, now }: WorkspaceProps) {
  const isConnected = status.connection === 'connected';
  const emailAddress = status.emailAddress ?? '';
  const { data: messages = [], error: messagesError } = useMessages(isConnected);
  const allSaved = useAddresses();
  const mailboxAddresses = allSaved.filter((item) => item.mailbox === emailAddress.toLowerCase());

  const [selected, setSelected] = useState<Selection>('all');
  const [openMessageId, setOpenMessageId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 200);
  const [announcement, setAnnouncement] = useState('');
  const [blockErrors, setBlockErrors] = useState<Record<string, string>>({});
  const [busyAddress, setBusyAddress] = useState<string | null>(null);

  const hasOwnDomain = status.ownDomain !== null;
  const { data: blockedAddresses = [] } = useBlockedAddresses(hasOwnDomain);
  const blockMutation = useBlockAddress();
  const unblockMutation = useUnblockAddress();
  const pendingBlocksRef = useRef<Set<string>>(new Set());

  const seenIdsRef = useRef<Set<string> | null>(null);
  const unreadRef = useRef(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMessageId) return;
    if (window.matchMedia('(min-width: 768px)').matches) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    contentRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [openMessageId]);

  useEffect(() => {
    if (!hasOwnDomain) return;
    const blockedSet = new Set(blockedAddresses);
    const toBlock = mailboxAddresses.filter(
      (item) =>
        item.type === 'domain' &&
        item.expiresAt !== null &&
        new Date(item.expiresAt).getTime() <= now &&
        !blockedSet.has(item.address) &&
        !pendingBlocksRef.current.has(item.address) &&
        !blockErrors[item.address],
    );

    for (const item of toBlock) {
      pendingBlocksRef.current.add(item.address);
      void blockMutation
        .mutateAsync(item.address)
        .then(() => {
          setBlockErrors((prev) => {
            if (!(item.address in prev)) return prev;
            const { [item.address]: _removed, ...rest } = prev;
            return rest;
          });
        })
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : 'Could not block address.';
          setBlockErrors((prev) => ({ ...prev, [item.address]: message }));
        })
        .finally(() => {
          pendingBlocksRef.current.delete(item.address);
        });
    }
  }, [hasOwnDomain, mailboxAddresses, blockedAddresses, now, blockErrors, blockMutation]);

  async function handleRetryBlock(address: string) {
    setBusyAddress(address);
    try {
      await blockMutation.mutateAsync(address);
      setBlockErrors((prev) => {
        const { [address]: _removed, ...rest } = prev;
        return rest;
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not block address.';
      setBlockErrors((prev) => ({ ...prev, [address]: message }));
    } finally {
      setBusyAddress(null);
    }
  }

  async function handleReuseAddress(address: string) {
    setBusyAddress(address);
    try {
      await unblockMutation.mutateAsync(address);
      setExpiry(address, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not unblock address.';
      setBlockErrors((prev) => ({ ...prev, [address]: message }));
    } finally {
      setBusyAddress(null);
    }
  }

  useEffect(() => {
    pruneExpiredAddresses();
  }, []);

  useEffect(() => {
    function handleVisibility() {
      if (!document.hidden) {
        unreadRef.current = 0;
        document.title = 'Temp Inbox';
      }
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.title = 'Temp Inbox';
    };
  }, []);

  useEffect(() => {
    if (!isConnected) return;
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(messages.map((m) => m.id));
      return;
    }

    const fresh = messages.filter((m) => !seenIdsRef.current!.has(m.id));
    if (fresh.length === 0) return;

    for (const m of fresh) seenIdsRef.current.add(m.id);

    const latest = fresh[0];
    setAnnouncement(`New email from ${latest.from.name}.${latest.code ? ` Code ${latest.code}.` : ''}`);

    if (document.hidden) {
      unreadRef.current += fresh.length;
      document.title = `(${unreadRef.current}) Temp Inbox`;
    }
  }, [messages, isConnected]);

  const groups = groupMessages(
    messages,
    mailboxAddresses.map((item) => item.address),
  );

  const searchTerm = debouncedSearch.trim();
  const filteredAddresses = searchTerm
    ? mailboxAddresses.filter((item) => matchesSearch(searchTerm, [item.address, item.label]))
    : mailboxAddresses;

  const selectedAddressObj =
    selected !== 'all' && selected !== 'other'
      ? (mailboxAddresses.find((item) => item.address === selected) ?? null)
      : null;

  const visibleMessages = searchTerm
    ? messages.filter((m) => matchesSearch(searchTerm, [m.from.name, m.from.address, m.subject, m.snippet, m.code]))
    : selected === 'all'
      ? messages
      : selected === 'other'
        ? groups.other
        : (groups.byAddress.get(selected) ?? []);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 px-[max(1rem,env(safe-area-inset-left))] pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 desktop:flex desktop:min-h-0 desktop:flex-1 desktop:flex-col desktop:overflow-hidden desktop:pb-4">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {status.connection === 'reconnect_required' && (
        <div
          role="alert"
          className="flex animate-[enter_200ms_cubic-bezier(0.22,1,0.36,1)_both] flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-sm leading-5 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircleIcon className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>Google ended the connection. Connect Gmail again to keep receiving mail.</span>
          </div>
          <a
            href="/api/google/connect"
            className="pressable inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-95 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Connect again
          </a>
        </div>
      )}

      {messagesError && (
        <div
          role="alert"
          className="flex animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-sm leading-5 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{messagesError.message}</span>
        </div>
      )}

      <div className="shrink-0">
        <AddressGenerator
          emailAddress={emailAddress}
          ownDomain={status.ownDomain}
          usedAddresses={mailboxAddresses.map((item) => item.address)}
          onGenerated={(address) => {
            setSelected(address);
            setOpenMessageId(null);
          }}
        />
      </div>

      <div className="grid items-start gap-4 md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)] desktop:min-h-0 desktop:flex-1 desktop:items-stretch desktop:overflow-hidden">
        <AddressList
          addresses={filteredAddresses}
          byAddress={groups.byAddress}
          totalCount={messages.length}
          otherCount={groups.other.length}
          selected={selected}
          onSelect={(next) => {
            setSelected(next);
            setOpenMessageId(null);
          }}
          search={search}
          onSearchChange={setSearch}
          now={now}
          blockedAddresses={blockedAddresses}
          blockErrors={blockErrors}
          onRetryBlock={hasOwnDomain ? handleRetryBlock : undefined}
          onReuseAddress={hasOwnDomain ? handleReuseAddress : undefined}
          busyAddress={busyAddress}
        />

        <div
          ref={contentRef}
          className="min-w-0 scroll-mt-16 desktop:flex desktop:min-h-0 desktop:flex-col desktop:overflow-hidden"
        >
          {openMessageId ? (
            <Suspense
              fallback={
                <div className="hairline flex items-center gap-3 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="inline-block size-4 animate-spin rounded-full border-2 border-input border-t-primary"
                  />
                  <span>Loading email</span>
                </div>
              }
            >
              <MessageView messageId={openMessageId} onBack={() => setOpenMessageId(null)} />
            </Suspense>
          ) : (
            <MessageList
              messages={visibleMessages}
              selectedAddress={selectedAddressObj}
              hasAnyAddress={mailboxAddresses.length > 0}
              search={searchTerm}
              onClearSearch={() => setSearch('')}
              onRemoveAddress={(address) => {
                removeAddress(address);
                if (selected === address) setSelected('all');
              }}
              onOpenMessage={setOpenMessageId}
              now={now}
            />
          )}
        </div>
      </div>
    </main>
  );
}

export function App() {
  const now = useNow();
  const { data, error, isPending } = useStatus();
  const [connectProblem] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('connectProblem'),
  );

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('connectProblem')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  if (isPending) {
    return <LoadingScreen label="Loading Temp Inbox" />;
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <div
          role="alert"
          className="flex w-full max-w-md animate-[enter_220ms_cubic-bezier(0.22,1,0.36,1)_both] items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 p-4 text-sm leading-5 text-amber-950 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>{error.message}</p>
        </div>
      </main>
    );
  }

  if (data.connection === 'not_connected') {
    return (
      <Suspense fallback={<LoadingScreen label="Loading Temp Inbox" />}>
        <ConnectScreen problem={connectProblem} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-dvh bg-background text-foreground desktop:flex desktop:h-dvh desktop:flex-col desktop:overflow-hidden">
      <ConnectionBar connection={data.connection} emailAddress={data.emailAddress} now={now} />
      <Workspace status={data} now={now} />
    </div>
  );
}
