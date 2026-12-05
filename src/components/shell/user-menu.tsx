"use client";

import { useTransition } from "react";
import { LogOut, RotateCcw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/app/actions/auth";
import { initials } from "@/lib/format";

/** The parts of the signed-in user the browser is allowed to see. */
export interface ShellUser {
  fullName: string;
  email: string;
  role: "manager" | "employee";
}

const ROLE_LABEL = { manager: "Manager", employee: "Employee" } as const;

export function UserMenu({ user, onResetDemo }: { user: ShellUser; onResetDemo?: () => void }) {
  const [pending, startTransition] = useTransition();
  const name = user.fullName.trim() || user.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2 rounded-full p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:rounded-lg sm:py-1 sm:pr-2.5 sm:pl-1 sm:hover:bg-muted"
        aria-label={`Account menu for ${name}`}
      >
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initials(name)}
        </span>
        <span className="hidden max-w-40 truncate text-sm font-medium sm:block">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-medium text-foreground">{name}</span>
          <span className="block text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {onResetDemo && (
          <DropdownMenuItem onSelect={onResetDemo}>
            <RotateCcw aria-hidden />
            Reset demo data
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            event.preventDefault();
            startTransition(async () => {
              await signOut();
            });
          }}
        >
          <LogOut aria-hidden />
          {pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
