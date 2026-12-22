import type { SecurityHeadersOptions } from '@nestjs/common';

/**
 * Nest's defaults already allow only the app's own script files, and no inline scripts.
 * The email frame inherits this policy on top of its own stricter one, so it has to allow what emails need:
 * their own styles, and HTTPS images for when the user asks for them.
 */
export const SECURITY_HEADERS: SecurityHeadersOptions = {
  contentSecurityPolicy: {
    directives: {
      fontSrc: ["'self'", 'data:'],
      frameAncestors: "'none'",
      imgSrc: ["'self'", 'data:', 'https:'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      // The app runs on plain http://localhost, so there is no HTTPS to upgrade to.
      upgradeInsecureRequests: null,
    },
  },
  strictTransportSecurity: false,
  xFrameOptions: { action: 'deny' },
};
