"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpenCheck,
  CalendarPlus,
  CalendarRange,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LibraryBig,
  LogOut,
  MessagesSquare,
  Share2,
  UserPlus,
  UsersRound,
  Menu,
  Settings,
  Trophy,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/components/ui";
import { signOut } from "@/app/(auth)/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { UnreadBadge } from "@/components/social/unread-badge";

const nav = [
  { href: "/oversikt", label: "Översikt", icon: LayoutDashboard },
  { href: "/lektioner", label: "Lektioner", icon: BookOpenCheck },
  { href: "/skapa-schema", label: "Skapa schema", icon: CalendarPlus },
  { href: "/omraden", label: "Områdesplaneringar", icon: CalendarRange },
  { href: "/block", label: "Block", icon: Layers },
  { href: "/utmarkelser", label: "Utmärkelser", icon: Trophy },
];
const navSocial = [
  { href: "/chatt", label: "Chatt", icon: MessagesSquare },
  { href: "/grupper", label: "Grupper", icon: UsersRound },
  { href: "/delat", label: "Delat med mig", icon: Share2 },
  { href: "/vanner", label: "Vänner", icon: UserPlus },
];
const nav2 = [
  { href: "/amnen", label: "Mina ämnen", icon: GraduationCap },
  { href: "/kursplaner", label: "Kursplaner", icon: LibraryBig },
  { href: "/installningar", label: "Inställningar", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const item = ({ href, label, icon: Icon }: (typeof nav)[number]) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          active ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100",
        )}
      >
        <Icon className={cn("size-4.5", active ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500")} />
        {label}
        {href === "/chatt" && <UnreadBadge />}
      </Link>
    );
  };
  return (
    <nav className="flex flex-1 flex-col gap-6">
      <div className="space-y-1">{nav.map(item)}</div>
      <div>
        <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Samarbete</div>
        <div className="space-y-1">{navSocial.map(item)}</div>
      </div>
      <div>
        <div className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Resurser</div>
        <div className="space-y-1">{nav2.map(item)}</div>
      </div>
    </nav>
  );
}

function UserBox({ name, email }: { name: string; email: string }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
      <ThemeToggle persist className="flex w-full" />
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-100 dark:from-indigo-500/20 to-violet-100 dark:to-violet-500/20 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
          {initials || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{name}</div>
          <div className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</div>
        </div>
        <form action={signOut}>
          <button title="Logga ut" className="rounded-lg p-2 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300">
            <LogOut className="size-4" />
            <span className="sr-only">Logga ut</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function Sidebar({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobil topprad */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo href="/oversikt" />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Öppna meny">
          <Menu className="size-5" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/30 dark:bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 bg-white dark:bg-slate-900 p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <Logo href="/oversikt" />
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Stäng meny">
                <X className="size-5" />
              </button>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <UserBox name={name} email={email} />
          </div>
        </div>
      )}

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col gap-8 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-5 lg:flex">
        <div className="px-2">
          <Logo href="/oversikt" />
        </div>
        <NavLinks />
        <UserBox name={name} email={email} />
      </aside>
    </>
  );
}
