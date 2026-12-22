import { useEffect, useState } from 'react';
import { CheckIcon, CopyIcon } from './Icons';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  onCopyError?: (message: string) => void;
}

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  className = '',
  onCopyError,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2_000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      onCopyError?.('Press Ctrl+C or Cmd+C to copy it');
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`pressable hairline inline-flex h-10 items-center gap-2 rounded-lg border border-input bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent active:scale-[0.97] active:duration-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-8 ${className}`}
    >
      {copied ? (
        <CheckIcon className="size-4 shrink-0 text-[#16a34a] dark:text-[#4cc38a]" />
      ) : (
        <CopyIcon className="size-4 shrink-0 text-muted-foreground" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
