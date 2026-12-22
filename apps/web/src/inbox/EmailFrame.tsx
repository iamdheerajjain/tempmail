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
      className="hairline h-[60vh] w-full rounded-lg border border-zinc-950/10 bg-white dark:border-white/10"
    />
  );
}
