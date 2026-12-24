import { Search } from "lucide-react";

/** Plain GET form, so a search can be bookmarked and works before scripts load. */
export function SearchBox({
  q,
  placeholder,
  hidden = {},
}: {
  q: string;
  placeholder: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form className="relative w-full sm:w-72" role="search">
      <Search size={16} className="absolute top-3 left-3 text-muted" aria-hidden />
      <input
        key={q}
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label={placeholder}
        className="field pl-9"
      />
      {Object.entries(hidden).map(
        ([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />,
      )}
    </form>
  );
}
