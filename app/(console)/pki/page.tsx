import { ShieldCheckIcon } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ActionForm } from "@/components/action-form"
import { DataTable } from "@/components/data-table"
import { CheckboxField, TextField } from "@/components/field"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"
import type { PkiInfo } from "@/lib/types"

import { bringRootOnline, setupPki, takeRootOffline } from "./actions"

export const metadata: Metadata = { title: "PKI" }

export default async function PkiPage() {
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const [t, locale, pki] = await Promise.all([
    getT(),
    getLocale(),
    load<PkiInfo>("/pki"),
  ])
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "medium",
  })
  const root = pki.authorities.find((a) => a.id === "root")

  return (
    <>
      <PageHeader
        icon={ShieldCheckIcon}
        title={t("pki.title")}
        description={t("pki.hint")}
      >
        {pki.configured && pki.authorities.length === 0 && (
          <ActionForm action={setupPki} submit={t("pki.setup")} />
        )}
      </PageHeader>
      {!pki.configured && (
        <p className="text-sm text-muted-foreground">
          {t("pki.notConfigured")}
        </p>
      )}
      {pki.authorities.length > 0 && (
        <DataTable
          columns={["CA", "Subject", t("certs.expires"), "", ""]}
          empty="–"
          rows={pki.authorities.map((a) => [
            <code key="i">{a.id}</code>,
            <span key="s" className="text-xs">
              {a.subject}
            </span>,
            date.format(new Date(a.not_after)),
            <Badge key="k" variant={a.key_online ? "secondary" : "outline"}>
              {a.key_online ? t("pki.keyOnline") : t("pki.keyOffline")}
            </Badge>,
            a.offline_crl_next_update
              ? `${t("pki.crlUntil")} ${date.format(new Date(a.offline_crl_next_update))}`
              : "",
          ])}
        />
      )}
      {root && root.key_online && (
        <ActionForm
          action={takeRootOffline}
          submit={t("pki.offline")}
          className="grid max-w-2xl gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-medium">{t("pki.offlineTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("pki.offlineHint")}
            </p>
          </div>
          <TextField
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
            label={t("pki.password")}
          />
          <TextField
            name="password_repeat"
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
            label={t("pki.passwordRepeat")}
          />
          <CheckboxField
            name="confirm"
            label={t("pki.offlineConfirm")}
            required
          />
        </ActionForm>
      )}
      {root && !root.key_online && (
        <ActionForm
          action={bringRootOnline}
          submit={t("pki.online")}
          className="grid max-w-2xl gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-medium">{t("pki.onlineTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("pki.onlineHint")}
            </p>
          </div>
          <TextField
            id="root-file"
            name="file"
            type="file"
            accept=".p12,.pfx,application/x-pkcs12"
            required
            label={t("pki.file")}
          />
          <TextField
            name="password"
            type="password"
            autoComplete="current-password"
            required
            label={t("pki.password")}
          />
        </ActionForm>
      )}
    </>
  )
}
