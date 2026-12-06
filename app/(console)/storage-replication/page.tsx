import { DatabaseIcon } from "lucide-react"
import type { Metadata } from "next"

import { DataTable } from "@/components/app/data-table"
import { Pager } from "@/components/app/pager"
import { SectionCard } from "@/components/app/section-card"
import { EmptyState } from "@/components/opngw/empty-state"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge, type Tone } from "@/components/opngw/status-badge"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { PAGE_SIZE, pageOf } from "@/lib/paging"
import { requirePlatformAdmin } from "@/lib/session"

import type { ReplicationPage, ReplicationStatus } from "./types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("nav.storageReplication") }
}

const TONE: Record<ReplicationStatus, Tone> = {
  replicated: "success",
  degraded: "warning",
  unavailable: "danger",
  unplaced: "neutral",
}

/**
 * Replication of every bucket (opngw ADR-0139): tenant buckets and the platform's backup buckets,
 * with status, replication factor, epoch and replica counts, paged by name in the URL (`?page=`
 * becomes the API's `offset`/`limit`).
 */
export default async function StorageReplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  await requirePlatformAdmin()
  const page = pageOf((await searchParams).page)
  const [t, data] = await Promise.all([
    getT(),
    load<ReplicationPage>(
      `/storage/replication?offset=${(page - 1) * PAGE_SIZE}&limit=${PAGE_SIZE}`
    ),
  ])
  const unplaced = data.buckets.some((b) => b.status === "unplaced")
  return (
    <>
      <PageHeader
        title={t("nav.storageReplication")}
        description={t("replication.hint")}
      />
      {data.total === 0 ? (
        <EmptyState icon={DatabaseIcon} title={t("replication.empty")} />
      ) : (
        <SectionCard
          title={t("nav.storageReplication")}
          description={unplaced ? t("replication.unplacedHint") : undefined}
          flush
        >
          <DataTable
            bare
            id="storage-replication"
            columns={[
              { id: "name", header: t("replication.bucket") },
              { id: "owner", header: t("replication.owner") },
              { id: "status", header: t("common.status") },
              { id: "factor", header: t("replication.factor"), align: "right" },
              { id: "replicas", header: t("replication.replicas") },
              { id: "epoch", header: t("replication.epoch"), align: "right" },
            ]}
            empty={t("replication.empty")}
            rows={data.buckets.map((bucket) => {
              const ready = bucket.replicas.filter((r) => r.ready).length
              const inSync = bucket.replicas.filter((r) => r.in_sync).length
              return {
                id: bucket.bucket_id,
                cells: {
                  name: <span className="font-medium">{bucket.name}</span>,
                  owner: bucket.tenant_id ? (
                    <code className="font-mono text-xs">
                      {bucket.tenant_id}
                    </code>
                  ) : (
                    t("replication.platformBackup")
                  ),
                  status: (
                    <StatusBadge tone={TONE[bucket.status] ?? "neutral"}>
                      {t(`replication.status.${bucket.status}`)}
                    </StatusBadge>
                  ),
                  factor: bucket.replication_factor,
                  replicas:
                    bucket.replicas.length === 0 ? (
                      "—"
                    ) : (
                      <div className="flex flex-col">
                        <span>
                          {t("replication.replicasCount", {
                            ready: String(ready),
                            total: String(bucket.replicas.length),
                          })}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t("replication.inSyncCount", {
                            count: String(inSync),
                          })}
                        </span>
                      </div>
                    ),
                  epoch: bucket.epoch ?? "—",
                },
                sortValues: {
                  replicas: ready,
                  epoch: bucket.epoch ?? -1,
                },
              }
            })}
          />
        </SectionCard>
      )}
      <Pager page={page} total={data.total} />
    </>
  )
}
