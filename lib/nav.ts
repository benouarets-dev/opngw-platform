import {
  ArrowUpCircleIcon,
  Building2Icon,
  CloudIcon,
  FingerprintIcon,
  GitBranchIcon,
  HistoryIcon,
  KeyRoundIcon,
  type LucideIcon,
  ServerIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCogIcon,
} from "lucide-react"

import type { MessageKey } from "@/lib/i18n"

export interface NavItem {
  href: string
  label: MessageKey
  icon: LucideIcon
}

export interface NavSection {
  label?: MessageKey
  items: NavItem[]
}

/**
 * The platform console's navigation: the single source for the sidebar, the breadcrumb and the
 * quick search, grouped like the tenant console.
 */
export const NAV: NavSection[] = [
  { items: [{ href: "/", label: "nav.organizations", icon: Building2Icon }] },
  {
    label: "nav.infrastructure",
    items: [
      { href: "/providers", label: "nav.providers", icon: CloudIcon },
      { href: "/nodes", label: "nav.nodes", icon: ServerIcon },
      { href: "/pki", label: "nodes.tabPki", icon: ShieldCheckIcon },
      { href: "/secrets", label: "nav.secrets", icon: KeyRoundIcon },
      { href: "/github", label: "nav.github", icon: GitBranchIcon },
      { href: "/updates", label: "nav.updates", icon: ArrowUpCircleIcon },
    ],
  },
  {
    label: "nav.access",
    items: [
      { href: "/admins", label: "nav.admins", icon: UserCogIcon },
      { href: "/sso", label: "nav.platformSso", icon: FingerprintIcon },
    ],
  },
  {
    label: "nav.manage",
    items: [
      { href: "/audit", label: "nav.audit", icon: HistoryIcon },
      { href: "/privacy", label: "nav.privacy", icon: ShieldCheckIcon },
      { href: "/settings", label: "nav.settings", icon: SettingsIcon },
    ],
  },
]

/** Whether `href` is the page of `pathname` (or one of its detail pages). */
export function isActive(href: string, pathname: string): boolean {
  return href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`)
}

/** Section and entry of a path. */
export function locate(
  pathname: string
): { section?: MessageKey; item: NavItem; rest: string[] } | undefined {
  for (const section of NAV) {
    for (const item of section.items) {
      if (isActive(item.href, pathname)) {
        const rest =
          item.href === "/"
            ? []
            : pathname.slice(item.href.length).split("/").filter(Boolean)
        return { section: section.label, item, rest }
      }
    }
  }
  return undefined
}
