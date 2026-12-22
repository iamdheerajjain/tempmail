import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { CheckIcon, PlusIcon } from '../shared/Icons';
import { addAddress } from './addressStore';
import {
  type AddressType,
  generateDomainAddress,
  generateDotAddress,
  generateTagAddress,
  supportsDots,
} from './generateAddress';

const EXPIRY_OPTIONS = [
  { value: '1h', label: '1 hour', ms: 60 * 60 * 1000 },
  { value: '1d', label: '1 day', ms: 24 * 60 * 60 * 1000 },
  { value: '7d', label: '7 days', ms: 7 * 24 * 60 * 60 * 1000 },
  { value: 'never', label: 'Never', ms: null },
] as const;

interface AddressGeneratorProps {
  emailAddress: string;
  ownDomain: string | null;
  usedAddresses: string[];
  onGenerated: (address: string) => void;
}

export function AddressGenerator({ emailAddress, ownDomain, usedAddresses, onGenerated }: AddressGeneratorProps) {
  const canUseDots = supportsDots(emailAddress);
  const [selectedType, setSelectedType] = useState<AddressType>(canUseDots ? 'dots' : 'tag');
  const [label, setLabel] = useState('');
  const [expiry, setExpiry] = useState<(typeof EXPIRY_OPTIONS)[number]['value']>('1d');
  const [error, setError] = useState<string | null>(null);
  const [justCopied, setJustCopied] = useState(false);
  const [manualCopyAddress, setManualCopyAddress] = useState<string | null>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!justCopied) return;
    const timer = setTimeout(() => setJustCopied(false), 2_000);
    return () => clearTimeout(timer);
  }, [justCopied]);

  const effectiveType: AddressType =
    selectedType === 'dots' && !canUseDots
      ? 'tag'
      : selectedType === 'domain' && !ownDomain
        ? canUseDots
          ? 'dots'
          : 'tag'
        : selectedType;

  async function handleGenerate(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail > 1) return;

    setError(null);
    setManualCopyAddress(null);

    let generated: string | null = null;
    if (effectiveType === 'dots') {
      generated = generateDotAddress(emailAddress, usedAddresses);
      if (!generated) {
        setError('All dot variations are used. Choose Tag, or remove old addresses.');
        return;
      }
    } else if (effectiveType === 'tag') {
      generated = generateTagAddress(emailAddress, label);
    } else if (ownDomain) {
      generated = generateDomainAddress(ownDomain, label);
    }

    if (!generated) return;

    const nowMs = Date.now();
    const expiryOption = EXPIRY_OPTIONS.find((item) => item.value === expiry) ?? EXPIRY_OPTIONS[1];
    addAddress({
      address: generated,
      type: effectiveType,
      label: label.trim(),
      mailbox: emailAddress.toLowerCase(),
      createdAt: new Date(nowMs).toISOString(),
      expiresAt: expiryOption.ms === null ? null : new Date(nowMs + expiryOption.ms).toISOString(),
    });

    onGenerated(generated);

    try {
      await navigator.clipboard.writeText(generated);
      setJustCopied(true);
    } catch {
      setManualCopyAddress(generated);
      queueMicrotask(() => {
        manualInputRef.current?.focus();
        manualInputRef.current?.select();
      });
    }
  }

  return (
    <section className="hairline rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:px-5 sm:py-4 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <h2 className="text-sm font-medium text-card-foreground">New address</h2>

        <fieldset className="hairline flex h-11 w-full items-center gap-1 rounded-lg border border-border bg-muted p-1 sm:inline-flex sm:h-9 sm:w-auto">
          <legend className="sr-only">Address type</legend>
          {canUseDots && (
            <label
              className={`pressable inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded px-3 text-xs font-medium tracking-[0.01em] transition-[background-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] active:duration-75 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring sm:h-7 sm:flex-none ${
                effectiveType === 'dots'
                  ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-none'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <input
                type="radio"
                name="address-type"
                value="dots"
                checked={effectiveType === 'dots'}
                onChange={() => setSelectedType('dots')}
                className="sr-only"
              />
              <span>Dots</span>
            </label>
          )}
          <label
            className={`pressable inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded px-3 text-xs font-medium tracking-[0.01em] transition-[background-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] active:duration-75 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring sm:h-7 sm:flex-none ${
              effectiveType === 'tag'
                ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-none'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <input
              type="radio"
              name="address-type"
              value="tag"
              checked={effectiveType === 'tag'}
              onChange={() => setSelectedType('tag')}
              className="sr-only"
            />
            <span>Tag</span>
          </label>
          {ownDomain && (
            <label
              className={`pressable inline-flex h-9 flex-1 cursor-pointer items-center justify-center rounded px-3 text-xs font-medium tracking-[0.01em] transition-[background-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] active:duration-75 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring sm:h-7 sm:flex-none ${
                effectiveType === 'domain'
                  ? 'bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-none'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <input
                type="radio"
                name="address-type"
                value="domain"
                checked={effectiveType === 'domain'}
                onChange={() => setSelectedType('domain')}
                className="sr-only"
              />
              <span>Own domain</span>
            </label>
          )}
        </fieldset>
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="address-for" className="block text-xs font-medium text-muted-foreground">
            For
          </label>
          <input
            id="address-for"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Netflix"
            className="hairline mt-1 h-10 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] placeholder:text-muted-foreground hover:border-foreground/25 focus-visible:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-9 sm:text-sm"
          />
        </div>

        <div className="w-full sm:w-36">
          <label htmlFor="address-expiry" className="block text-xs font-medium text-muted-foreground">
            Keep for
          </label>
          <select
            id="address-expiry"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value as (typeof EXPIRY_OPTIONS)[number]['value'])}
            className="hairline mt-1 h-10 w-full rounded-lg border border-input bg-muted px-3 text-base text-foreground transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-foreground/25 focus-visible:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-9 sm:text-sm"
          >
            {EXPIRY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          className="pressable inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:brightness-95 active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-9 sm:w-48"
        >
          {justCopied ? <CheckIcon className="size-4 shrink-0" /> : <PlusIcon className="size-4 shrink-0" />}
          <span>{justCopied ? 'Copied' : 'Generate and copy'}</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] text-sm text-destructive">
          {error}
        </p>
      )}

      {manualCopyAddress && (
        <div className="mt-3 flex animate-[enter_180ms_cubic-bezier(0.22,1,0.36,1)_both] flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Press Ctrl+C or Cmd+C to copy it:</span>
          <input
            ref={manualInputRef}
            type="text"
            readOnly
            aria-label="Generated address"
            value={manualCopyAddress}
            onFocus={(e) => e.currentTarget.select()}
            className="hairline rounded-md border border-input bg-muted px-2.5 py-1 font-mono text-xs text-foreground"
          />
        </div>
      )}
    </section>
  );
}
