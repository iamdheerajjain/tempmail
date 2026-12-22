import type { SecurityHeadersOptions } from '@nestjs/common';

/**
 * Nest's defaults already allow only the app's own script files, and no inline scripts.
 * The email frame inherits this policy on top of its own stricter one, so it has to allow what emails need:
 * their own styles, and HTTPS images for when the user asks for them.
 */
export function createSecurityHeaders(isHttps: boolean): SecurityHeadersOptions {
  return {
    contentSecurityPolicy: {
      directives: {
        fontSrc: ["'self'", 'data:'],
        frameAncestors: "'none'",
        imgSrc: ["'self'", 'data:', 'https:'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        // Keep plain http://localhost working locally; upgrade requests on HTTPS deployments.
        upgradeInsecureRequests: isHttps ? [] : null,
      },
    },
    strictTransportSecurity: isHttps ? { maxAge: 31_536_000, includeSubDomains: true } : false,
    xFrameOptions: { action: 'deny' },
  };
}
