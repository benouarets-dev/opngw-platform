import { Building2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ActionForm } from "@/components/app/action-form"
import { DataTable } from "@/components/app/data-table"
import { DeleteDialog } from "@/components/deletions/delete-dialog"
import {
  CancelDeletion,
  DeletionBadge,
  DeletionDetails,
} from "@/components/deletions/scheduled"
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
  DeletionPreview,
  Organization,
  OrganizationDeletion,
  ReservedDomains,
  Tenant,
} from "@/lib/types"

import { deleteNow, scheduleDeletion } from "../../deletions/actions"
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
  const [tenants, blockers, preview] = await Promise.all([
    load<Tenant[]>(`/organizations/${id}/tenants`),
    deletionBlockers(id),
    load<DeletionPreview>(`/platform/deletions/preview?organization_id=${id}`),
  ])
  // What deleting each tenant means, and whether a deletion covers it already.
  const previews = await Promise.all(
    tenants.map((tenant) =>
      load<DeletionPreview>(
        `/platform/deletions/preview?tenant_id=${tenant.id}`
      )
    )
  )
  const orgDeletion =
    preview.scheduled?.kind === "organization" ? preview.scheduled : null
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
            { id: "deletion", header: t("deletions.column"), align: "right" },
          ]}
          empty={t("orgs.noTenants")}
          rows={tenants.map((tenant, i) => {
            const scheduled = previews[i].scheduled
            return {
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
                deletion: scheduled ? (
                  <span className="flex flex-wrap items-center justify-end gap-2">
                    <DeletionBadge t={t} view={scheduled} />
                    {scheduled.kind === "tenant" && (
                      <CancelDeletion t={t} view={scheduled} size="sm" />
                    )}
                  </span>
                ) : (
                  <span className="flex justify-end">
                    <DeleteDialog
                      id={`delete-tenant-${tenant.id}`}
                      title={t("deletions.tenantTitle", { name: tenant.name })}
                      description={t("deletions.tenantDescription")}
                      trigger={
                        <Button variant="outline" size="sm">
                          <Trash2Icon data-icon="inline-start" />
                          {t("deletions.deleteEllipsis")}
                        </Button>
                      }
                      preview={previews[i]}
                      schedule={scheduleDeletion.bind(null, {
                        tenant_id: tenant.id,
                      })}
                      now={deleteNow.bind(null, { tenant_id: tenant.id })}
                    />
                  </span>
                ),
              },
            }
          })}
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
          orgDeletion
            ? {
                title: <DeletionBadge t={t} view={orgDeletion} />,
                description: (
                  <DeletionDetails t={t} locale={locale} view={orgDeletion} />
                ),
                action: <CancelDeletion t={t} view={orgDeletion} />,
              }
            : {
                title: t("orgDelete.action"),
                description: t("orgDelete.rowHint"),
                action: (
                  <DeleteDialog
                    id={`delete-org-${id}`}
                    title={t("orgDelete.title", { name: organization.name })}
                    description={t("orgDelete.description")}
                    trigger={
                      <Button variant="destructive">
                        <Trash2Icon data-icon="inline-start" />
                        {t("orgDelete.action")}
                      </Button>
                    }
                    preview={preview}
                    blockers={blockers}
                    schedule={scheduleDeletion.bind(null, {
                      organization_id: id,
                    })}
                    now={deleteNow.bind(null, { organization_id: id })}
                  />
                ),
              },
        ]}
      />
    </>
  )
}
