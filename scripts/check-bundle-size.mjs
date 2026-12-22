import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 130;
const dist = new URL('../apps/web/dist/', import.meta.url);

// index.html only names the files for the first screen. Files that load on demand are not in it.
const html = readFileSync(new URL('index.html', dist), 'utf8');
const files = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((match) => match[1]);
const bytes = files.reduce((total, file) => total + gzipSync(readFileSync(new URL(file, dist))).length, 0);
const kilobytes = Math.ceil(bytes / 1024);

console.log(`First load: ${kilobytes} KB compressed in ${files.length} files. The limit is ${LIMIT_KB} KB.`);
if (files.length === 0 || kilobytes > LIMIT_KB) process.exit(1);
