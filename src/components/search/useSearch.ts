import { useEffect, useMemo, useState } from "react";
import { buildSearch, type SearchDocument } from "@/lib/search";
import { assetUrl } from "@/lib/urls";

export const indexErrorMessage = "검색 색인을 불러오지 못했습니다. 페이지를 새로고침해 주세요.";

// The dialog and the full results page share one lazy, normalized index.
let index: Promise<ReturnType<typeof buildSearch>> | undefined;

function loadIndex() {
  index ??= fetch(assetUrl("/search-index.json"))
    .then((response) => {
      if (!response.ok) throw new Error(indexErrorMessage);
      return response.json() as Promise<SearchDocument[]>;
    })
    .then(buildSearch)
    .catch((error) => {
      index = undefined;
      throw error;
    });
  return index;
}

export function useSearch(query: string, enabled = true) {
  const [search, setSearch] = useState<ReturnType<typeof buildSearch>>();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!enabled || search) return;
    let cancelled = false;
    loadIndex().then(
      (run) => {
        if (cancelled) return;
        setSearch(() => run);
        setError(false);
      },
      () => { if (!cancelled) setError(true); },
    );
    return () => { cancelled = true; };
  }, [enabled, search]);

  const matches = useMemo(() => search?.(query) ?? [], [query, search]);
  return { matches, loading: !search && !error, error };
}
