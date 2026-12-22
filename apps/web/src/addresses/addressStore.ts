import { useSyncExternalStore } from 'react';
import type { AddressType } from './generateAddress';

export interface SavedAddress {
  /** Lowercase. Also the unique key. */
  address: string;
  type: AddressType;
  /** What the user typed under "For", such as "Netflix". */
  label: string;
  /** The Gmail account this address delivers to. */
  mailbox: string;
  /** ISO 8601 in UTC. */
  createdAt: string;
  /** ISO 8601 in UTC, or null for "never". */
  expiresAt: string | null;
}

const STORAGE_KEY = 'temp-inbox.addresses.v1';
const EXPIRED_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const listeners = new Set<() => void>();
let lastRead: { raw: string | null; addresses: SavedAddress[] } = { raw: null, addresses: [] };

function isSavedAddress(value: unknown): value is SavedAddress {
  const item = value as Partial<SavedAddress> | null;
  return typeof item?.address === 'string' && typeof item.mailbox === 'string' && typeof item.createdAt === 'string';
}

function parse(raw: string | null): SavedAddress[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(value) ? value.filter(isSavedAddress) : [];
  } catch {
    return [];
  }
}

/** React needs the same array back until something changes, so only parse when the stored text differs. */
export function getAddresses(): SavedAddress[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== lastRead.raw) lastRead = { raw, addresses: parse(raw) };
  return lastRead.addresses;
}

function save(addresses: SavedAddress[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(addresses));
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Fires when another tab changes the list.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function keepRecent(addresses: SavedAddress[], nowMs: number): SavedAddress[] {
  return addresses.filter((item) => {
    if (item.expiresAt === null) return true;
    return nowMs - new Date(item.expiresAt).getTime() <= EXPIRED_RETENTION_MS;
  });
}

/** Removes addresses that have been expired for more than 30 days. */
export function pruneExpiredAddresses(nowMs = Date.now()): void {
  const current = getAddresses();
  const kept = keepRecent(current, nowMs);
  if (kept.length !== current.length) save(kept);
}

export function addAddress(address: SavedAddress): void {
  save([address, ...keepRecent(getAddresses(), Date.now())]);
}

export function removeAddress(address: string): void {
  save(getAddresses().filter((item) => item.address !== address));
}

export function setExpiry(address: string, expiresAt: string | null): void {
  save(getAddresses().map((item) => (item.address === address ? { ...item, expiresAt } : item)));
}

export function useAddresses(): SavedAddress[] {
  return useSyncExternalStore(subscribe, getAddresses);
}
