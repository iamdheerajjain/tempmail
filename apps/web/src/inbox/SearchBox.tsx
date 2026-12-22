import { SearchIcon } from '../shared/Icons';

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBox({ value, onChange }: SearchBoxProps) {
  return (
    <div>
      <label htmlFor="inbox-search" className="sr-only">
        Search
      </label>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
        <input
          id="inbox-search"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search"
          className="hairline h-9 w-full rounded-lg border border-zinc-950/10 bg-[#f4f4f5] pr-3 pl-9 text-sm text-[#171717] transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] placeholder:text-[#737373] hover:border-zinc-950/20 focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-[#232325] dark:text-[#ededed] dark:placeholder:text-[#85858b] dark:hover:border-white/20 dark:focus-visible:bg-[#19191b]"
        />
      </div>
    </div>
  );
}
