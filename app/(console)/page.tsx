import { Building2Icon } from "lucide-react"
import type { Metadata } from "next"

import { NewButton } from "@/components/page/new-button"
import { DataTable, SearchField } from "@/components/page/data-table"
import { EmptyState } from "@/components/page/empty-state"
import { PageHeader } from "@/components/page/page-header"
import { Pager } from "@/components/page/pager"
import { SectionCard } from "@/components/page/section-card"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"
import type { Organization, Tenant } from "@/lib/types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("orgs.title") }
}

/** Organizations of the installation and their tenants; new ones are created here. */
export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  await requirePlatformAdmin()
  const [t, locale, { q, page }, organizations] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<Organization[]>("/organizations"),
  ])
  const tenants = await Promise.all(
    organizations.map((o) => load<Tenant[]>(`/organizations/${o.id}/tenants`))
  )
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const all = organizations.map((organization, i) => ({
    organization,
    tenants: tenants[i],
  }))
  const shown = all.filter(
    (e) =>
      matches(q, e.organization.name, e.organization.slug) ||
      e.tenants.some((tenant) => matches(q, tenant.name, tenant.slug))
  )
  const paged = paginate(shown, page)

  return (
    <>
      <PageHeader title={t("orgs.title")} description={t("orgs.hint")}>
        <NewButton href="/organizations/new">{t("orgs.new")}</NewButton>
      </PageHeader>
      {organizations.length === 0 ? (
        <EmptyState
          icon={Building2Icon}
          title={t("orgs.empty")}
          description={t("orgs.emptyHint")}
        />
      ) : (
        <>
          <SearchField placeholder={t("search.table")} value={q} />
          {shown.length === 0 && <EmptyState title={t("search.noResults")} />}
          {paged.rows.map(({ organization: org, tenants }) => (
            <SectionCard
              key={org.id}
              flush
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {org.name}
                  <Badge variant="outline" className="font-mono font-normal">
                    {org.slug}
                  </Badge>
                </span>
              }
              description={t("orgs.summary", {
                count: tenants.length,
                date: date.format(new Date(org.created_at)),
              })}
              action={
                <NewButton
                  href={`/organizations/${org.id}/tenants/new`}
                  variant="outline"
                  size="sm"
                >
                  {t("orgs.createTenant")}
                </NewButton>
              }
            >
              <DataTable
                id="org-tenants"
                columns={[
                  { id: "name", header: t("common.name"), sortable: true },
                  { id: "slug", header: t("orgs.slug"), sortable: true },
                  { id: "created", header: t("orgs.created"), sortable: true },
                ]}
                rows={tenants.map((tenant) => ({
                  id: tenant.id,
                  sortValues: {
                    name: tenant.name,
                    slug: tenant.slug,
                    created: tenant.created_at,
                  },
                  cells: {
                    name: <span className="font-medium">{tenant.name}</span>,
                    slug: (
                      <code className="font-mono text-xs">{tenant.slug}</code>
                    ),
                    created: date.format(new Date(tenant.created_at)),
                  },
                }))}
                empty={t("orgs.noTenants")}
                bare
              />
            </SectionCard>
          ))}
          <Pager page={paged.page} total={paged.total} params={{ q }} />
        </>
      )}
    </>
  )
}
