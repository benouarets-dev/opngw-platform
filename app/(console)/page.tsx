import { Building2Icon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/action-form"
import { DataTable } from "@/components/data-table"
import { TextField } from "@/components/field"
import { CreateDialog } from "@/components/create-dialog"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import type { Organization, Tenant } from "@/lib/types"

import { createOrganization, createTenant } from "./actions"

export const metadata: Metadata = { title: "Organizations" }

/** All organizations of the installation with their tenants (platform task). */
export default async function OrganizationsPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const organizations = await load<Organization[]>("/organizations")
  const tenants = await Promise.all(
    organizations.map((o) => load<Tenant[]>(`/organizations/${o.id}/tenants`))
  )
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  return (
    <>
      <PageHeader
        icon={Building2Icon}
        title={t("orgs.title")}
        description={t("orgs.hint")}
      >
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
            hint={t("orgs.slugHint")}
            required
            pattern="[a-z0-9-]+"
            maxLength={63}
            placeholder="acme"
          />
        </CreateDialog>
      </PageHeader>
      {organizations.map((o, i) => (
        <Card key={o.id}>
          <CardHeader>
            <CardTitle>
              {o.name}{" "}
              <code className="text-xs font-normal text-muted-foreground">
                {o.slug}
              </code>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <DataTable
              columns={[t("common.name"), t("orgs.slug"), t("orgs.created")]}
              empty={t("orgs.noTenants")}
              rows={tenants[i].map((tenant) => [
                tenant.name,
                <code key="s">{tenant.slug}</code>,
                date.format(new Date(tenant.created_at)),
              ])}
            />
            <ActionForm
              action={createTenant.bind(null, o.id)}
              submit={t("orgs.createTenant")}
              className="flex flex-wrap items-end gap-4"
            >
              <TextField
                id={`tenant-name-${o.id}`}
                name="name"
                label={t("orgs.tenantName")}
                required
                maxLength={100}
                placeholder="Production"
              />
              <TextField
                id={`tenant-slug-${o.id}`}
                name="slug"
                label={t("orgs.slug")}
                required
                pattern="[a-z0-9-]+"
                maxLength={63}
                placeholder="prod"
              />
            </ActionForm>
          </CardContent>
        </Card>
      ))}
    </>
  )
}
