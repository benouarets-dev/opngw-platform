"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { useI18n } from "@/lib/i18n/client"

type TranslationKey = Parameters<ReturnType<typeof useI18n>["t"]>[0]

const PAGES: Record<string, TranslationKey> = {
  "": "nav.organizations",
  nodes: "nav.nodes",
  pki: "nodes.tabPki",
  secrets: "nav.secrets",
  admins: "nav.admins",
  sso: "nav.platformSso",
  audit: "nav.audit",
  privacy: "nav.privacy",
  settings: "nav.settings",
}

/** Platform page breadcrumb aligned with the customer console header. */
export function HeaderBreadcrumb() {
  const pathname = usePathname()
  const { t } = useI18n()
  const page = pathname.split("/")[1] ?? ""
  const label = PAGES[page] ?? "nav.organizations"

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          {page ? (
            <BreadcrumbLink render={<Link href="/" />}>opngw</BreadcrumbLink>
          ) : (
            <BreadcrumbPage>opngw</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {page && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t(label)}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
