"use client";

import { useId, useMemo, useState } from "react";
import { Building2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { useStore } from "@/lib/store";
import { clientName } from "@/lib/metrics";
import { cn } from "@/lib/utils";

interface Result {
  type: "staff" | "client";
  id: string;
  label: string;
  detail: string;
}

export function GlobalSearch() {
  const { state, openStaff, openClient } = useStore();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const staffResults: Result[] = state.staff
      .filter((s) => s.name.toLowerCase().includes(q) || s.role.toLowerCase().includes(q))
      .map((s) => ({ type: "staff", id: s.id, label: s.name, detail: `${s.role}, ${clientName(state, s.clientId)}` }));
    const clientResults: Result[] = state.clients
      .filter((c) => c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q))
      .map((c) => ({ type: "client", id: c.id, label: c.name, detail: `Client in ${c.city}` }));
    return [...staffResults, ...clientResults].slice(0, 8);
  }, [query, state]);

  function choose(result: Result) {
    if (result.type === "staff") openStaff(result.id);
    else openClient(result.id);
    setQuery("");
    setOpen(false);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(results[active] ?? results[0]);
    }
  }

  const showList = open && query.trim().length > 0;

  return (
    <div className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        placeholder="Search staff and clients"
        aria-label="Search staff and clients"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        className="h-9 bg-background pl-8"
      />
      {showList && (
        <div id={listId} role="listbox" className="absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-lg border bg-popover p-1 shadow-lg sm:min-w-80">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">No staff or clients match &ldquo;{query.trim()}&rdquo;</p>
          ) : (
            results.map((r, i) => (
              <button
                key={`${r.type}-${r.id}`}
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(r)}
                className={cn("flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm", i === active && "bg-muted")}
              >
                {r.type === "staff" ? (
                  <PersonAvatar name={r.label} size="sm" />
                ) : (
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                    <Building2 className="size-3.5" aria-hidden />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{r.detail}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
