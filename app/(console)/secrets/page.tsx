import { KeyRoundIcon, LockKeyholeIcon } from "lucide-react"
import type { Metadata } from "next"

import { NewButton } from "@/components/page/new-button"
import { TextAreaField } from "@/components/page/fields"
import { ListToolbar } from "@/components/page/list-toolbar"
import { NameCell } from "@/components/page/name-cell"
import { PageHeader } from "@/components/page/page-header"
import { Pager } from "@/components/page/pager"
import { ResourceList } from "@/components/page/resource-list"
import { RowActions } from "@/components/page/row-actions"
import { StatusBadge } from "@/components/page/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { load } from "@/lib/control"
import type { Translate } from "@/lib/i18n"
import { getLocale, getT } from "@/lib/i18n/server"
import { listUrl, newestFirst, oneOf } from "@/lib/list"
import { paginate } from "@/lib/paging"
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
  searchParams: Promise<{
    q?: string
    page?: string
    sort?: string
    status?: string
  }>
}) {
  await requirePlatformAdmin()
  const [t, locale, query, secrets] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const { q } = query
  const sort = oneOf(["newest", "updated"] as const, query.sort)
  const status = oneOf(["stored", "empty"] as const, query.status)
  const state = { q, sort, status }
  const url = listUrl(state)
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const list = paginate(
    secrets
      .filter((s) => matches(q, s.name, s.description))
      .filter((s) => !status || s.has_value === (status === "stored"))
      .sort((a, b) =>
        sort === "newest"
          ? newestFirst(a.created_at, b.created_at)
          : sort === "updated"
            ? newestFirst(a.updated_at, b.updated_at)
            : a.name.localeCompare(b.name)
      ),
    query.page
  )
  const newSecret = (
    <NewButton href="/secrets/new">{t("secrets.create")}</NewButton>
  )

  return (
    <>
      <PageHeader title={t("secrets.title")} description={t("secrets.hint")}>
        {newSecret}
      </PageHeader>
      <Alert>
        <LockKeyholeIcon />
        <AlertDescription>{t("secrets.valueHint")}</AlertDescription>
      </Alert>
      <ResourceList
        id="platform-secrets"
        toolbar={
          <ListToolbar
            state={state}
            filters={[
              {
                param: "status",
                options: [
                  { value: "stored", label: t("secrets.stored") },
                  { value: "empty", label: t("secrets.noValue") },
                ],
              },
            ]}
            sorts={[
              { label: t("common.name") },
              { value: "newest", label: t("filter.newest") },
              { value: "updated", label: t("filter.updated") },
            ]}
          />
        }
        filtered={!!q || !!status}
        columns={[
          {
            id: "name",
            header: t("secrets.name"),
            sortHref: url({ sort: undefined }),
            sorted: !sort ? "asc" : undefined,
          },
          { id: "description", header: t("secrets.description") },
          { id: "status", header: t("common.status") },
          {
            id: "created",
            header: t("common.created"),
            sortHref: url({ sort: "newest" }),
            sorted: sort === "newest" ? "desc" : undefined,
          },
          {
            id: "updated",
            header: t("secrets.updated"),
            sortHref: url({ sort: "updated" }),
            sorted: sort === "updated" ? "desc" : undefined,
          },
          { id: "actions", header: "", align: "right", className: "w-0" },
        ]}
        footer={<Pager page={list.page} total={list.total} params={state} />}
        rows={list.rows.map((secret) => ({
          id: secret.id,
          cells: {
            name: <NameCell icon={KeyRoundIcon}>{secret.name}</NameCell>,
            created: date.format(new Date(secret.created_at)),
            description: (
              <span className="text-muted-foreground">
                {secret.description || "–"}
              </span>
            ),
            updated: date.format(new Date(secret.updated_at)),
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
        empty={t("secrets.empty")}
        emptyIcon={KeyRoundIcon}
        emptyAction={newSecret}
      />
    </>
  )
}
