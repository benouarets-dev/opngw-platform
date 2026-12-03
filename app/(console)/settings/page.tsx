import { KeyRoundIcon, MonitorSmartphoneIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/page/action-form"
import { DataTable } from "@/components/page/data-table"
import { PageHeader } from "@/components/page/page-header"
import { TocLayout } from "@/components/page/layouts"
import { RowActions } from "@/components/page/row-actions"
import { SectionCard } from "@/components/page/section-card"
import { Badge } from "@/components/ui/badge"
import { CardFooter } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"

import { generateRecoveryCodes, removePasskey, revokeSession } from "./actions"
import { AddPasskey } from "./add-passkey"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("settings.title") }
}

interface PasskeyInfo {
  id: string
  name: string
  created_at: string
  last_used_at: string | null
}

interface SessionInfo {
  id: string
  created_at: string
  last_seen_at: string
  expires_at: string
  persistent: boolean
  current: boolean
}

/** The signed-in person's account: passkeys, sessions and recovery codes. */
export default async function SettingsPage() {
  const [t, locale, passkeys, recovery, sessions] = await Promise.all([
    getT(),
    getLocale(),
    load<PasskeyInfo[]>("/me/passkeys"),
    load<{ remaining: number }>("/me/recovery-codes"),
    load<SessionInfo[]>("/account/sessions"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const sections = [
    { id: "passkeys", label: t("settings.passkeys") },
    { id: "sessions", label: t("sessions.title") },
    { id: "recovery", label: t("recovery.title") },
  ]

  return (
    <>
      <PageHeader
        title={t("settings.title")}
        description={t("settings.hint")}
      />
      <TocLayout toc={sections} label={t("settings.sections")}>
        <SectionCard
          id="passkeys"
          flush
          title={t("settings.passkeys")}
          description={t("settings.passkeysHint")}
          className="pb-0"
        >
          <DataTable
            bare
            columns={[
              t("settings.passkeyName"),
              t("settings.created"),
              t("settings.lastUsed"),
              { label: "", align: "right", className: "w-12" },
            ]}
            rows={passkeys.map((p) => ({
              key: p.id,
              cells: [
                <span key="n" className="font-medium">
                  {p.name}
                </span>,
                date.format(new Date(p.created_at)),
                p.last_used_at
                  ? date.format(new Date(p.last_used_at))
                  : t("nodes.never"),
                passkeys.length > 1 ? (
                  <RowActions
                    key="a"
                    label={p.name}
                    actions={[
                      {
                        label: t("common.delete"),
                        action: removePasskey.bind(null, p.id),
                        confirm: t("settings.removePasskeyConfirm", {
                          name: p.name,
                        }),
                        destructive: true,
                      },
                    ]}
                  />
                ) : null,
              ],
            }))}
            empty={t("settings.noPasskeys")}
            emptyIcon={KeyRoundIcon}
          />
          <CardFooter className="mt-4 border-t bg-muted/30 py-4">
            <AddPasskey />
          </CardFooter>
        </SectionCard>
        <SectionCard
          id="sessions"
          flush
          title={t("sessions.title")}
          description={t("sessions.hint")}
        >
          <DataTable
            bare
            columns={[
              t("sessions.started"),
              t("sessions.lastSeen"),
              t("sessions.expires"),
              t("sessions.kind"),
              { label: "", align: "right", className: "w-12" },
            ]}
            rows={sessions.map((s) => ({
              key: s.id,
              cells: [
                dateTime.format(new Date(s.created_at)),
                dateTime.format(new Date(s.last_seen_at)),
                dateTime.format(new Date(s.expires_at)),
                <span key="k" className="flex flex-wrap items-center gap-2">
                  {s.persistent
                    ? t("sessions.persistent")
                    : t("sessions.temporary")}
                  {s.current && (
                    <Badge variant="secondary">{t("sessions.current")}</Badge>
                  )}
                </span>,
                s.current ? null : (
                  <RowActions
                    key="a"
                    actions={[
                      {
                        label: t("sessions.revoke"),
                        action: revokeSession.bind(null, s.id),
                        confirm: t("sessions.revokeConfirm"),
                        destructive: true,
                      },
                    ]}
                  />
                ),
              ],
            }))}
            empty={t("sessions.empty")}
            emptyIcon={MonitorSmartphoneIcon}
          />
        </SectionCard>
        <div id="recovery" className="scroll-mt-20">
          <ActionForm
            action={generateRecoveryCodes}
            title={t("recovery.title")}
            description={t("recovery.hint")}
            hint={t("recovery.remaining", { count: recovery.remaining })}
            submit={t("recovery.generate")}
            confirm={t("recovery.generateConfirm")}
            variant="outline"
          />
        </div>
      </TocLayout>
    </>
  )
}
