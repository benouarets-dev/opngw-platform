import { KeyRoundIcon, ServerIcon } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { CopyButton } from "@/components/page/copy-button"
import { DataTable, SearchField } from "@/components/page/data-table"
import { LinkTabs } from "@/components/page/link-tabs"
import { NewButton } from "@/components/page/new-button"
import { PageHeader } from "@/components/page/page-header"
import { Pager } from "@/components/page/pager"
import { RowActions } from "@/components/page/row-actions"
import { StatCards } from "@/components/page/stat-cards"
import { StatusBadge } from "@/components/page/status-badge"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { load } from "@/lib/control"
import type { Translate } from "@/lib/i18n"
import { getLocale, getT } from "@/lib/i18n/server"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"
import type { Node, SetupKey } from "@/lib/types"

import { approveNode, removeNode, revokeSetupKey, rotateNode } from "./actions"
import { ROLES } from "./roles"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("nodes.title") }
}

/** A node's state: approval, rotation, report and whether it runs the newest configuration. */
function nodeStatus(node: Node, version: number, t: Translate) {
  if (!node.approved)
    return <StatusBadge tone="warning">{t("nodes.pending")}</StatusBadge>
  if (node.rotate_requested)
    return (
      <StatusBadge tone="info" pulse>
        {t("nodes.rotating")}
      </StatusBadge>
    )
  if (node.report_ok === false)
    return (
      <span title={node.report_error ?? undefined}>
        <StatusBadge tone="danger">{t("nodes.rejected")}</StatusBadge>
      </span>
    )
  if ((node.reported_version ?? 0) >= version && version > 0)
    return <StatusBadge tone="success">{t("nodes.inSync")}</StatusBadge>
  return <StatusBadge tone="neutral">{t("nodes.behind")}</StatusBadge>
}

