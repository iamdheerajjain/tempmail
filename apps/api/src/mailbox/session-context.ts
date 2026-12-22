import { AsyncLocalStorage } from 'node:async_hooks';
import type { SavedToken } from './token-file.js';

export interface SessionStore {
  token: SavedToken | null;
  needsReconnect: boolean;
}

export const sessionStorage = new AsyncLocalStorage<SessionStore>();
