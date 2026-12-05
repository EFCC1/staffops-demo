"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notifications";
import { cn } from "@/lib/utils";

export interface BellItem {
  id: string;
  subject: string;
  body: string;
  href: string | null;
  unread: boolean;
  when: string;
}

export function NotificationMenu({ items, unread }: { items: BellItem[]; unread: number }) {
  const [pending, startTransition] = useTransition();
  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  function markAll() {
    startTransition(async () => {
      const { ok } = await markAllNotificationsRead();
      if (ok) toast.success("All notifications marked as read");
      else toast.error("Something went wrong on our side. Try again in a minute.");
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        className="relative grid size-11 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1.5 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Notifications</h2>
          {unread > 0 && (
            <button
              type="button"
              onClick={markAll}
              disabled={pending}
              className="min-h-8 rounded px-1 text-[13px] font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
            >
              Mark all as read
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing new. Approvals, reminders and alerts will appear here.</p>
        ) : (
          <div className="max-h-[min(26rem,70vh)] overflow-y-auto py-1">
            {items.map((item) => {
              const content = (
                <>
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className={cn("text-sm leading-snug", item.unread ? "font-semibold text-foreground" : "font-medium text-foreground/80")}>
                      {item.subject}
                    </span>
                    {item.unread && <span className="sr-only">Unread.</span>}
                    {item.unread && <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                  </span>
                  <span className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">{item.body}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{item.when}</span>
                </>
              );
              const className = "flex flex-col items-start gap-1 rounded-none px-4 py-2.5";
              const onSelect = () => {
                if (item.unread) void markNotificationRead(item.id);
              };
              return item.href ? (
                <DropdownMenuItem key={item.id} asChild className={className} onSelect={onSelect}>
                  <Link href={item.href}>{content}</Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem key={item.id} className={className} onSelect={onSelect}>
                  {content}
                </DropdownMenuItem>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
