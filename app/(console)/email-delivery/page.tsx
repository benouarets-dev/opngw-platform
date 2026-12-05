import { MailWarningIcon, SendIcon } from "lucide-react"
import type { Metadata } from "next"

import { DataTable } from "@/components/app/data-table"
import { Pager } from "@/components/app/pager"
import { SectionCard } from "@/components/app/section-card"
import { DetailList } from "@/components/opngw/detail-list"
import { EmptyState } from "@/components/opngw/empty-state"
import { MetricCell } from "@/components/opngw/metric-cell"
import { MetricStrip } from "@/components/opngw/metric-strip"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge } from "@/components/opngw/status-badge"
import { ApiError, load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { PAGE_SIZE, paginate } from "@/lib/paging"
import { requirePlatformAdmin } from "@/lib/session"
import type { EmailDelivery } from "@/lib/types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("emailDelivery.title") }
}

/** The delivery view, or `null` when the installation has no `[email]` (503). */
async function loadDelivery(): Promise<EmailDelivery | null> {
  try {
    return await load<EmailDelivery>("/platform/email/delivery")
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) return null
    throw error
  }
}

/**
 * How mail leaves the installation (opngw ADR-0123 §8): the delivery mode and, when opngw
 * delivers itself, the MTA's counters since the control plane started, its source addresses,
 * HELO name and the recipient domains it has connections to or recently failed on.
 */
export default async function EmailDeliveryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  await requirePlatformAdmin()
  const [query, t, locale, delivery] = await Promise.all([
    searchParams,
    getT(),
    getLocale(),
    loadDelivery(),
  ])
  const header = (
    <PageHeader
      title={t("emailDelivery.title")}
      description={t("emailDelivery.hint")}
      badge={
        delivery && (
          <StatusBadge tone="info">
            {t(`emailDelivery.mode.${delivery.mode}`)}
          </StatusBadge>
        )
      }
    />
  )
  if (!delivery) {
    return (
      <>
        {header}
        <EmptyState
          icon={MailWarningIcon}
          title={t("emailDelivery.unavailable")}
          description={t("emailDelivery.unavailableHint")}
        />
      </>
    )
  }
  const { mta } = delivery
  if (!mta) {
    return (
      <>
        {header}
        <EmptyState
          icon={SendIcon}
          title={t("emailDelivery.relay")}
          description={t("emailDelivery.relayHint")}
        />
      </>
    )
  }
  const number = new Intl.NumberFormat(locale)
  const n = (value: number) => number.format(value)
  const sessions = mta.tls_sessions + mta.plaintext_sessions
  const destinations = paginate(
    [...mta.destinations].sort((a, b) => a.domain.localeCompare(b.domain)),
    query.page
  )
  const mono = (value: string) => (
    <code className="font-mono text-xs break-all">{value}</code>
  )
  return (
    <>
      {header}
      <MetricStrip
        title={t("emailDelivery.recipients")}
        period={t("emailDelivery.sinceStart")}
      >
        <MetricCell
          label={t("emailDelivery.attempts")}
          value={n(mta.attempts)}
        />
        <MetricCell
          label={t("emailDelivery.delivered")}
          value={n(mta.delivered)}
          tone={mta.delivered > 0 ? "success" : "default"}
        />
        <MetricCell
          label={t("emailDelivery.deferred")}
          value={n(mta.deferred)}
          tone={mta.deferred > 0 ? "warning" : "default"}
        />
        <MetricCell
          label={t("emailDelivery.bounced")}
          value={n(mta.bounced)}
          tone={mta.bounced > 0 ? "danger" : "default"}
        />
      </MetricStrip>
      <MetricStrip
        title={t("emailDelivery.connections")}
        period={t("emailDelivery.sinceStart")}
      >
        <MetricCell
          label={t("emailDelivery.opened")}
          value={n(mta.connections)}
        />
        <MetricCell label={t("emailDelivery.reused")} value={n(mta.reused)} />
        <MetricCell
          label={t("emailDelivery.tlsSessions")}
          value={n(mta.tls_sessions)}
          tone={mta.tls_sessions > 0 ? "success" : "default"}
          hint={
            sessions > 0
              ? t("emailDelivery.share", {
                  percent: Math.round((mta.tls_sessions / sessions) * 100),
                })
              : undefined
          }
        />
        <MetricCell
          label={t("emailDelivery.plaintextSessions")}
          value={n(mta.plaintext_sessions)}
          tone={mta.plaintext_sessions > 0 ? "warning" : "default"}
        />
      </MetricStrip>
      <MetricStrip
        title={t("emailDelivery.mtaSts")}
        period={t("emailDelivery.sinceStart")}
      >
        <MetricCell
          label={t("emailDelivery.mtaStsEnforced")}
          value={n(mta.mta_sts_enforced)}
        />
        <MetricCell
          label={t("emailDelivery.mtaStsFailures")}
          value={n(mta.mta_sts_failures)}
          tone={mta.mta_sts_failures > 0 ? "danger" : "default"}
        />
        <MetricCell
          label={t("emailDelivery.mtaStsPolicies")}
          value={n(mta.mta_sts_policies)}
        />
      </MetricStrip>
      <DetailList
        title={t("emailDelivery.identity")}
        description={t("emailDelivery.identityHint")}
        items={[
          { label: t("emailDelivery.helo"), value: mono(mta.helo) },
          {
            label: t("emailDelivery.sourceAddresses"),
            value:
              mta.source_addresses.length > 0 ? (
                <span className="flex flex-col gap-1">
                  {mta.source_addresses.map((a) => (
                    <code key={a} className="font-mono text-xs">
                      {a}
                    </code>
                  ))}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  {t("emailDelivery.systemDefault")}
                </span>
              ),
          },
        ]}
      />
      <SectionCard
        title={t("emailDelivery.destinations")}
        description={t("emailDelivery.destinationsHint")}
        flush
      >
        <DataTable
          id="email-delivery-destinations"
          bare
          columns={[
            { id: "domain", header: t("emailDelivery.domain") },
            { id: "busy", header: t("emailDelivery.busy"), align: "right" },
            { id: "idle", header: t("emailDelivery.idle"), align: "right" },
            { id: "error", header: t("emailDelivery.lastError") },
          ]}
          empty={t("emailDelivery.noDestinations")}
          rows={destinations.rows.map((d) => ({
            id: d.domain,
            cells: {
              domain: mono(d.domain),
              busy: n(d.busy),
              idle: n(d.idle),
              error: d.last_error ? (
                <span className="max-w-md text-xs break-words text-destructive">
                  {d.last_error}
                </span>
              ) : (
                <span className="text-muted-foreground">–</span>
              ),
            },
          }))}
        />
        {destinations.total > PAGE_SIZE && (
          <div className="border-t px-6 py-3">
            <Pager page={destinations.page} total={destinations.total} />
          </div>
        )}
      </SectionCard>
    </>
  )
}
