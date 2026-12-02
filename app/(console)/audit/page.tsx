import { HistoryIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/action-form"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import type { AuditVerification } from "@/lib/types"

import { exportAudit } from "./actions"

export const metadata: Metadata = { title: "Audit log" }

/**
 * Integrity of the audit log (ADR-0037): the hash chain and the signed checkpoints, checked on
 * every visit, and the export for offline verification.
 */
export default async function AuditPage() {
  const [t, locale, result] = await Promise.all([
    getT(),
    getLocale(),
    load<AuditVerification>("/audit/verify"),
  ])
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const facts: [string, React.ReactNode][] = [
    [t("audit.records"), result.records],
    [t("audit.checkpoints"), result.checkpoints],
    [
      t("audit.lastCheckpoint"),
      result.last_checkpoint
        ? `#${result.last_checkpoint.seq} · ${date.format(new Date(result.last_checkpoint.at))}`
        : "–",
    ],
  ]
  return (
    <>
      <PageHeader
        icon={HistoryIcon}
        title={t("audit.title")}
        description={t("audit.hint")}
      >
        <ActionForm
          action={exportAudit}
          submit={t("audit.export")}
          success={false}
          variant="outline"
        />
      </PageHeader>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {t("audit.integrity")}
            <Badge variant={result.ok ? "secondary" : "destructive"}>
              {result.ok ? t("audit.intact") : t("audit.broken")}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          {result.problem && (
            <p className="text-destructive">{result.problem}</p>
          )}
          <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-[max-content_1fr]">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground">{t("audit.verifyHint")}</p>
          <code className="rounded-md bg-muted px-3 py-2 text-xs break-all select-all">
            {result.public_key}
          </code>
        </CardContent>
      </Card>
    </>
  )
}
