import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { type ReactNode } from "react";
import { normalizeSearchText, searchMatchContext, searchTerms, type SearchDocument } from "@/lib/search";

export const typeNames: Record<SearchDocument["type"], string> = {
  field: "보안 분야", role: "직무", roadmap: "커리어 경로", glossary: "용어",
};

function highlighted(value: string, query: string) {
  const spans: Array<{ start: number; end: number }> = [];
  let normalized = "";
  let offset = 0;
  for (const character of value) {
    const clean = normalizeSearchText(character);
    for (let index = 0; index < clean.length; index++) spans.push({ start: offset, end: offset + character.length });
    normalized += clean;
    offset += character.length;
  }
  const lower = value.toLocaleLowerCase();
  const ranges: Array<{ start: number; end: number }> = [];
  for (const term of searchTerms(query)) {
    let from = 0;
    while (from < normalized.length) {
      const index = normalized.indexOf(term, from);
      if (index < 0) break;
      const start = spans[index].start;
      const end = spans[index + term.length - 1].end;
      const shortLatin = /^[a-z0-9]{1,3}$/.test(term);
      if (!shortLatin || ((start === 0 || !/[a-z0-9]/.test(lower[start - 1])) && (end === lower.length || !/[a-z0-9]/.test(lower[end])))) {
        ranges.push({ start, end });
      }
      from = index + term.length;
    }
  }
  if (!ranges.length) return value;
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor) parts.push(value.slice(cursor, range.start));
    parts.push(<mark key={`${range.start}-${range.end}`}>{value.slice(range.start, range.end)}</mark>);
    cursor = range.end;
  }
  if (cursor < value.length) parts.push(value.slice(cursor));
  return <>{parts}</>;
}

function matchingAlias(item: SearchDocument, query: string): string | undefined {
  const needle = normalizeSearchText(query);
  return item.aliases.find((alias) => normalizeSearchText(alias).includes(needle));
}

type ResultProps = {
  item: SearchDocument;
  query: string;
  selected?: boolean;
  onNavigate?: () => void;
};

export function SearchResult({ item, query, selected, onNavigate }: ResultProps) {
  const alias = matchingAlias(item, query);
  const context = searchMatchContext(query, [item.title, item.english, ...item.aliases, item.summary], item.body);
  return <Link className={selected ? "search-result selected" : "search-result"} href={item.href} prefetch={false} onNavigate={onNavigate}>
    <span className="search-result-main">
      <strong>{highlighted(item.title, query)}</strong>
      <small>{highlighted(item.english, query)}{alias && <> · {highlighted(alias, query)}</>}</small>
      <em>{highlighted(item.summary, query)}</em>
      {context && <span className="search-result-context">본문: {highlighted(context, query)}</span>}
    </span>
    <span className="search-result-side"><span>{typeNames[item.type]}</span><ArrowUpRight size={15} aria-hidden="true" /></span>
  </Link>;
}
