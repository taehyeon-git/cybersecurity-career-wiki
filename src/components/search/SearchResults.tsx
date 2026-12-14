"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SearchResult, typeNames } from "./SearchResult";
import { indexErrorMessage, useSearch } from "./useSearch";

const filters = { all: "전체", ...typeNames };
const types = Object.keys(filters) as (keyof typeof filters)[];

export function SearchResults() {
  const params = useSearchParams();
  const query = params.get("q")?.trim() ?? "";
  const type = types.find((key) => query && key === params.get("type")) ?? "all";
  const { matches, loading, error } = useSearch(query);
  const results = type === "all" ? matches : matches.filter((item) => item.type === type);
  const counts = { all: matches.length, field: 0, role: 0, roadmap: 0, glossary: 0 };
  for (const item of matches) counts[item.type]++;

  return <>
    <Form action="/search/" role="search" className="search-page-form" prefetch={false}>
      <Search size={20} aria-hidden="true" />
      <input key={`${type}:${query}`} type="search" name="q" aria-label="통합 검색어" defaultValue={query} placeholder="직무명, 약어, 본문 검색" />
      {type !== "all" && <input type="hidden" name="type" value={type} />}
      <button type="submit">검색</button>
    </Form>
    {error ? <p role="alert">{indexErrorMessage}</p>
      : !query ? <p className="wiki-page-intro">검색어를 입력하면 분야, 직무, 커리어 경로, 용어를 한 번에 찾을 수 있습니다.</p>
      : loading ? <p role="status">검색 자료를 불러오는 중입니다…</p>
      : <>
        <nav className="search-page-filters" aria-label="문서 유형">
          {types.map((key) => <Link
            key={key}
            href={{ pathname: "/search/", query: key === "all" ? { q: query } : { q: query, type: key } }}
            prefetch={false}
            scroll={false}
            aria-current={key === type ? "page" : undefined}>
            {filters[key]} <span>{counts[key]}</span>
          </Link>)}
        </nav>
        <p className="search-page-status" role="status" aria-atomic="true">
          <strong>“{query}”</strong> {filters[type]} 검색 결과 {results.length}개
        </p>
        {results.length ? <ol className="search-page-list" aria-label="검색 결과">
          {results.map((item) => <li key={`${item.type}-${item.id}`}><SearchResult item={item} query={query} /></li>)}
        </ol> : <p className="wiki-page-intro">
          {matches.length
            ? <Link href={{ pathname: "/search/", query: { q: query } }}>다른 유형의 결과 {matches.length}개 보기</Link>
            : "검색 결과가 없습니다. 다른 직무명이나 영어 약어로 검색해 보세요."}
        </p>}
      </>}
  </>;
}
