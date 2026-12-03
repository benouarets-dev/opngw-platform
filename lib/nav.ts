import {
  ArrowUpCircleIcon,
  Building2Icon,
  CloudIcon,
  FileLockIcon,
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

// The platform console's navigation: the one source for the sidebar, the breadcrumb and the quick
// search. Everything except the account settings is for platform admins.

/** A page; links with `?tab=` select a tab of their page. */
export interface NavLink {
  href: string
  label: MessageKey
}

/** A sidebar entry: a page, or a page with tabs (`children`). */
export interface NavItem extends NavLink {
  icon: LucideIcon
  children?: NavLink[]
}

export interface NavSection {
  label?: MessageKey
  items: NavItem[]
}

const SETTINGS: NavItem = {
  href: "/settings",
  label: "nav.settings",
  icon: SettingsIcon,
}

/** The navigation of a person; only platform admins see the platform's pages. */
export function platformNav(admin: boolean): NavSection[] {
  if (!admin) return [{ label: "nav.manage", items: [SETTINGS] }]
  return [
    { items: [{ href: "/", label: "nav.organizations", icon: Building2Icon }] },
    {
      label: "nav.infrastructure",
      items: [
        { href: "/providers", label: "nav.providers", icon: CloudIcon },
        {
          href: "/nodes",
          label: "nav.nodes",
          icon: ServerIcon,
          children: [
            { href: "/nodes?tab=nodes", label: "nodes.tabNodes" },
            { href: "/nodes?tab=setup-keys", label: "nodes.tabSetupKeys" },
          ],
        },
        { href: "/pki", label: "nodes.tabPki", icon: FileLockIcon },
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
        SETTINGS,
      ],
    },
  ]
}

/** Pages below a navigation entry that have their own name in the breadcrumb. */
const SUB_PAGES: Record<string, MessageKey> = {
  "/providers/new": "providers.create",
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i

/** The name of a page below a navigation entry (wizards, detail pages). */
export function subPageLabel(
  pathname: string,
  segment: string
): { key: MessageKey } | { text: string } {
  if (SUB_PAGES[pathname]) return { key: SUB_PAGES[pathname] }
  if (pathname.startsWith("/providers/") && UUID.test(segment))
    return { key: "providers.edit" }
  if (UUID.test(segment)) return { key: "nav.details" }
  return { text: decodeURIComponent(segment) }
}

const pathOf = (href: string) => href.split("?")[0]
const tabOf = (href: string) =>
  new URLSearchParams(href.split("?")[1] ?? "").get("tab")

/** Whether a link's path is the page of `pathname` (or one of its sub-pages); `/` only exactly. */
function onPath(path: string, pathname: string) {
  return path === "/"
    ? pathname === "/"
    : pathname === path || pathname.startsWith(`${path}/`)
}

/** Whether a nav link is the current page (and tab; the first tab is the default). */
export function isActive(
  href: string,
  pathname: string,
  tab: string | null,
  siblings: NavLink[] = []
): boolean {
  if (!onPath(pathOf(href), pathname)) return false
  const linkTab = tabOf(href)
  if (!linkTab) return true
  return (tab ?? tabOf(siblings[0]?.href ?? "")) === linkTab
}

/** Where a path sits in the navigation. */
export interface Place {
  section?: MessageKey
  page: NavItem
  tab?: NavLink
  /** Path segments below the page (wizards, detail pages). */
  rest: string[]
}

export function locate(
  sections: NavSection[],
  pathname: string,
  tab: string | null
): Place | undefined {
  for (const section of sections) {
    for (const item of section.items) {
      if (!onPath(item.href, pathname)) continue
      const rest =
        item.href === "/"
          ? []
          : pathname.slice(item.href.length).split("/").filter(Boolean)
      const selected = item.children
        ? (item.children.find((c) => tabOf(c.href) === tab) ?? item.children[0])
        : undefined
      return { section: section.label, page: item, tab: selected, rest }
    }
  }
  return undefined
}
