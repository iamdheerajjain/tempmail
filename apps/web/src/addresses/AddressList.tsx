import type { MessageSummary } from '@temp-inbox/shared';
import { useState } from 'react';
import { SearchBox } from '../inbox/SearchBox';
import { AtSignIcon, ChevronRightIcon, FolderIcon, InboxIcon } from '../shared/Icons';
import type { SavedAddress } from './addressStore';

export type Selection = 'all' | 'other' | string;

interface AddressListProps {
  addresses: SavedAddress[];
  byAddress: Map<string, MessageSummary[]>;
  totalCount: number;
  otherCount: number;
  selected: Selection;
  onSelect: (selection: Selection) => void;
  search: string;
  onSearchChange: (value: string) => void;
  now: number;
  blockedAddresses?: string[];
  blockErrors?: Record<string, string>;
  onRetryBlock?: (address: string) => void;
  onReuseAddress?: (address: string) => void;
  busyAddress?: string | null;
}

export function AddressList({
  addresses,
  byAddress,
  totalCount,
  otherCount,
  selected,
  onSelect,
  search,
  onSearchChange,
  now,
  blockedAddresses = [],
  blockErrors = {},
  onRetryBlock,
  onReuseAddress,
  busyAddress = null,
}: AddressListProps) {
  const [showExpired, setShowExpired] = useState(false);

  const active = addresses.filter((item) => item.expiresAt === null || new Date(item.expiresAt).getTime() > now);
  const expired = addresses.filter((item) => item.expiresAt !== null && new Date(item.expiresAt).getTime() <= now);
  const blockedSet = new Set(blockedAddresses);

  function renderAddressRow(item: SavedAddress, isExpired: boolean) {
    const count = byAddress.get(item.address)?.length ?? 0;
    const isSelected = selected === item.address;
    const isDomain = item.type === 'domain';
    const isBlocked = isExpired && isDomain && blockedSet.has(item.address);
    const blockError = isExpired && isDomain ? blockErrors[item.address] : undefined;
    const isBusy = busyAddress === item.address;

    return (
      <li key={item.address} className="[content-visibility:auto] [contain-intrinsic-size:auto_4rem]">
        <button
          type="button"
          onClick={() => onSelect(item.address)}
          aria-current={isSelected ? 'true' : undefined}
          className={`pressable flex w-full items-start justify-between gap-2 rounded-lg px-3 py-2 text-left transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isSelected
              ? 'bg-blue-600/8 text-blue-700 dark:bg-blue-500/12 dark:text-blue-300'
              : 'text-[#171717] hover:bg-[#f4f4f5] dark:text-[#ededed] dark:hover:bg-[#232325]'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <AtSignIcon
              className={`mt-0.5 size-4 shrink-0 ${
                isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-[#737373] dark:text-[#85858b]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{item.label || item.address}</span>
                {isBlocked && (
                  <span className="shrink-0 rounded bg-zinc-950/8 px-1.5 py-0.5 text-xs font-medium text-[#525252] dark:bg-white/10 dark:text-[#a1a1a6]">
                    Blocked
                  </span>
                )}
              </div>
              {item.label && (
                <div className="truncate font-mono text-xs text-[#737373] dark:text-[#85858b]">{item.address}</div>
              )}
            </div>
          </div>
          <span className="mt-0.5 shrink-0 font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">
            {count}
          </span>
        </button>

        {isBlocked && onReuseAddress && (
          <div className="px-3 pt-1 pb-2 pl-9">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onReuseAddress(item.address)}
              className="pressable hairline inline-flex h-7 items-center rounded-md border border-zinc-950/10 bg-[#f4f4f5] px-2.5 text-xs font-medium text-[#171717] transition-[background-color,transform] duration-150 hover:bg-zinc-200/70 active:scale-[0.97] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
            >
              {isBusy ? 'Unblocking' : 'Use again'}
            </button>
          </div>
        )}

        {blockError && onRetryBlock && (
          <div className="space-y-1.5 px-3 pt-1 pb-2 pl-9">
            <p className="text-xs text-[#dc2626] dark:text-[#e5484d]">{blockError}</p>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRetryBlock(item.address)}
              className="pressable hairline inline-flex h-7 items-center rounded-md border border-zinc-950/10 bg-[#f4f4f5] px-2.5 text-xs font-medium text-[#171717] transition-[background-color,transform] duration-150 hover:bg-zinc-200/70 active:scale-[0.97] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:hover:bg-[#2c2c2f]"
            >
              {isBusy ? 'Blocking' : 'Try again'}
            </button>
          </div>
        )}
      </li>
    );
  }

  return (
    <aside className="hairline rounded-xl border border-zinc-950/8 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/8 dark:bg-[#19191b] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <SearchBox value={search} onChange={onSearchChange} />

      <nav aria-label="Mailboxes" className="mt-3 space-y-1">
        <button
          type="button"
          onClick={() => onSelect('all')}
          aria-current={selected === 'all' ? 'true' : undefined}
          className={`pressable flex h-9 w-full items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            selected === 'all'
              ? 'bg-blue-600/8 text-blue-700 dark:bg-blue-500/12 dark:text-blue-300'
              : 'text-[#171717] hover:bg-[#f4f4f5] dark:text-[#ededed] dark:hover:bg-[#232325]'
          }`}
        >
          <span className="flex items-center gap-2">
            <InboxIcon
              className={`size-4 shrink-0 ${
                selected === 'all' ? 'text-blue-600 dark:text-blue-400' : 'text-[#737373] dark:text-[#85858b]'
              }`}
            />
            <span>All mail</span>
          </span>
          <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">{totalCount}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelect('other')}
          aria-current={selected === 'other' ? 'true' : undefined}
          className={`pressable flex h-9 w-full items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            selected === 'other'
              ? 'bg-blue-600/8 text-blue-700 dark:bg-blue-500/12 dark:text-blue-300'
              : 'text-[#171717] hover:bg-[#f4f4f5] dark:text-[#ededed] dark:hover:bg-[#232325]'
          }`}
        >
          <span className="flex items-center gap-2">
            <FolderIcon
              className={`size-4 shrink-0 ${
                selected === 'other' ? 'text-blue-600 dark:text-blue-400' : 'text-[#737373] dark:text-[#85858b]'
              }`}
            />
            <span>Other mail</span>
          </span>
          <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">{otherCount}</span>
        </button>
      </nav>

      {active.length > 0 && (
        <ul className="hairline mt-3 space-y-1 border-t border-zinc-950/8 pt-3 dark:border-white/8">
          {active.map((item) => renderAddressRow(item, false))}
        </ul>
      )}

      {expired.length > 0 && (
        <div className="hairline mt-3 border-t border-zinc-950/8 pt-3 dark:border-white/8">
          <button
            type="button"
            aria-expanded={showExpired}
            onClick={() => setShowExpired((open) => !open)}
            className="pressable flex h-8 w-full items-center justify-between rounded-lg px-3 text-xs font-medium tracking-[0.01em] text-[#525252] transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#f4f4f5] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-[#a1a1a6] dark:hover:bg-[#232325]"
          >
            <span className="flex items-center gap-2">
              <ChevronRightIcon
                className={`size-4 shrink-0 text-[#737373] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-[#85858b] ${
                  showExpired ? 'rotate-90' : ''
                }`}
              />
              <span>Expired</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#737373] dark:text-[#85858b]">{expired.length}</span>
          </button>
          {showExpired && <ul className="mt-1 space-y-1">{expired.map((item) => renderAddressRow(item, true))}</ul>}
        </div>
      )}
    </aside>
  );
}
