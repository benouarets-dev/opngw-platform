import { KeyRoundIcon, LockKeyholeIcon } from "lucide-react"
import type { Metadata } from "next"

import { NewButton } from "@/components/page/new-button"
import { SearchField } from "@/components/page/data-table"
import { TextAreaField } from "@/components/page/fields"
import { PageHeader } from "@/components/page/page-header"
import { PagedTable } from "@/components/page/paged-table"
import { RowActions } from "@/components/page/row-actions"
import { StatusBadge } from "@/components/page/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { load } from "@/lib/control"
import type { Translate } from "@/lib/i18n"
import { getLocale, getT } from "@/lib/i18n/server"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"

import { deleteSecret, replaceSecret } from "./actions"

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
  searchParams: Promise<{ q?: string; page?: string; sort?: string }>
}) {
  await requirePlatformAdmin()
  const [t, locale, { q, page, sort }, secrets] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const shown = secrets.filter((s) => matches(q, s.name, s.description))

  return (
    <>
      <PageHeader title={t("secrets.title")} description={t("secrets.hint")}>
        <NewButton href="/secrets/new">{t("secrets.create")}</NewButton>
      </PageHeader>
      <Alert>
        <LockKeyholeIcon />
        <AlertDescription>{t("secrets.valueHint")}</AlertDescription>
      </Alert>
      <PagedTable
        id="platform-secrets"
        page={page}
        params={{ q }}
        sort={{ value: sort }}
        toolbar={
          secrets.length > 0 && (
            <SearchField
              placeholder={t("search.table")}
              value={q}
              keep={{ sort }}
            />
          )
        }
        columns={[
          { id: "name", header: t("secrets.name"), sortable: true },
          { id: "description", header: t("secrets.description") },
          { id: "updated", header: t("secrets.updated"), sortable: true },
          { id: "status", header: t("nodes.status") },
          { id: "actions", header: "", align: "right", className: "w-12" },
        ]}
        rows={shown.map((secret) => ({
          id: secret.id,
          sortValues: { name: secret.name, updated: secret.updated_at },
          cells: {
            name: (
              <span className="font-mono text-xs font-medium">
                {secret.name}
              </span>
            ),
            description: (
              <span className="text-muted-foreground">
                {secret.description || "–"}
              </span>
            ),
            updated: dateTime.format(new Date(secret.updated_at)),
            status: secret.has_value ? (
              <StatusBadge tone="success">{t("secrets.stored")}</StatusBadge>
            ) : (
              <StatusBadge tone="neutral">{t("secrets.noValue")}</StatusBadge>
            ),
            actions: (
              <RowActions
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
              />
            ),
          },
        }))}
        empty={q ? t("search.noResults") : t("secrets.empty")}
        emptyIcon={KeyRoundIcon}
      />
    </>
  )
}
