import { CalendarClockIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { DataTable } from "@/components/app/data-table"
import { Pager } from "@/components/app/pager"
import { Countdown } from "@/components/deletions/countdown"
import { CancelDeletion, DeletionBadge } from "@/components/deletions/scheduled"
import { PageHeader } from "@/components/opngw/page-header"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { paginate } from "@/lib/paging"
import { requirePlatformAdmin } from "@/lib/session"
import type { DeletionView } from "@/lib/types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("deletions.title") }
}

/** Every scheduled and running deletion, the soonest first, with countdown and cancel. */
export default async function DeletionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  await requirePlatformAdmin()
  const [t, locale, query, deletions] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<DeletionView[]>("/platform/deletions"),
  ])
  const { rows, page, total } = paginate(deletions, query.page)
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  return (
    <>
      <PageHeader
        title={t("deletions.title")}
        description={t("deletions.hint")}
      />
      <DataTable
        id="deletions"
        columns={[
          { id: "target", header: t("deletions.target") },
          { id: "organization", header: t("deletions.kindOrganization") },
          { id: "runAt", header: t("deletions.runAt") },
          { id: "left", header: t("deletions.timeLeft") },
          { id: "suspended", header: t("deletions.suspended") },
          { id: "state", header: t("deletions.state") },
          { id: "actions", header: "", align: "right", className: "w-0" },
        ]}
        empty={t("deletions.empty")}
        emptyIcon={CalendarClockIcon}
        emptyDescription={t("deletions.emptyHint")}
        rows={rows.map((d) => ({
          id: d.id,
          cells: {
            target: (
              <span className="flex flex-col">
                <span className="font-medium">
                  {d.kind === "tenant"
                    ? (d.tenant_name ?? d.tenant_id)
                    : (d.organization_name ?? d.organization_id)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {d.kind === "tenant"
                    ? t("deletions.kindTenant")
                    : t("deletions.kindOrganization")}
                </span>
              </span>
            ),
            organization: (
              <Link
                href={`/organizations/${d.organization_id}`}
                className="hover:underline"
              >
                {d.organization_name ?? d.organization_id}
              </Link>
            ),
            runAt: date.format(new Date(d.run_at)),
            left: <Countdown runAt={d.run_at} secondsLeft={d.seconds_left} />,
            suspended: d.suspend ? t("deletions.yes") : t("deletions.no"),
            state: <DeletionBadge t={t} view={d} />,
            actions: <CancelDeletion t={t} view={d} size="sm" />,
          },
        }))}
        footer={<Pager page={page} total={total} />}
      />
    </>
  )
}
