"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import * as React from "react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { useI18n } from "@/lib/i18n/client"
import { locate } from "@/lib/nav"

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i

/** Section › page › detail, derived from the URL with the sidebar's navigation model. */
export function HeaderBreadcrumb() {
  const pathname = usePathname()
  const { t } = useI18n()
  const place = locate(pathname)
  if (!place) return null
  const crumbs: { label: string; href?: string; narrow?: boolean }[] = []
  if (place.section) crumbs.push({ label: t(place.section) })
  crumbs.push({
    label: t(place.item.label),
    href: place.rest.length > 0 ? place.item.href : undefined,
    narrow: true,
  })
  if (place.rest.length > 0) {
    const segment = decodeURIComponent(place.rest[0])
    crumbs.push({
      label: ID.test(segment) ? t("nav.details") : segment,
      narrow: true,
    })
  }
  const last = crumbs.length - 1
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, i) => (
          <React.Fragment key={`${i}-${crumb.label}`}>
            {i > 0 && (
              <BreadcrumbSeparator
                className={crumb.narrow ? undefined : "hidden md:block"}
              />
            )}
            <BreadcrumbItem
              className={crumb.narrow ? undefined : "hidden md:inline-flex"}
            >
              {i === last ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : crumb.href ? (
                <BreadcrumbLink render={<Link href={crumb.href} />}>
                  {crumb.label}
                </BreadcrumbLink>
              ) : (
                <span>{crumb.label}</span>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
