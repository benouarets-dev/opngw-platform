import { KeyRoundIcon, LockKeyholeIcon } from "lucide-react"
import type { Metadata } from "next"

import { CreateDialog } from "@/components/page/create-dialog"
import { DataTable, SearchField } from "@/components/page/data-table"
import { TextAreaField, TextField } from "@/components/page/fields"
import { PageHeader } from "@/components/page/page-header"
import { Pager } from "@/components/page/pager"
import { RowActions } from "@/components/page/row-actions"
import { StatusBadge } from "@/components/page/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { load } from "@/lib/control"
import type { Translate } from "@/lib/i18n"
import { getLocale, getT } from "@/lib/i18n/server"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"

import { createSecret, deleteSecret, replaceSecret } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("secrets.title") }
}

interface PlatformSecret {
  id: string
  name: string
  description: string
  has_value: boolean
  created_at: string
  updated_at: string
}

function ValueField({ t }: { t: Translate }) {
  return (
    <TextAreaField
      name="value"
      label={t("secrets.value")}
      description={t("secrets.valueHint")}
      required
      maxLength={65536}
      rows={5}
      autoComplete="new-password"
      spellCheck={false}
      className="font-mono text-xs"
    />
  )
}

/** Write-only credentials of platform services (providers, integrations). */
export default async function SecretsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  await requirePlatformAdmin()
  const [t, locale, { q, page }, secrets] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const paged = paginate(
    secrets.filter((s) => matches(q, s.name, s.description)),
    page
  )

  return (
    <>
      <PageHeader title={t("secrets.title")} description={t("secrets.hint")}>
        <CreateDialog
          trigger={t("secrets.create")}
          title={t("secrets.create")}
          description={t("secrets.createHint")}
          action={createSecret}
          submit={t("common.save")}
        >
          <TextField
            name="name"
            label={t("secrets.name")}
            required
            maxLength={100}
            autoComplete="off"
            placeholder="hetzner-cloud-api"
          />
          <TextAreaField
            name="description"
            label={t("secrets.description")}
            maxLength={500}
            rows={2}
          />
          <ValueField t={t} />
        </CreateDialog>
      </PageHeader>
      <Alert>
        <LockKeyholeIcon />
        <AlertDescription>{t("secrets.valueHint")}</AlertDescription>
      </Alert>
      <DataTable
        toolbar={
          secrets.length > 0 && (
            <SearchField placeholder={t("search.table")} value={q} />
          )
        }
        columns={[
          t("secrets.name"),
          t("secrets.description"),
          t("secrets.updated"),
          t("nodes.status"),
          { label: "", align: "right", className: "w-12" },
        ]}
        rows={paged.rows.map((secret) => ({
          key: secret.id,
          cells: [
            <span key="n" className="font-mono text-xs font-medium">
              {secret.name}
            </span>,
            <span key="d" className="text-muted-foreground">
              {secret.description || "–"}
            </span>,
            dateTime.format(new Date(secret.updated_at)),
            secret.has_value ? (
              <StatusBadge key="s" tone="success">
                {t("secrets.stored")}
              </StatusBadge>
            ) : (
              <StatusBadge key="s" tone="neutral">
                {t("secrets.noValue")}
              </StatusBadge>
            ),
            <RowActions
              key="a"
              label={secret.name}
              actions={[
                {
                  kind: "form",
                  label: t("secrets.replace"),
                  title: t("secrets.replaceTitle", { name: secret.name }),
                  description: t("secrets.replaceHint"),
                  action: replaceSecret.bind(null, secret.id),
                  submit: t("common.save"),
                  fields: <ValueField t={t} />,
                },
                {
                  label: t("common.delete"),
                  action: deleteSecret.bind(null, secret.id),
                  confirm: t("secrets.deleteConfirm"),
                  destructive: true,
                },
              ]}
            />,
          ],
        }))}
        empty={q ? t("search.noResults") : t("secrets.empty")}
        emptyIcon={KeyRoundIcon}
        footer={<Pager page={paged.page} total={paged.total} params={{ q }} />}
      />
    </>
  )
}
