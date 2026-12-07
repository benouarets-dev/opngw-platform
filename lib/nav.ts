import {
  ArrowUpCircleIcon,
  Building2Icon,
  CalendarClockIcon,
  CreditCardIcon,
  FileSearchIcon,
  GitBranchIcon,
  GlobeLockIcon,
  HistoryIcon,
  type LucideIcon,
  ServerIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCogIcon,
} from "lucide-react"

import type { MessageKey } from "@/lib/i18n"

// Navigation of the platform console (Vercel / Supabase 2026): one fixed sidebar of entries in
// groups; entries with several pages fold them in and out. One source for the sidebar, the page
// name in the top bar and the quick search. Everything except the account settings is for
// platform admins.

/** A page. `match` lists further path prefixes that belong to it. */
export interface NavLink {
  href: string
  label: MessageKey
  match?: string[]
}

/** A sidebar entry: a page, or a folding entry with its pages (`children`). */
export interface NavItem extends NavLink {
  icon: LucideIcon
  children?: NavLink[]
}

const SETTINGS: NavItem = {
  href: "/settings",
  label: "nav.settings",
  icon: SettingsIcon,
}

/** The sidebar's groups (separated by dividers); non-admins only see their settings. */
export function platformNav(admin: boolean): NavItem[][] {
  if (!admin) return [[SETTINGS]]
  return [
    [
      {
        href: "/",
        label: "nav.organizations",
        icon: Building2Icon,
        match: ["/organizations"],
      },
      // Tenants and organizations deleted on a date (ADR-0164 addendum).
      {
        href: "/deletions",
        label: "nav.deletions",
        icon: CalendarClockIcon,
      },
      // The installation's own domains (ADR-0113).
      {
        href: "/reserved-domains",
        label: "nav.reservedDomains",
        icon: GlobeLockIcon,
      },
    ],
    [
      {
        href: "/nodes",
        label: "nav.infrastructure",
        icon: ServerIcon,
        children: [
          { href: "/nodes", label: "nav.nodes" },
          // Replica sets of every bucket (ADR-0139).
          { href: "/storage-replication", label: "nav.storageReplication" },
          { href: "/providers", label: "nav.providers" },
          { href: "/deployments", label: "nav.deployments" },
          { href: "/secrets", label: "nav.secrets" },
          // How mail leaves the installation (ADR-0123 §8).
          { href: "/email-delivery", label: "nav.emailDelivery" },
        ],
      },
      {
        href: "/pki",
        label: "nav.security",
        icon: ShieldCheckIcon,
        children: [
          { href: "/pki", label: "nodes.tabPki" },
          { href: "/sso", label: "nav.platformSso" },
        ],
      },
      { href: "/admins", label: "nav.admins", icon: UserCogIcon },
    ],
    [
      { href: "/github", label: "nav.github", icon: GitBranchIcon },
      { href: "/updates", label: "nav.updates", icon: ArrowUpCircleIcon },
    ],
    [
      // Usage and billing of the installation (ADR-0110).
      {
        href: "/billing",
        label: "nav.billing",
        icon: CreditCardIcon,
        children: [
          { href: "/billing", label: "nav.billingSettings" },
          { href: "/billing/plans", label: "nav.billingPlans" },
          { href: "/billing/accounts", label: "nav.billingAccounts" },
        ],
      },
    ],
    [
      { href: "/audit", label: "nav.audit", icon: HistoryIcon },
      { href: "/privacy", label: "nav.privacy", icon: FileSearchIcon },
      SETTINGS,
    ],
  ]
}

const under = (pathname: string, path: string) =>
  pathname === path || pathname.startsWith(`${path}/`)

/** The entry and page of a path (longest prefix; the start page `/` only exactly). */
export function activeLink(
  groups: NavItem[][],
  pathname: string
): { item: NavItem; link: NavLink } | undefined {
  let best: { item: NavItem; link: NavLink; length: number } | undefined
  for (const item of groups.flat()) {
    for (const link of item.children ?? [item]) {
      for (const path of [link.href, ...(link.match ?? [])]) {
        const hit = path === "/" ? pathname === "/" : under(pathname, path)
        if (hit && (!best || path.length > best.length))
          best = { item, link, length: path.length }
      }
    }
  }
  return best && { item: best.item, link: best.link }
}
