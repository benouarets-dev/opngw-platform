import type { MessageKey } from "@/lib/i18n"

// Navigation of the platform console (Vercel style): sections as tabs under the top bar, the pages
// of a section as a sub-navigation on the left. One source for tabs, sub-navigation and the quick
// search. Everything except the account settings is for platform admins.

/** A page of a section. `match` lists further path prefixes that belong to it. */
export interface NavPage {
  href: string
  label: MessageKey
  match?: string[]
}

/** A tab of the top navigation. */
export interface NavSection {
  key: string
  label: MessageKey
  href: string
  pages: NavPage[]
  /** Only the section's own path (the start page), not its sub-paths. */
  exact?: boolean
}

const SETTINGS: NavSection = {
  key: "settings",
  label: "nav.settings",
  href: "/settings",
  pages: [{ href: "/settings", label: "nav.settings" }],
}

/** The sections a person sees; only platform admins see the platform's pages. */
export function platformSections(admin: boolean): NavSection[] {
  if (!admin) return [SETTINGS]
  return [
    {
      key: "organizations",
      label: "nav.organizations",
      href: "/",
      exact: true,
      pages: [{ href: "/", label: "nav.organizations" }],
    },
    {
      key: "infrastructure",
      label: "nav.infrastructure",
      href: "/nodes",
      pages: [
        { href: "/nodes", label: "nav.nodes" },
        { href: "/providers", label: "nav.providers" },
        { href: "/secrets", label: "nav.secrets" },
      ],
    },
    {
      key: "security",
      label: "nav.security",
      href: "/pki",
      pages: [
        { href: "/pki", label: "nodes.tabPki" },
        { href: "/sso", label: "nav.platformSso" },
      ],
    },
    {
      key: "access",
      label: "nav.access",
      href: "/admins",
      pages: [{ href: "/admins", label: "nav.admins" }],
    },
    {
      key: "github",
      label: "nav.github",
      href: "/github",
      pages: [{ href: "/github", label: "nav.github" }],
    },
    {
      key: "updates",
      label: "nav.updates",
      href: "/updates",
      pages: [{ href: "/updates", label: "nav.updates" }],
    },
    {
      key: "audit",
      label: "nav.audit",
      href: "/audit",
      pages: [{ href: "/audit", label: "nav.audit" }],
    },
    {
      key: "privacy",
      label: "nav.privacy",
      href: "/privacy",
      pages: [{ href: "/privacy", label: "nav.privacy" }],
    },
    SETTINGS,
  ]
}

const under = (pathname: string, path: string) =>
  path === "/"
    ? pathname === "/"
    : pathname === path || pathname.startsWith(`${path}/`)

function best<T>(
  candidates: { item: T; paths: string[]; exact?: boolean }[],
  pathname: string
): T | undefined {
  let found: { item: T; length: number } | undefined
  for (const c of candidates) {
    for (const path of c.paths) {
      const hit = c.exact ? pathname === path : under(pathname, path)
      if (hit && (!found || path.length > found.length))
        found = { item: c.item, length: path.length }
    }
  }
  return found?.item
}

/** The section of a path. */
export function currentSection(
  sections: NavSection[],
  pathname: string
): NavSection | undefined {
  return best(
    sections.map((s) => ({
      item: s,
      exact: s.exact,
      paths: s.pages.flatMap((p) => [p.href, ...(p.match ?? [])]),
    })),
    pathname
  )
}

/** The page of a section a path belongs to (longest prefix). */
export function currentPage(
  section: NavSection,
  pathname: string
): NavPage | undefined {
  return best(
    section.pages.map((p) => ({
      item: p,
      exact: section.exact,
      paths: [p.href, ...(p.match ?? [])],
    })),
    pathname
  )
}
