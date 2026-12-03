import { Building2Icon } from "lucide-react"
import type { Metadata } from "next"

import { CreateDialog } from "@/components/page/create-dialog"
import { DataTable, SearchField } from "@/components/page/data-table"
import { EmptyState } from "@/components/page/empty-state"
import { TextField } from "@/components/page/fields"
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

import { createOrganization, createTenant } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("orgs.title") }
}

const SLUG = "[a-z0-9-]+"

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
        <CreateDialog
          trigger={t("orgs.new")}
          title={t("orgs.new")}
          action={createOrganization}
          submit={t("orgs.create")}
        >
          <TextField
            name="name"
            label={t("common.name")}
            required
            maxLength={100}
            placeholder="Acme"
          />
          <TextField
            name="slug"
            label={t("orgs.slug")}
            description={t("orgs.slugHint")}
            required
            pattern={SLUG}
            maxLength={63}
            placeholder="acme"
          />
        </CreateDialog>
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
                <CreateDialog
                  trigger={t("orgs.createTenant")}
                  title={t("orgs.createTenantIn", { name: org.name })}
                  action={createTenant.bind(null, org.id)}
                  submit={t("orgs.createTenant")}
                  variant="outline"
                  size="sm"
                >
                  <TextField
                    id={`tenant-name-${org.id}`}
                    name="name"
                    label={t("orgs.tenantName")}
                    required
                    maxLength={100}
                    placeholder="Production"
                  />
                  <TextField
                    id={`tenant-slug-${org.id}`}
                    name="slug"
                    label={t("orgs.slug")}
                    description={t("orgs.slugHint")}
                    required
                    pattern={SLUG}
                    maxLength={63}
                    placeholder="prod"
                  />
                </CreateDialog>
              }
            >
              <DataTable
                columns={[t("common.name"), t("orgs.slug"), t("orgs.created")]}
                rows={tenants.map((tenant) => ({
                  key: tenant.id,
                  cells: [
                    <span key="n" className="font-medium">
                      {tenant.name}
                    </span>,
                    <code key="s" className="font-mono text-xs">
                      {tenant.slug}
                    </code>,
                    date.format(new Date(tenant.created_at)),
                  ],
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
