import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import {
  CloseXIcon,
  CrossfadeIcon,
  LogoMark,
  MenuLinesIcon,
} from "./Icons";
import { useClock, useMagnetic } from "../utils/motion";
import type { Language } from "../types";

export interface SearchableScheme {
  id: string;
  packId: string;
  name: string;
  sector: string;
}

interface LumoraHeaderProps {
  ready: boolean;
  language: Language;
  menuOpen: boolean;
  searchItems: SearchableScheme[];
  onSwitchLanguage: (lang: Language) => void;
  onNavigate: (id: string) => void;
  onOpenMenu: (origin: { x: number; y: number }) => void;
  onOpenHelper: () => void;
  onSelectSearchResult: (packId: string) => void;
}

const LANGS: { code: Language; label: string }[] = [
  { code: "bn", label: "বাংলা" },
  { code: "hi", label: "हिन्दी" },
  { code: "en", label: "EN" },
];

export function LumoraHeader({
  ready,
  language,
  menuOpen,
  searchItems,
  onSwitchLanguage,
  onNavigate,
  onOpenMenu,
  onOpenHelper,
  onSelectSearchResult,
}: LumoraHeaderProps) {
  const clock = useClock();
  const brandRef = useMagnetic<HTMLButtonElement>(5);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [squashed, setSquashed] = useState<Language | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  const langIndex = LANGS.findIndex((l) => l.code === language);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 140);
    } else {
      setQuery("");
    }
  }, [searchOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && searchOpen) setSearchOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return searchItems.slice(0, 6);
    return searchItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q),
    );
  }, [query, searchItems]);

  function handleMenuClick() {
    const r = menuBtnRef.current?.getBoundingClientRect();
    const origin = r
      ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      : { x: window.innerWidth - 40, y: 32 };
    onOpenMenu(origin);
  }

  return (
    <header className={`site-header ${ready ? "ready" : ""}`}>
      <div className="shell header-inner">
        <button
          ref={brandRef}
          type="button"
          className="brand-btn"
          onClick={() => onNavigate("home")}
        >
          <LogoMark size={18} />
          <span>ClearDesk</span>
        </button>

        <nav className="primary-nav" aria-label="Primary navigation">
          <button type="button" className="nav-link" onClick={() => onNavigate("home")}>
            Home
          </button>
          <button type="button" className="nav-link" onClick={() => onNavigate("sectors")}>
            Sectors
          </button>
          <button type="button" className="nav-link" onClick={() => onNavigate("about")}>
            About
          </button>
          <button type="button" className="nav-link" onClick={() => onNavigate("examples")}>
            Examples
          </button>
          <button type="button" className="nav-link" onClick={onOpenHelper}>
            Ask Helper
          </button>
        </nav>

        <div className="header-right">
          <div className="clock-chip" aria-label="Local time">
            <span className="muted">Local time</span>
            <span className="time">{clock.time}</span>
            <span aria-hidden="true">•</span>
            <span>{clock.date}</span>
          </div>

          {/* Tap pill glide language switcher */}
          <div className="glide-group" role="group" aria-label="Choose language">
            <span
              className="glide-thumb"
              style={{
                width: `calc((100% - 6px) / ${LANGS.length})`,
                transform: `translateX(${Math.max(langIndex, 0) * 100}%)`,
              }}
              aria-hidden="true"
            />
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                className={`glide-btn ${language === l.code ? "active" : ""} ${squashed === l.code ? "squash" : ""}`}
                onClick={() => {
                  setSquashed(l.code);
                  window.setTimeout(() => setSquashed(null), 260);
                  onSwitchLanguage(l.code);
                }}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Search expand across all 16 benefits */}
          <div className={`search-wrap ${searchOpen ? "open" : ""}`}>
            <button
              type="button"
              className="search-trigger"
              aria-label={searchOpen ? "Close search" : "Search benefits"}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <CrossfadeIcon
                active={searchOpen}
                size={16}
                first={<Search size={15} strokeWidth={2} />}
                second={<CloseXIcon size={14} />}
              />
            </button>
            <input
              ref={inputRef}
              type="search"
              className="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 16 benefits…"
            />
            {searchOpen && (
              <div className="search-results-pop" role="listbox" data-lenis-prevent>
                {matches.length === 0 ? (
                  <div className="search-hit">
                    <span className="muted-text">No matching benefit found.</span>
                  </div>
                ) : (
                  matches.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      className="search-hit"
                      onClick={() => {
                        setSearchOpen(false);
                        onSelectSearchResult(hit.packId);
                      }}
                    >
                      <strong>{hit.name}</strong>
                      <span>{hit.sector}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Origin-aware Menu button (no Hospital Checklist button in header) */}
          <button
            ref={menuBtnRef}
            type="button"
            className="menu-btn"
            aria-expanded={menuOpen}
            onClick={handleMenuClick}
          >
            <CrossfadeIcon
              active={menuOpen}
              size={14}
              first={<MenuLinesIcon size={14} />}
              second={<CloseXIcon size={14} />}
            />
            <span className="menu-label">Menu</span>
          </button>
        </div>
      </div>
    </header>
  );
}
