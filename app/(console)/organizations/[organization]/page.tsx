import { Building2Icon, PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ActionForm } from "@/components/app/action-form"
import { DataTable } from "@/components/app/data-table"
import { DeleteOrganization } from "@/components/organizations/delete-organization"
import { SectionCard } from "@/components/app/section-card"
import { DangerZone } from "@/components/opngw/danger-zone"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge } from "@/components/opngw/status-badge"
import { Button } from "@/components/ui/button"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type {
  DeletionBlocker,
  Organization,
  OrganizationDeletion,
  ReservedDomains,
  Tenant,
} from "@/lib/types"

import { deleteOrganization } from "../../actions"
import { setPlatformOrganization } from "../../reserved-domains/actions"
import { ViolationsTable } from "../../reserved-domains/violations"

/** What an organization still holds, or null when it cannot be read (older API). */
async function deletionBlockers(
  org: string
): Promise<DeletionBlocker[] | null> {
  try {
    const deletion = await load<OrganizationDeletion>(
      `/organizations/${encodeURIComponent(org)}/deletion`
    )
    return deletion.blockers
  } catch {
    return null
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("nav.organizations") }
}

/** An organization: its tenants and whether it may use reserved domains (ADR-0113). */
export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ organization: string }>
}) {
  await requirePlatformAdmin()
  const [{ organization: id }, t, locale, organizations, reserved] =
    await Promise.all([
      params,
      getT(),
      getLocale(),
      load<Organization[]>("/organizations"),
      load<ReservedDomains>("/platform/reserved-domains"),
    ])
  const organization = organizations.find((o) => o.id === id)
  if (!organization) notFound()
  const [tenants, blockers] = await Promise.all([
    load<Tenant[]>(`/organizations/${id}/tenants`),
    deletionBlockers(id),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const mark = reserved.platform_organizations.find(
    (p) => p.organization_id === id
  )
  const suffixes = reserved.suffixes.join(", ")
  const violations = reserved.violations.filter((v) => v.organization_id === id)

  return (
    <>
      <PageHeader
        title={organization.name}
        badge={
          mark && <StatusBadge tone="info">{t("orgs.platform")}</StatusBadge>
        }
        description={
          <code className="font-mono text-xs">{organization.slug}</code>
        }
      >
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={`/organizations/${id}/tenants/new`} />}
        >
          <PlusIcon data-icon="inline-start" />
          {t("orgs.createTenant")}
        </Button>
      </PageHeader>
      <SectionCard
        title={t("orgDetail.platformTitle")}
        description={
          reserved.suffixes.length === 0
            ? t("orgDetail.platformNone")
            : mark
              ? t("orgDetail.platformOn", { suffixes })
              : t("orgDetail.platformOff", { suffixes })
        }
        action={
          <ActionForm
            action={setPlatformOrganization.bind(null, id, !mark)}
            submit={mark ? t("orgDetail.disable") : t("orgDetail.enable")}
            confirm={
              mark
                ? t("orgDetail.disableConfirm", { name: organization.name })
                : t("orgDetail.enableConfirm", { name: organization.name })
            }
            variant={mark ? "outline" : "default"}
            size="sm"
          />
        }
      >
        {mark && (
          <p className="text-sm text-muted-foreground">
            {t("orgDetail.marked", {
              date: date.format(new Date(mark.marked_at)),
            })}
          </p>
        )}
      </SectionCard>
      <SectionCard
        title={t("orgs.tenants")}
        description={t("orgDetail.tenantsHint")}
        flush
      >
        <DataTable
          bare
          id="organization-tenants"
          columns={[
            { id: "name", header: t("common.name") },
            { id: "slug", header: t("orgs.slug") },
            { id: "created", header: t("orgs.created") },
          ]}
          empty={t("orgs.noTenants")}
          rows={tenants.map((tenant) => ({
            id: tenant.id,
            cells: {
              name: (
                <span className="flex items-center gap-2 font-medium">
                  <Building2Icon className="size-4 text-muted-foreground" />
                  {tenant.name}
                </span>
              ),
              slug: (
                <code className="font-mono text-xs text-muted-foreground">
                  {tenant.slug}
                </code>
              ),
              created: date.format(new Date(tenant.created_at)),
            },
          }))}
        />
      </SectionCard>
      {violations.length > 0 && (
        <SectionCard
          title={t("orgDetail.violations")}
          description={t("orgDetail.violationsHint")}
          flush
        >
          <ViolationsTable
            id="organization-violations"
            t={t}
            violations={violations}
          />
        </SectionCard>
      )}
      <DangerZone
        id="danger"
        title={t("orgDelete.dangerZone")}
        rows={[
          {
            title: t("orgDelete.action"),
            description: t("orgDelete.rowHint"),
            action: (
              <DeleteOrganization
                slug={organization.slug}
                name={organization.name}
                blockers={blockers}
                action={deleteOrganization.bind(null, id)}
              />
            ),
          },
        ]}
      />
    </>
  )
}