/** Nodes of the installation with their setup keys (tabs `?tab=nodes|setup-keys`). */
export default async function NodesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string; page?: string }>
}) {
  const query = await searchParams
  // The PKI was a tab of this page.
  if (query.tab === "pki") redirect("/pki")
  await requirePlatformAdmin()
  const tab = query.tab === "setup-keys" ? "setup-keys" : "nodes"
  const [t, locale, nodes, sync, keys] = await Promise.all([
    getT(),
    getLocale(),
    load<Node[]>("/nodes"),
    load<{ signing_key: string; version: number }>("/sync"),
    load<SetupKey[]>("/setup-keys"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "medium",
  })

  return (
    <>
      <PageHeader title={t("nodes.title")} description={t("nodes.pageHint")}>
        {tab === "nodes" ? (
          <NewButton href="/nodes/new">{t("nodes.new")}</NewButton>
        ) : (
          <NewButton href="/nodes/setup-keys/new">
            {t("setupKeys.new")}
          </NewButton>
        )}
      </PageHeader>
      <LinkTabs
        value={tab}
        tabs={[
          {
            value: "nodes",
            label: t("nodes.tabNodes"),
            href: "/nodes?tab=nodes",
          },
          {
            value: "setup-keys",
            label: t("nodes.tabSetupKeys"),
            href: "/nodes?tab=setup-keys",
          },
        ]}
      />
      {tab === "nodes" ? (
        <NodesTab
          t={t}
          nodes={nodes}
          sync={sync}
          q={query.q}
          page={query.page}
          format={(d) => dateTime.format(new Date(d))}
        />
      ) : (
        <DataTable
          columns={[
            t("common.name"),
            t("common.role"),
            t("nodes.region"),
            t("setupKeys.used"),
            t("setupKeys.expires"),
            t("setupKeys.state"),
            { label: "", align: "right", className: "w-12" },
          ]}
          rows={keys.map((key) => ({
            key: key.id,
            cells: [
              <span key="n" className="font-medium">
                {key.name}
              </span>,
              t(ROLES[key.role]),
              key.region ?? "–",
              <span key="u" className="tabular-nums">
                {key.uses} / {key.max_uses}
              </span>,
              dateTime.format(new Date(key.expires_at)),
              <span key="s" className="flex flex-wrap gap-1">
                <StatusBadge
                  tone={
                    key.state === "active"
                      ? "success"
                      : key.state === "revoked"
                        ? "danger"
                        : "neutral"
                  }
                >
                  {t(
                    key.state === "used_up"
                      ? "setupKeys.usedUp"
                      : `setupKeys.${key.state}`
                  )}
                </StatusBadge>
                {key.requires_approval && (
                  <Badge variant="outline">{t("setupKeys.withApproval")}</Badge>
                )}
              </span>,
              key.state === "active" ? (
                <RowActions
                  key="a"
                  label={key.name}
                  actions={[
                    {
                      label: t("setupKeys.revoke"),
                      action: revokeSetupKey.bind(null, key.id),
                      confirm: t("setupKeys.revokeConfirm"),
                      destructive: true,
                    },
                  ]}
                />
              ) : null,
            ],
          }))}
          empty={t("setupKeys.empty")}
          emptyIcon={KeyRoundIcon}
          toolbar={
            <p className="text-sm text-muted-foreground">
              {t("setupKeys.hint")}
            </p>
          }
        />
      )}
    </>
  )
}

function NodesTab({
  t,
  nodes,
  sync,
  q,
  page,
  format,
}: {
  t: Translate
  nodes: Node[]
  sync: { signing_key: string; version: number }
  q?: string
  page?: string
  format: (date: string) => string
}) {
  const shown = nodes.filter((n) => matches(q, n.name, n.role, n.region))
  const paged = paginate(shown, page)
  const approved = nodes.filter((n) => n.approved)
  const inSync = approved.filter(
    (n) => (n.reported_version ?? 0) >= sync.version && sync.version > 0
  )
  return (
    <>
      <StatCards
        items={[
          { label: t("nodes.title"), value: nodes.length },
          {
            label: t("nodes.inSyncCount"),
            value: `${inSync.length} / ${approved.length}`,
            tone:
              approved.length > 0 && inSync.length === approved.length
                ? "success"
                : "default",
          },
          {
            label: t("nodes.pendingCount"),
            value: nodes.length - approved.length,
            tone: nodes.length > approved.length ? "warning" : "default",
          },
          { label: t("nodes.configVersion"), value: sync.version },
        ]}
      />
      <DataTable
        toolbar={
          <>
            <SearchField
              placeholder={t("search.table")}
              value={q}
              keep={{ tab: "nodes" }}
            />
            <p className="text-sm text-muted-foreground">{t("nodes.hint")}</p>
          </>
        }
        columns={[
          t("common.name"),
          t("common.role"),
          t("nodes.region"),
          t("nodes.version"),
          t("nodes.status"),
          t("nodes.lastSeen"),
          { label: "", align: "right", className: "w-12" },
        ]}
        rows={paged.rows.map((node) => ({
          key: node.id,
          cells: [
            <span key="n" className="font-medium">
              {node.name}
            </span>,
            t(ROLES[node.role]),
            node.region ?? "–",
            <span key="v" className="tabular-nums">
              {node.reported_version ?? "–"}
            </span>,
            nodeStatus(node, sync.version, t),
            node.last_seen_at ? format(node.last_seen_at) : t("nodes.never"),
            <RowActions
              key="a"
              label={node.name}
              actions={[
                node.approved
                  ? {
                      label: t("nodes.rotate"),
                      action: rotateNode.bind(null, node.id),
                      confirm: t("nodes.rotateConfirm"),
                      success: t("nodes.rotateRequested"),
                    }
                  : {
                      label: t("nodes.approve"),
                      action: approveNode.bind(null, node.id),
                      success: t("nodes.approved"),
                    },
                {
                  label: t("common.delete"),
                  action: removeNode.bind(null, node.id),
                  confirm: t("nodes.deleteConfirm", { name: node.name }),
                  destructive: true,
                },
              ]}
            />,
          ],
        }))}
        empty={q ? t("search.noResults") : t("nodes.empty")}
        emptyIcon={ServerIcon}
        footer={
          <Pager
            page={paged.page}
            total={paged.total}
            params={{ q, tab: "nodes" }}
          />
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>{t("nodes.signingKey")}</CardTitle>
          <CardDescription>{t("nodes.signingKeyHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2">
            <code className="flex-1 font-mono text-xs break-all">
              {sync.signing_key}
            </code>
            <CopyButton value={sync.signing_key} />
          </div>
        </CardContent>
      </Card>
    </>
  )
}
