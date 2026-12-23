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
  const [mobileOpen, setMobileOpen] = useState(true);

  const active = addresses.filter((item) => item.expiresAt === null || new Date(item.expiresAt).getTime() > now);
  const expired = addresses.filter((item) => item.expiresAt !== null && new Date(item.expiresAt).getTime() <= now);
  const blockedSet = new Set(blockedAddresses);

  const selectedLabel =
    selected === 'all'
      ? 'All mail'
      : selected === 'other'
        ? 'Other mail'
        : (() => {
            const found = addresses.find((item) => item.address === selected);
            return found ? found.label || found.address : selected;
          })();
  const selectedCount =
    selected === 'all'
      ? totalCount
      : selected === 'other'
        ? otherCount
        : (byAddress.get(selected)?.length ?? 0);

  function handleSelect(next: Selection) {
    onSelect(next);
    setMobileOpen(false);
  }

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
          onClick={() => handleSelect(item.address)}
          aria-current={isSelected ? 'true' : undefined}
          className={`pressable flex min-h-11 w-full justify-between gap-2 rounded-lg px-3 py-2 text-left transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:min-h-0 ${
            item.label ? 'items-start' : 'items-center'
          } ${
            isSelected
              ? 'bg-primary/12 text-primary-ink'
              : 'text-foreground hover:bg-accent'
          }`}
        >
          <div className={`flex min-w-0 flex-1 gap-2 ${item.label ? 'items-start' : 'items-center'}`}>
            <AtSignIcon
              className={`size-4 shrink-0 ${item.label ? 'mt-0.5' : ''} ${
                isSelected ? 'text-primary-ink' : 'text-muted-foreground'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className={`truncate text-sm leading-5 ${isSelected ? 'font-semibold' : 'font-medium'}`}>{item.label || item.address}</span>
                {isBlocked && (
                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs leading-4 font-semibold text-muted-foreground">
                    Blocked
                  </span>
                )}
              </div>
              {item.label && (
                <div className="truncate font-mono text-xs leading-4 text-muted-foreground">
                  {item.address}
                </div>
              )}
            </div>
          </div>
          <span className={`shrink-0 font-mono text-xs leading-5 tabular-nums ${isSelected ? 'font-semibold text-primary-ink' : 'text-muted-foreground'}`}>
            {count}
          </span>
        </button>

        {isBlocked && onReuseAddress && (
          <div className="px-3 pt-1 pb-2 pl-9">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onReuseAddress(item.address)}
              className="pressable hairline inline-flex h-8 items-center rounded-md border border-input bg-secondary px-2.5 text-xs font-medium text-secondary-foreground transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-7"
            >
              {isBusy ? 'Unblocking' : 'Use again'}
            </button>
          </div>
        )}

        {blockError && onRetryBlock && (
          <div className="space-y-1.5 px-3 pt-1 pb-2 pl-9">
            <p className="text-xs text-destructive">{blockError}</p>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRetryBlock(item.address)}
              className="pressable hairline inline-flex h-8 items-center rounded-md border border-input bg-secondary px-2.5 text-xs font-medium text-secondary-foreground transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-7"
            >
              {isBusy ? 'Blocking' : 'Try again'}
            </button>
          </div>
        )}
      </li>
    );
  }

  return (
    <aside className="hairline rounded-xl border border-border bg-card p-3 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] desktop:flex desktop:min-h-0 desktop:flex-col desktop:overflow-hidden dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <button
        type="button"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((open) => !open)}
        className="pressable flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-2 py-1 text-left transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
      >
        <span className="flex min-w-0 items-center gap-2">
          <ChevronRightIcon
            className={`size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileOpen ? 'rotate-90' : ''
            }`}
          />
          {selected === 'all' ? (
            <InboxIcon className="size-4 shrink-0 text-primary-ink" />
          ) : selected === 'other' ? (
            <FolderIcon className="size-4 shrink-0 text-primary-ink" />
          ) : (
            <AtSignIcon className="size-4 shrink-0 text-primary-ink" />
          )}
          <span className="truncate text-sm font-semibold text-foreground">{selectedLabel}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{selectedCount}</span>
          <span className="text-xs font-medium text-muted-foreground">{mobileOpen ? 'Hide' : 'Mailboxes'}</span>
        </span>
      </button>

      <div
        className={`${
          mobileOpen ? 'mt-3 block border-t border-border pt-3' : 'hidden'
        } md:mt-0 md:block md:border-t-0 md:pt-0 desktop:flex desktop:min-h-0 desktop:flex-1 desktop:flex-col`}
      >
        <div className="shrink-0">
          <SearchBox value={search} onChange={onSearchChange} />

          <nav aria-label="Mailboxes" className="mt-3 space-y-1">
            <button
              type="button"
              onClick={() => handleSelect('all')}
              aria-current={selected === 'all' ? 'true' : undefined}
              className={`pressable flex h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-sm transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-9 ${
                selected === 'all'
                  ? 'bg-primary/12 font-semibold text-primary-ink'
                  : 'font-medium text-foreground hover:bg-accent'
              }`}
            >
              <span className="flex items-center gap-2">
                <InboxIcon
                  className={`size-4 shrink-0 ${
                    selected === 'all' ? 'text-primary-ink' : 'text-muted-foreground'
                  }`}
                />
                <span>All mail</span>
              </span>
              <span className={`font-mono text-xs tabular-nums ${selected === 'all' ? 'font-semibold text-primary-ink' : 'text-muted-foreground'}`}>{totalCount}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('other')}
              aria-current={selected === 'other' ? 'true' : undefined}
              className={`pressable flex h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-sm transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-9 ${
                selected === 'other'
                  ? 'bg-primary/12 font-semibold text-primary-ink'
                  : 'font-medium text-foreground hover:bg-accent'
              }`}
            >
              <span className="flex items-center gap-2">
                <FolderIcon
                  className={`size-4 shrink-0 ${
                    selected === 'other' ? 'text-primary-ink' : 'text-muted-foreground'
                  }`}
                />
                <span>Other mail</span>
              </span>
              <span className={`font-mono text-xs tabular-nums ${selected === 'other' ? 'font-semibold text-primary-ink' : 'text-muted-foreground'}`}>{otherCount}</span>
            </button>
          </nav>
        </div>

        {(active.length > 0 || expired.length > 0) && (
          <div className="desktop:min-h-0 desktop:flex-1 desktop:overflow-y-auto">
            {active.length > 0 && (
              <ul className="hairline mt-3 space-y-1 border-t border-border pt-3">
                {active.map((item) => renderAddressRow(item, false))}
              </ul>
            )}

            {expired.length > 0 && (
              <div className="hairline mt-3 border-t border-border pt-3">
                <button
                  type="button"
                  aria-expanded={showExpired}
                  onClick={() => setShowExpired((open) => !open)}
                  className="pressable flex h-10 w-full items-center justify-between rounded-lg px-3 text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent hover:text-accent-foreground active:scale-[0.98] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-8"
                >
                  <span className="flex items-center gap-2">
                    <ChevronRightIcon
                      className={`size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        showExpired ? 'rotate-90' : ''
                      }`}
                    />
                    <span>Expired</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">{expired.length}</span>
                </button>
                {showExpired && <ul className="mt-1 space-y-1">{expired.map((item) => renderAddressRow(item, true))}</ul>}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
