import { beforeEach, describe, expect, it } from 'vitest';
import {
  addAddress,
  getAddresses,
  pruneExpiredAddresses,
  removeAddress,
  setExpiry,
  type SavedAddress,
} from './addressStore';

const sample: SavedAddress = {
  address: 'a.bcd@gmail.com',
  type: 'dots',
  label: 'Netflix',
  mailbox: 'abcd@gmail.com',
  createdAt: '2026-12-22T10:00:00.000Z',
  expiresAt: '2026-12-23T10:00:00.000Z',
};

describe('addressStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds, reads, updates expiry, and removes addresses', () => {
    expect(getAddresses()).toEqual([]);

    addAddress(sample);
    expect(getAddresses()).toEqual([sample]);

    setExpiry(sample.address, null);
    expect(getAddresses()[0]?.expiresAt).toBeNull();

    removeAddress(sample.address);
    expect(getAddresses()).toEqual([]);
  });

  it('returns an empty array when stored JSON is invalid', () => {
    localStorage.setItem('temp-inbox.addresses.v1', '{not-json');
    expect(getAddresses()).toEqual([]);
  });

  it('prunes only addresses expired more than 30 days ago', () => {
    const now = new Date('2026-12-22T10:00:00.000Z').getTime();
    const oldExpired: SavedAddress = {
      ...sample,
      address: 'old@gmail.com',
      expiresAt: '2026-11-20T10:00:00.000Z', // 32 days ago
    };
    const recentExpired: SavedAddress = {
      ...sample,
      address: 'recent@gmail.com',
      expiresAt: '2026-12-10T10:00:00.000Z', // 12 days ago
    };
    const neverExpires: SavedAddress = {
      ...sample,
      address: 'never@gmail.com',
      expiresAt: null,
    };

    localStorage.setItem('temp-inbox.addresses.v1', JSON.stringify([oldExpired, recentExpired, neverExpires, sample]));
    pruneExpiredAddresses(now);

    expect(getAddresses().map((item) => item.address)).toEqual([
      'recent@gmail.com',
      'never@gmail.com',
      'a.bcd@gmail.com',
    ]);
  });
});
