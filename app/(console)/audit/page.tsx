import { AlertCircleIcon, DownloadIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/page/action-form"
import { CopyButton } from "@/components/page/copy-button"
import { PageHeader } from "@/components/page/page-header"
import { StatCards } from "@/components/page/stat-cards"
import { StatusBadge } from "@/components/page/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { AuditVerification } from "@/lib/types"

import { exportAudit } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("audit.title") }
}

/** The audit log's integrity (verified on every visit) and its export (ADR-0037). */
export default async function AuditPage() {
  await requirePlatformAdmin()
  const [t, locale, audit] = await Promise.all([
    getT(),
    getLocale(),
    load<AuditVerification>("/audit/verify"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const formatNumber = new Intl.NumberFormat(locale)
  return (
    <>
      <PageHeader
        title={t("audit.title")}
        description={t("audit.hint")}
        badge={
          audit.ok ? (
            <StatusBadge tone="success">{t("audit.intact")}</StatusBadge>
          ) : (
            <StatusBadge tone="danger">{t("audit.broken")}</StatusBadge>
          )
        }
      />
      {audit.problem && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{audit.problem}</AlertDescription>
        </Alert>
      )}
      <StatCards
        items={[
          {
            label: t("audit.integrity"),
            value: audit.ok ? t("audit.intact") : t("audit.broken"),
            tone: audit.ok ? "success" : "danger",
          },
          {
            label: t("audit.records"),
            value: formatNumber.format(audit.records),
          },
          {
            label: t("audit.checkpoints"),
            value: formatNumber.format(audit.checkpoints),
          },
          {
            label: t("audit.lastCheckpoint"),
            value: audit.last_checkpoint
              ? `#${audit.last_checkpoint.seq}`
              : "–",
            hint: audit.last_checkpoint
              ? dateTime.format(new Date(audit.last_checkpoint.at))
              : undefined,
          },
        ]}
      />
      <Card>
        <CardHeader>
          <CardTitle>{t("audit.publicKey")}</CardTitle>
          <CardDescription>{t("audit.verifyHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2">
            <code className="flex-1 font-mono text-xs break-all select-all">
              {audit.public_key}
            </code>
            <CopyButton value={audit.public_key} />
          </div>
        </CardContent>
      </Card>
      <ActionForm
        action={exportAudit}
        title={t("audit.exportTitle")}
        description={t("audit.exportHint")}
        submit={
          <>
            <DownloadIcon data-icon="inline-start" />
            {t("audit.export")}
          </>
        }
        variant="outline"
        success={false}
      />
    </>
  )
}
