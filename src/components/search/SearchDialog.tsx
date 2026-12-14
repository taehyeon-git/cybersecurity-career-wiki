"use client";

import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { assetUrl } from "@/lib/urls";
import { SearchResult } from "./SearchResult";
import { indexErrorMessage, useSearch } from "./useSearch";
import "./search-dialog.css";

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { matches: allResults, loading, error } = useSearch(query, open);
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(true);
  const results = allResults.slice(0, 10);
  const activeIndex = Math.min(selected, Math.max(0, results.length - 1));

  function openDialog() {
    const sidebarClose = document.querySelector<HTMLElement>('#wiki-sidebar[aria-modal="true"] .wiki-sidebar-close');
    openerRef.current = sidebarClose ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    restoreFocusRef.current = true;
    setOpen(true);
  }

  function closeDialog(restoreFocus = true) {
    restoreFocusRef.current = restoreFocus;
    setOpen(false);
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) closeDialog(); else openDialog();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open || !overlayRef.current) return;
    const overlay = overlayRef.current;
    const previousOverflow = document.body.style.overflow;
    const siblings = Array.from(document.body.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child !== overlay);
    const previousInert = siblings.map((element) => ({ element, inert: element.inert }));
    siblings.forEach((element) => { element.inert = true; });
    document.body.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(focusFrame);
      previousInert.forEach(({ element, inert }) => { element.inert = inert; });
      document.body.style.overflow = previousOverflow;
      if (restoreFocusRef.current) requestAnimationFrame(() => openerRef.current?.focus());
      restoreFocusRef.current = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !query || !results.length) return;
    const container = resultsRef.current;
    const active = container?.querySelector<HTMLElement>(".search-result.selected");
    if (!container || !active) return;
    const viewport = container.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    const padding = 8;
    if (item.top < viewport.top + padding) container.scrollTop -= viewport.top + padding - item.top;
    else if (item.bottom > viewport.bottom - padding) container.scrollTop += item.bottom - viewport.bottom + padding;
  }, [open, query, activeIndex, results.length]);

  function onInputKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" && results.length) { event.preventDefault(); setSelected((value) => Math.min(value + 1, results.length - 1)); }
    if (event.key === "ArrowUp" && results.length) { event.preventDefault(); setSelected((value) => Math.max(value - 1, 0)); }
    if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      restoreFocusRef.current = false;
      window.location.assign(assetUrl(results[activeIndex].href));
    }
  }

  function onModalKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeDialog();
      return;
    }
    if (event.key !== "Tab" || !modalRef.current) return;
    const focusable = Array.from(modalRef.current.querySelectorAll<HTMLElement>(focusableSelector))
      .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    const current = document.activeElement;
    if (event.shiftKey && (current === first || !modalRef.current.contains(current))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (current === last || !modalRef.current.contains(current))) { event.preventDefault(); first.focus(); }
  }

  return <>
    <button type="button" className="search-trigger" onClick={openDialog} title="분야, 직무, 경로, 용어 검색" aria-haspopup="dialog" aria-expanded={open}>
      <Search size={18} aria-hidden="true" /><span>분야, 직무, 경로, 용어 검색</span><kbd aria-hidden="true">Ctrl K</kbd>
    </button>
    {open && createPortal(<div ref={overlayRef} className="search-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }} onKeyDown={onModalKey}>
      <div ref={modalRef} className="search-modal" role="dialog" aria-modal="true" aria-labelledby="search-dialog-title">
        <h2 className="search-modal-heading" id="search-dialog-title">분야·직무·경로·용어 검색</h2>
        <div className="search-modal-top"><Search size={21} aria-hidden="true" /><input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setSelected(0); }} onKeyDown={onInputKey} placeholder="검색어를 입력하세요" aria-label="검색어" /><button type="button" className="icon-button" aria-label="검색 닫기" onClick={() => closeDialog()}><X size={18} /></button></div>
        <span className="sr-only" role="status" aria-live="polite">{error ? indexErrorMessage : query && results.length ? `전체 ${allResults.length}개 결과 중 ${results.length}개 표시. ${activeIndex + 1}번째 ${results[activeIndex].title}` : query && !loading ? "검색 결과 없음" : ""}</span>
        {results.length > 0 && <div className="search-preview">
          <p className="search-count">{allResults.length}개 결과{allResults.length > results.length ? ` 중 관련도 높은 ${results.length}개` : ""}</p>
          <Link href={{ pathname: "/search/", query: { q: query.trim() } }} prefetch={false} onNavigate={() => closeDialog(false)}>
            전체 결과 보기 <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>}
        <div ref={resultsRef} className="search-results" role="region" aria-label="검색 결과">
          {error ? <p className="search-message">{indexErrorMessage}</p>
            : !query.trim() ? <div className="search-hint">
              <span>추천 검색어</span>
              {["보안관제", "개인정보", "보안 제품"].map((value) => <button type="button" key={value} onClick={() => {
                setQuery(value);
                setSelected(0);
                inputRef.current?.focus();
              }}>{value}</button>)}
            </div>
            : loading ? <p className="search-message">검색 자료를 불러오는 중입니다…</p>
            : !results.length ? <p className="search-message">검색 결과가 없습니다. 다른 직무명이나 영어 약어를 시도해 보세요.</p>
            : results.map((item, index) => <SearchResult key={`${item.type}-${item.id}`} item={item} query={query} selected={index === activeIndex} onNavigate={() => closeDialog(false)} />)}
        </div>
        <div className="search-footer"><span>입력창에서 ↑ ↓ 선택 · Enter 열기</span><span>Tab: 닫기 버튼 다음 {results.length ? "결과 전체 보기" : query.trim() || error ? "입력창" : "추천 검색어"}</span><span>Esc 닫기</span></div>
      </div>
    </div>, document.body)}
  </>;
}
