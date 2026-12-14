import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "@/components/search/SearchResults";
import "./search.css";

export const metadata: Metadata = {
  title: "통합 검색",
  description: "보안 분야와 직무, 커리어 경로, 용어를 검색하고 문서 유형별로 모아 봅니다.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/search/" },
};

export default function SearchPage() {
  return <main className="wiki-page search-page">
    <header>
      <div className="wiki-page-kicker">위키 / 검색</div>
      <h1 className="wiki-page-title">통합 검색</h1>
    </header>
    <Suspense fallback={<p role="status">검색 준비 중입니다…</p>}>
      <SearchResults />
    </Suspense>
  </main>;
}
