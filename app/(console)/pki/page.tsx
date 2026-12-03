import { FileLockIcon } from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/page/action-form"
import { DataTable } from "@/components/page/data-table"
import { NameCell } from "@/components/page/name-cell"
import { EmptyState } from "@/components/page/empty-state"
import { CheckboxField, TextField } from "@/components/page/fields"
import { PageHeader } from "@/components/page/page-header"
import { StatusBadge } from "@/components/page/status-badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { PkiInfo } from "@/lib/types"

import { bringRootOnline, setupPki, takeRootOffline } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("pki.title") }
}

/** The certificate authorities behind node and tenant certificates; the root key can go offline. */
export default async function PkiPage() {
  await requirePlatformAdmin()
  const [t, locale, pki] = await Promise.all([
    getT(),
    getLocale(),
    load<PkiInfo>("/pki"),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const root = pki.authorities.find((a) => a.id === "root")

  return (
    <>
      <PageHeader title={t("pki.title")} description={t("pki.hint")}>
        {pki.configured && pki.authorities.length === 0 && (
          <ActionForm action={setupPki} submit={t("pki.setup")} />
        )}
      </PageHeader>
      {!pki.configured ? (
        <EmptyState
          icon={FileLockIcon}
          title={t("pki.disabled")}
          description={t("pki.notConfigured")}
        />
      ) : (
        <DataTable
          id="pki"
          columns={[
            { id: "ca", header: t("pki.ca") },
            { id: "subject", header: t("pki.subject") },
            { id: "expires", header: t("certs.expires"), sortable: true },
            { id: "key", header: t("pki.key") },
            { id: "crl", header: t("pki.crl") },
          ]}
          rows={pki.authorities.map((ca) => ({
            id: ca.id,
            sortValues: { expires: ca.not_after },
            cells: {
              ca: <NameCell icon={FileLockIcon}>{ca.id}</NameCell>,
              subject: (
                <code className="font-mono text-xs text-muted-foreground">
                  {ca.subject}
                </code>
              ),
              expires: date.format(new Date(ca.not_after)),
              key: ca.key_online ? (
                <StatusBadge tone="success">{t("pki.keyOnline")}</StatusBadge>
              ) : (
                <StatusBadge tone="neutral">{t("pki.keyOffline")}</StatusBadge>
              ),
              crl: ca.offline_crl_next_update
                ? `${t("pki.crlUntil")} ${date.format(new Date(ca.offline_crl_next_update))}`
                : "–",
            },
          }))}
          empty={t("pki.empty")}
          emptyIcon={FileLockIcon}
        />
      )}
      {root?.key_online && (
        <ActionForm
          action={takeRootOffline}
          title={t("pki.offlineTitle")}
          description={t("pki.offlineHint")}
          submit={t("pki.offline")}
          confirm={t("pki.offlineConfirmDialog")}
          variant="destructive"
          success={false}
          danger
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="password"
              type="password"
              label={t("pki.password")}
              autoComplete="new-password"
              minLength={12}
              required
            />
            <TextField
              name="password_repeat"
              type="password"
              label={t("pki.passwordRepeat")}
              autoComplete="new-password"
              minLength={12}
              required
            />
          </div>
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
          title={t("pki.onlineTitle")}
          description={t("pki.onlineHint")}
          submit={t("pki.online")}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="root-file"
              name="file"
              type="file"
              label={t("pki.file")}
              accept=".p12,.pfx,application/x-pkcs12"
              required
            />
            <TextField
              id="root-password"
              name="password"
              type="password"
              label={t("pki.passwordPlain")}
              autoComplete="current-password"
              required
            />
          </div>
        </ActionForm>
      )}
    </>
  )
}
