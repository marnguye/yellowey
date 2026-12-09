import type { SearchResult } from "./searchDialog.types";
import { getSearchResultKey } from "./searchDialog.types";
import { SearchResultRow } from "./SearchResultRow";

interface SearchDialogResultsProps {
  id: string;
  results: readonly SearchResult[];
  activeKey: string | null;
  onActivate: (key: string) => void;
  onSelect: (result: SearchResult) => void;
}

export function SearchDialogResults({
  id,
  results,
  activeKey,
  onActivate,
  onSelect,
}: SearchDialogResultsProps) {
  const groups: { label: string; items: SearchResult[] }[] = [
    { label: "Events", items: results.filter((result) => result.kind === "event") },
    { label: "Commands", items: results.filter((result) => result.kind === "command") },
  ];
  const ordered: SearchResult[] = groups.flatMap((group) => group.items);
  const selectedIndex = ordered.findIndex((result) => getSearchResultKey(result) === activeKey);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : ordered.length ? 0 : -1;

  return (
    <div id={id} role="listbox" aria-label="Search results" className="search-dialog__results">
      {groups.map((group) =>
        group.items.length ? (
          <div
            key={group.label}
            role="group"
            aria-label={group.label}
            className="search-dialog__group"
          >
            <div aria-hidden="true" className="search-dialog__group-label">
              {group.label}
            </div>
            {group.items.map((result) => {
              const key = getSearchResultKey(result);
              const index = ordered.findIndex((item) => getSearchResultKey(item) === key);

              return (
                <SearchResultRow
                  key={key}
                  id={`${id}-${index}`}
                  result={result}
                  active={index === activeIndex}
                  onActivate={() => onActivate(key)}
                  onSelect={() => onSelect(result)}
                />
              );
            })}
          </div>
        ) : null,
      )}
    </div>
  );
}
