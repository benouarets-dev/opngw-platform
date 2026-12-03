"use client"

import { PlusIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { HelpButtons } from "@/components/shell/help-buttons"
import {
  SearchCommand,
  type SearchItem,
} from "@/components/shell/search-command"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useI18n } from "@/lib/i18n/client"
import { activeLink, platformNav } from "@/lib/nav"

/**
 * The bar above the page: sidebar toggle and the installation on the left, the page's name in the
 * middle, "Create new" on the right (platform admins).
 */
export function TopBar({ admin }: { admin: boolean }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const groups = platformNav(admin)
  const active = activeLink(groups, pathname)
  const search: SearchItem[] = groups.flat().flatMap((item) =>
    (item.children ?? [item]).map((link) => ({
      title: item.children
        ? `${t(item.label)} › ${t(link.label)}`
        : t(link.label),
      href: link.href,
      section: t("console.platform"),
    }))
  )
  const title = active
    ? active.item.children
      ? `${t(active.item.label)} › ${t(active.link.label)}`
      : t(active.link.label)
    : undefined
  return (
    <header className="sticky top-0 z-20 grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b bg-background/80 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/60 lg:px-4">
      <div className="flex min-w-0 items-center gap-1">
        <SidebarTrigger />
        <span className="truncate px-2 text-sm font-medium">
          {t("console.platformShort")}
        </span>
      </div>
      <div className="truncate text-sm font-medium">{title}</div>
      <div className="flex items-center justify-end gap-1.5">
        {admin && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
              <PlusIcon data-icon="inline-start" />
              <span className="hidden sm:inline">{t("nav.createNew")}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuItem render={<Link href="/" />}>
                {t("orgs.new")}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/nodes?tab=nodes" />}>
                {t("nodes.new")}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/nodes?tab=setup-keys" />}>
                {t("setupKeys.new")}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/providers/new" />}>
                {t("providers.create")}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/secrets" />}>
                {t("secrets.create")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <SearchCommand items={search} />
        <HelpButtons />
      </div>
    </header>
  )
}
