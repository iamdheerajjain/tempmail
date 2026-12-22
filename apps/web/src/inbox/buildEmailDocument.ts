const BASE_STYLES =
  'body{margin:16px;font-family:system-ui,sans-serif;color:#111;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}';

/** Wraps an email's HTML in a page with a strict content policy, for use in EmailFrame. */
export function buildEmailDocument(html: string, showImages: boolean): string {
  // Remote images tell the sender that the email was opened, so they are off by default.
  const imageSources = showImages ? 'https: data:' : 'data:';
  const policy = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src ${imageSources}`;

  // The policy has to come before the email's own HTML to apply to all of it.
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
    '<meta name="referrer" content="no-referrer"><base target="_blank">',
    `<style>${BASE_STYLES}</style></head><body>${html}</body></html>`,
  ].join('');
}
