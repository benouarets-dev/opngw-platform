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
            id="passkeys"
            bare
            columns={[
              { id: "name", header: t("settings.passkeyName"), sortable: true },
              { id: "created", header: t("settings.created"), sortable: true },
              {
                id: "lastUsed",
                header: t("settings.lastUsed"),
                sortable: true,
              },
              { id: "actions", header: "", align: "right", className: "w-12" },
            ]}
            rows={passkeys.map((p) => ({
              id: p.id,
              sortValues: {
                created: p.created_at,
                lastUsed: p.last_used_at,
              },
              cells: {
                name: <span className="font-medium">{p.name}</span>,
                created: date.format(new Date(p.created_at)),
                lastUsed: p.last_used_at
                  ? date.format(new Date(p.last_used_at))
                  : t("nodes.never"),
                actions:
                  passkeys.length > 1 ? (
                    <RowActions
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
              },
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
            id="sessions"
            bare
            columns={[
              { id: "started", header: t("sessions.started"), sortable: true },
              {
                id: "lastSeen",
                header: t("sessions.lastSeen"),
                sortable: true,
              },
              { id: "expires", header: t("sessions.expires"), sortable: true },
              { id: "kind", header: t("sessions.kind") },
              { id: "actions", header: "", align: "right", className: "w-12" },
            ]}
            rows={sessions.map((s) => ({
              id: s.id,
              sortValues: {
                started: s.created_at,
                lastSeen: s.last_seen_at,
                expires: s.expires_at,
              },
              cells: {
                started: dateTime.format(new Date(s.created_at)),
                lastSeen: dateTime.format(new Date(s.last_seen_at)),
                expires: dateTime.format(new Date(s.expires_at)),
                kind: (
                  <span className="flex flex-wrap items-center gap-2">
                    {s.persistent
                      ? t("sessions.persistent")
                      : t("sessions.temporary")}
                    {s.current && (
                      <Badge variant="secondary">{t("sessions.current")}</Badge>
                    )}
                  </span>
                ),
                actions: s.current ? null : (
                  <RowActions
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
              },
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
