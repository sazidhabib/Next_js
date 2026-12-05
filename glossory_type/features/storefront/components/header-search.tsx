"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { formatBdt } from "@/lib/format";

interface InstantSearchHit {
  id: string;
  slug: string;
  name: string;
  brandName: string | null;
  categoryName: string;
  thumbnailUrl: string | null;
  minPricePaisa: number;
  inStock: boolean;
}

export function HeaderSearch({
  initialQuery = "",
  className = "",
}: {
  initialQuery?: string;
  className?: string;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<InstantSearchHit[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/storefront/search?q=${encodeURIComponent(trimmed)}&limit=6`
        );
        const data = (await res.json()) as { results?: InstantSearchHit[] };
        if (!cancelled && res.ok && data.results) {
          setResults(data.results);
          setOpen(true);
        }
      } catch {
        // Ignore transient search fetch failure
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} role="search">
        <label htmlFor="header-search-input" className="sr-only">
          Search products
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <input
            id="header-search-input"
            type="search"
            value={query}
            onFocus={() => {
              if (query.trim().length >= 2 && results.length > 0) {
                setOpen(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (next.trim().length < 2) {
                setResults([]);
                setOpen(false);
              }
            }}
            placeholder="Search serums, multivitamins, brands..."
            className="w-full rounded-full border border-stone-300 bg-white py-2 pl-9 pr-4 text-sm text-zinc-900 placeholder:text-zinc-500 transition-colors focus:border-[#7c2d4a] focus:outline-none focus:ring-2 focus:ring-[#7c2d4a]/25"
          />
        </div>
      </form>

      {open && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-md">
          {results.length === 0 ? (
            <div className="px-4 py-3 text-xs text-zinc-600">
              No quick matches for &ldquo;{query.trim()}&rdquo;. Press Enter to search all products.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {results.map((item) => (
                <Link
                  key={item.id}
                  href={`/p/${item.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-stone-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {item.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {item.brandName
                        ? `${item.brandName} · ${item.categoryName}`
                        : item.categoryName}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-900">
                    {formatBdt(item.minPricePaisa)}
                  </span>
                </Link>
              ))}
              <Link
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="block bg-stone-50 px-4 py-2.5 text-center text-xs font-medium text-[#7c2d4a] hover:bg-stone-100"
              >
                View all results for &ldquo;{query.trim()}&rdquo;
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
