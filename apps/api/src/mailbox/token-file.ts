import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
import { TOKEN_FILE } from '../config.js';

const savedTokenSchema = z.object({
  refreshToken: z.string().min(1),
  emailAddress: z.string().min(1),
});

export type SavedToken = z.infer<typeof savedTokenSchema>;

/** Returns null if the file is missing or damaged. The user then just connects again. */
export async function readTokenFile(): Promise<SavedToken | null> {
  try {
    return savedTokenSchema.parse(JSON.parse(await readFile(TOKEN_FILE, 'utf8')));
  } catch {
    return null;
  }
}

export async function writeTokenFile(token: SavedToken): Promise<void> {
  await mkdir(dirname(TOKEN_FILE), { recursive: true });
  // Write a second file first, so a crash cannot leave a half-written token behind.
  const temporaryFile = `${TOKEN_FILE}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(token, null, 2), { mode: 0o600 });
  await rename(temporaryFile, TOKEN_FILE);
}

export async function deleteTokenFile(): Promise<void> {
  await rm(TOKEN_FILE, { force: true });
}
