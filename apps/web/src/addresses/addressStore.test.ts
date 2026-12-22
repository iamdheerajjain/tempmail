import { beforeEach, describe, expect, it } from 'vitest';
import { addAddress, getAddresses, removeAddress, setExpiry, type SavedAddress } from './addressStore';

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
});
