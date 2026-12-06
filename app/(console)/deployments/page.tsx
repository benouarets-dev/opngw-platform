import { PlusIcon, RefreshCwIcon, ServerIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { DataTable } from "@/components/app/data-table"
import { Pager } from "@/components/app/pager"
import { RowActions } from "@/components/app/row-actions"
import { SectionCard } from "@/components/app/section-card"
import { EmptyState } from "@/components/opngw/empty-state"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge, type Tone } from "@/components/opngw/status-badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { PAGE_SIZE, pageOf } from "@/lib/paging"
import { requirePlatformAdmin } from "@/lib/session"

import { ROLES } from "../nodes/roles"
import type { InfrastructureProvider } from "../providers/types"
import { removeNode } from "./actions"
import { STEPS, type ProvisioningJob } from "./types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("nav.deployments") }
}

const TONE: Record<ProvisioningJob["state"], Tone> = {
  requested: "info",
  creating: "info",
  enrolling: "info",
  ready: "success",
  draining: "warning",
  failed: "danger",
  cleaned: "neutral",
}

/** Share of the way from request to a ready node. */
function progress(state: ProvisioningJob["state"]) {
  const step = STEPS.indexOf(state as (typeof STEPS)[number])
  return step < 0 ? 100 : Math.round((step / (STEPS.length - 1)) * 100)
}

/**
 * Nodes created through infrastructure providers (opngw ADR-0119): one provisioning job per node
 * with its progress, newest first and paged in the URL (`?page=`). Node details stay on the
 * platform; the page reloads with "Refresh" to show new progress.
 */
export default async function DeploymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  await requirePlatformAdmin()
  const page = pageOf((await searchParams).page)
  const [t, locale, jobs, providers] = await Promise.all([
    getT(),
    getLocale(),
    load<{ jobs: ProvisioningJob[]; total: number }>(
      `/platform/infrastructure/provisioning-jobs?offset=${(page - 1) * PAGE_SIZE}&limit=${PAGE_SIZE}`
    ),
    load<InfrastructureProvider[]>("/platform/infrastructure/providers"),
  ])
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const deploy = (
    <Button nativeButton={false} render={<Link href="/deployments/new" />}>
      <PlusIcon data-icon="inline-start" />
      {t("deployments.new")}
    </Button>
  )
  const providerName = (id: string) =>
    providers.find((p) => p.id === id)?.name ?? "–"
  return (
    <>
      <PageHeader
        title={t("nav.deployments")}
        description={t("deployments.hint")}
      >
        {jobs.total > 0 && (
          <>
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link href={`/deployments${page > 1 ? `?page=${page}` : ""}`} />
              }
            >
              <RefreshCwIcon data-icon="inline-start" />
              {t("deployments.refresh")}
            </Button>
            {deploy}
          </>
        )}
      </PageHeader>
      {jobs.total === 0 ? (
        <EmptyState
          icon={ServerIcon}
          title={t("deployments.empty")}
          description={
            providers.length === 0
              ? t("deployments.noProviders")
              : t("deployments.emptyHint")
          }
        >
          {providers.length === 0 ? (
            <Button
              nativeButton={false}
              render={<Link href="/providers/new" />}
            >
              <PlusIcon data-icon="inline-start" />
              {t("providers.create")}
            </Button>
          ) : (
            deploy
          )}
        </EmptyState>
      ) : (
        <SectionCard title={t("deployments.jobs")} flush>
          <DataTable
            bare
            id="provisioning-jobs"
            columns={[
              { id: "name", header: t("common.name") },
              { id: "role", header: t("common.role") },
              { id: "provider", header: t("deployments.provider") },
              { id: "placement", header: t("deployments.placement") },
              { id: "state", header: t("common.status") },
              { id: "created", header: t("common.created") },
              { id: "actions", header: "", align: "right", className: "w-0" },
            ]}
            empty={t("deployments.empty")}
            rows={jobs.jobs.map((job) => ({
              id: job.id,
              cells: {
                name: <span className="font-medium">{job.name}</span>,
                role: t(ROLES[job.role]),
                provider: providerName(job.provider_id),
                placement: [job.region, job.location, job.size]
                  .filter(Boolean)
                  .join(" · "),
                state: (
                  <div className="flex min-w-40 flex-col gap-1.5">
                    <StatusBadge tone={TONE[job.state]}>
                      {t(`deployments.state.${job.state}`)}
                    </StatusBadge>
                    {STEPS.includes(job.state as (typeof STEPS)[number]) &&
                      job.state !== "ready" && (
                        <Progress
                          value={progress(job.state)}
                          aria-label={t("deployments.progress")}
                        />
                      )}
                    {job.error && (
                      <span className="text-xs text-muted-foreground">
                        {job.error}
                      </span>
                    )}
                  </div>
                ),
                created: date.format(new Date(job.created_at)),
                actions:
                  job.pool_id ||
                  ["draining", "failed", "cleaned"].includes(
                    job.state
                  ) ? null : (
                    <RowActions
                      actions={[
                        {
                          label:
                            job.state === "ready"
                              ? t("deployments.drain")
                              : t("deployments.cancel"),
                          action: removeNode.bind(null, job.id),
                          confirm:
                            job.state === "ready"
                              ? t("deployments.drainConfirm", {
                                  name: job.name,
                                })
                              : t("deployments.cancelConfirm", {
                                  name: job.name,
                                }),
                          destructive: true,
                        },
                      ]}
                    />
                  ),
              },
            }))}
          />
        </SectionCard>
      )}
      <Pager page={page} total={jobs.total} />
    </>
  )
}
