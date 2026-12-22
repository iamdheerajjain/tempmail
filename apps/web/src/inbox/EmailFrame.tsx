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
      className="hairline h-[60vh] w-full rounded-lg border border-border bg-white md:h-auto md:min-h-48 md:flex-1"
    />
  );
}
