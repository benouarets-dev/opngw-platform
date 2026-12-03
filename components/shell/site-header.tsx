"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import * as React from "react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useI18n } from "@/lib/i18n/client"
import { locate, platformNav, subPageLabel } from "@/lib/nav"

type Crumb = { label: string; href?: string; wide?: boolean }

/** The bar above every page: sidebar toggle and where the page sits (from lib/nav.ts). */
export function SiteHeader({ admin }: { admin: boolean }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const tab = useSearchParams().get("tab")
  const crumbs: Crumb[] = []
  const place = locate(platformNav(admin), pathname, tab)
  if (place) {
    if (place.section) crumbs.push({ label: t(place.section), wide: true })
    const deeper = place.rest.length > 0
    crumbs.push({
      label: t(place.page.label),
      href: deeper || place.tab ? place.page.href : undefined,
    })
    if (place.tab) crumbs.push({ label: t(place.tab.label) })
    if (deeper) {
      const label = subPageLabel(pathname, place.rest[0])
      crumbs.push({ label: "key" in label ? t(label.key) : label.text })
    }
  }
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 rounded-t-xl border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-6">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 data-vertical:h-4" />
      {crumbs.length > 0 && (
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1
              return (
                <React.Fragment key={`${crumb.label}-${index}`}>
                  <BreadcrumbItem
                    className={crumb.wide ? "hidden md:block" : undefined}
                  >
                    {last || !crumb.href ? (
                      <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink render={<Link href={crumb.href} />}>
                        {crumb.label}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {!last && (
                    <BreadcrumbSeparator
                      className={crumb.wide ? "hidden md:block" : undefined}
                    />
                  )}
                </React.Fragment>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
      )}
    </header>
  )
}
