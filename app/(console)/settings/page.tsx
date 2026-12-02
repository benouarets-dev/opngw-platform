import { SettingsIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/action-form"
import { DataTable } from "@/components/data-table"
import { TextField } from "@/components/field"
import { PageHeader } from "@/components/page-header"
import { PasskeyForm } from "@/components/passkey-form"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"

import {
  generateRecoveryCodes,
  passkeyFinish,
  passkeyStart,
  removePasskey,
  revokeSession,
} from "./actions"

export const metadata: Metadata = { title: "Settings" }

interface SessionInfo {
  id: string
  created_at: string
  last_seen_at: string
  expires_at: string
  persistent: boolean
  current: boolean
}

interface PasskeyInfo {
  id: string
  name: string
  created_at: string
  last_used_at: string | null
}

/** Account settings of the platform admin: passkeys, sessions, recovery codes. */
export default async function SettingsPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const [passkeys, recovery, sessions] = await Promise.all([
    load<PasskeyInfo[]>("/me/passkeys"),
    load<{ remaining: number }>("/me/recovery-codes"),
    load<SessionInfo[]>("/account/sessions"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })

  return (
    <>
      <PageHeader icon={SettingsIcon} title={t("settings.title")} />
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.passkeys")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <DataTable
            columns={[t("settings.passkeyName"), t("settings.lastUsed"), ""]}
            empty="–"
            rows={passkeys.map((p) => [
              p.name,
              p.last_used_at
                ? date.format(new Date(p.last_used_at))
                : t("nodes.never"),
              passkeys.length > 1 ? (
                <ActionForm
                  key="d"
                  action={removePasskey.bind(null, p.id)}
                  submit={t("common.delete")}
                  variant="ghost"
                  size="sm"
                />
              ) : null,
            ])}
          />
          <div className="max-w-sm">
            <PasskeyForm
              mode="create"
              start={passkeyStart}
              finish={passkeyFinish}
              submit={t("settings.addPasskey")}
            >
              <TextField
                name="name"
                label={t("settings.passkeyName")}
                required
                maxLength={100}
                placeholder="MacBook"
              />
            </PasskeyForm>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("sessions.title")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="max-w-2xl text-sm text-muted-foreground">
            {t("sessions.hint")}
          </p>
          <DataTable
            columns={[
              t("sessions.started"),
              t("sessions.lastSeen"),
              t("sessions.expires"),
              t("sessions.kind"),
              "",
            ]}
            empty="–"
            rows={sessions.map((s) => [
              dateTime.format(new Date(s.created_at)),
              dateTime.format(new Date(s.last_seen_at)),
              dateTime.format(new Date(s.expires_at)),
              <span key="k" className="flex items-center gap-2">
                {s.persistent
                  ? t("sessions.persistent")
                  : t("sessions.temporary")}
                {s.current && (
                  <Badge variant="secondary">{t("sessions.current")}</Badge>
                )}
              </span>,
              s.current ? null : (
                <ActionForm
                  key="r"
                  action={revokeSession.bind(null, s.id)}
                  submit={t("sessions.revoke")}
                  variant="ghost"
                  size="sm"
                />
              ),
            ])}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("recovery.title")}</CardTitle>
        </CardHeader>
        <CardContent className="flex max-w-2xl flex-col gap-4 text-sm">
          <p className="text-muted-foreground">{t("recovery.hint")}</p>
          <p className="font-medium">
            {t("recovery.remaining", { count: recovery.remaining })}
          </p>
          <ActionForm
            action={generateRecoveryCodes}
            submit={t("recovery.generate")}
            variant="outline"
          />
        </CardContent>
      </Card>
    </>
  )
}
