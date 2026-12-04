import { Building2Icon, PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { ListToolbar } from "@/components/app/list-toolbar"
import { NameCell } from "@/components/app/name-cell"
import { NewButton } from "@/components/app/new-button"
import { PageHeader } from "@/components/opngw/page-header"
import { Pager } from "@/components/app/pager"
import { ResourceCard } from "@/components/app/resource-grid"
import { ResourceList } from "@/components/app/resource-list"
import type { View } from "@/components/opngw/view-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { listUrl, newestFirst, oneOf } from "@/lib/list"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"
import type { Organization, ReservedDomains, Tenant } from "@/lib/types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("orgs.title") }
}

/** Organizations of the installation and their tenants; new ones are created here. */
export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    page?: string
    sort?: string
    view?: string
  }>
}) {
  await requirePlatformAdmin()
  const [t, locale, query, organizations, reserved] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<Organization[]>("/organizations"),
    load<ReservedDomains>("/platform/reserved-domains"),
  ])
  // Platform organizations may use the installation's reserved domains (ADR-0113).
  const platform = new Set(
    reserved.platform_organizations.map((p) => p.organization_id)
  )
  const platformBadge = (org: Organization) =>
    platform.has(org.id) && (
      <Tooltip>
        <TooltipTrigger render={<Badge variant="secondary" />}>
          {t("orgs.platform")}
        </TooltipTrigger>
        <TooltipContent>{t("orgs.platformHint")}</TooltipContent>
      </Tooltip>
    )
  const view: View = query.view === "grid" ? "grid" : "list"
  const sort = oneOf(["newest", "tenants"] as const, query.sort)
  const state = {
    q: query.q,
    sort,
    view: view === "grid" ? view : undefined,
  }
  const url = listUrl(state)
  const tenants = await Promise.all(
    organizations.map((o) => load<Tenant[]>(`/organizations/${o.id}/tenants`))
  )
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  // The API returns every organization: search, sort and paging happen here.
  const { rows, page, total } = paginate(
    organizations
      .map((organization, i) => ({ organization, tenants: tenants[i] }))
      .filter(
        (e) =>
          matches(query.q, e.organization.name, e.organization.slug) ||
          e.tenants.some((tenant) => matches(query.q, tenant.name, tenant.slug))
      )
      .sort((a, b) =>
        sort === "newest"
          ? newestFirst(a.organization.created_at, b.organization.created_at)
          : sort === "tenants"
            ? b.tenants.length - a.tenants.length
            : a.organization.name.localeCompare(b.organization.name)
      ),
    query.page
  )
  const newOrg = (
    <NewButton href="/organizations/new">{t("orgs.new")}</NewButton>
  )
  const tenantNames = (list: Tenant[]) =>
    list.length > 0 ? (
      list.map((tenant) => tenant.name).join(", ")
    ) : (
      <span className="text-muted-foreground">{t("orgs.noTenants")}</span>
    )

  return (
    <>
      <PageHeader title={t("orgs.title")} description={t("orgs.hint")}>
        {newOrg}
      </PageHeader>
      <ResourceList
        view={view}
        id="organizations"
        toolbar={
          <ListToolbar
            state={state}
            view={view}
            sorts={[
              { label: t("common.name") },
              { value: "newest", label: t("filter.newest") },
              { value: "tenants", label: t("orgs.tenants") },
            ]}
          />
        }
        filtered={!!query.q}
        columns={[
          {
            id: "name",
            header: t("common.name"),
            sortHref: url({ sort: undefined }),
            sorted: !sort ? "asc" : undefined,
          },
          { id: "slug", header: t("orgs.slug") },
          {
            id: "tenants",
            header: t("orgs.tenants"),
            sortHref: url({ sort: "tenants" }),
            sorted: sort === "tenants" ? "desc" : undefined,
          },
          {
            id: "created",
            header: t("orgs.created"),
            sortHref: url({ sort: "newest" }),
            sorted: sort === "newest" ? "desc" : undefined,
          },
          { id: "actions", header: "", align: "right", className: "w-0" },
        ]}
        empty={t("orgs.empty")}
        emptyIcon={Building2Icon}
        emptyDescription={t("orgs.emptyHint")}
        emptyAction={newOrg}
        rows={rows.map(({ organization: org, tenants }) => ({
          id: org.id,
          cells: {
            name: (
              <span className="flex items-center gap-2">
                <Link
                  href={`/organizations/${org.id}`}
                  className="hover:underline"
                >
                  <NameCell icon={Building2Icon}>{org.name}</NameCell>
                </Link>
                {platformBadge(org)}
              </span>
            ),
            slug: (
              <code className="font-mono text-xs text-muted-foreground">
                {org.slug}
              </code>
            ),
            tenants: tenantNames(tenants),
            created: date.format(new Date(org.created_at)),
            actions: (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      nativeButton={false}
                      aria-label={t("orgs.createTenant")}
                      render={
                        <Link href={`/organizations/${org.id}/tenants/new`} />
                      }
                    />
                  }
                >
                  <PlusIcon />
                </TooltipTrigger>
                <TooltipContent>{t("orgs.createTenant")}</TooltipContent>
              </Tooltip>
            ),
          },
        }))}
        cards={rows.map(({ organization: org, tenants }) => (
          <ResourceCard
            key={org.id}
            icon={Building2Icon}
            href={`/organizations/${org.id}`}
            title={org.name}
            meta={
              <span className="flex items-center gap-2">
                <span className="font-mono text-xs">{org.slug}</span>
                {platformBadge(org)}
              </span>
            }
            footer={t("orgs.summary", {
              count: tenants.length,
              date: date.format(new Date(org.created_at)),
            })}
          >
            {tenants.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tenants.map((tenant) => (
                  <Badge key={tenant.id} variant="secondary">
                    {tenant.name}
                  </Badge>
                ))}
              </div>
            )}
          </ResourceCard>
        ))}
        footer={<Pager page={page} total={total} params={state} />}
      />
    </>
  )
}
