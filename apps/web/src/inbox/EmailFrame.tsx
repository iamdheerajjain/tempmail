import { buildEmailDocument } from './buildEmailDocument';

interface EmailFrameProps {
  html: string;
  showImages: boolean;
}

export function EmailFrame({ html, showImages }: EmailFrameProps) {
  return (
    <iframe
      title="Email content"
      // Never add allow-scripts or allow-same-origin.
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      srcDoc={buildEmailDocument(html, showImages)}
      className="hairline h-[65dvh] min-h-72 w-full rounded-lg border border-border bg-white desktop:h-auto desktop:min-h-48 desktop:flex-1"
    />
  );
}
