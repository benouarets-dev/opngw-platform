import { KeyRoundIcon, ServerIcon } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { Code } from "@/components/page/code"
import { DataTable, SearchField } from "@/components/page/data-table"
import { LinkTabs } from "@/components/page/link-tabs"
import { NewButton } from "@/components/page/new-button"
import { PageHeader } from "@/components/page/page-header"
import { PagedTable } from "@/components/page/paged-table"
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
  searchParams: Promise<{
    q?: string
    tab?: string
    page?: string
    sort?: string
  }>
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
          sort={query.sort}
          format={(d) => dateTime.format(new Date(d))}
        />
      ) : (
        <DataTable
          id="setup-keys"
          columns={[
            { id: "name", header: t("common.name"), sortable: true },
            { id: "role", header: t("common.role"), sortable: true },
            { id: "region", header: t("nodes.region"), sortable: true },
            { id: "used", header: t("setupKeys.used"), sortable: true },
            { id: "expires", header: t("setupKeys.expires"), sortable: true },
            { id: "state", header: t("setupKeys.state") },
            { id: "actions", header: "", align: "right", className: "w-12" },
          ]}
          rows={keys.map((key) => ({
            id: key.id,
            sortValues: {
              name: key.name,
              used: key.uses,
              expires: key.expires_at,
              region: key.region,
            },
            cells: {
              name: <span className="font-medium">{key.name}</span>,
              role: t(ROLES[key.role]),
              region: key.region ?? "–",
              used: (
                <span className="tabular-nums">
                  {key.uses} / {key.max_uses}
                </span>
              ),
              expires: dateTime.format(new Date(key.expires_at)),
              state: (
                <span className="flex flex-wrap gap-1">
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
                    <Badge variant="outline">
                      {t("setupKeys.withApproval")}
                    </Badge>
                  )}
                </span>
              ),
              actions:
                key.state === "active" ? (
                  <RowActions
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
            },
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
  sort,
  format,
}: {
  t: Translate
  nodes: Node[]
  sync: { signing_key: string; version: number }
  q?: string
  page?: string
  sort?: string
  format: (date: string) => string
}) {
  const shown = nodes.filter((n) => matches(q, n.name, n.role, n.region))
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
      <PagedTable
        id="nodes"
        page={page}
        params={{ q, tab: "nodes" }}
        sort={{ value: sort }}
        toolbar={
          <>
            <SearchField
              placeholder={t("search.table")}
              value={q}
              keep={{ tab: "nodes", sort }}
            />
            <p className="text-sm text-muted-foreground">{t("nodes.hint")}</p>
          </>
        }
        columns={[
          { id: "name", header: t("common.name"), sortable: true },
          { id: "role", header: t("common.role"), sortable: true },
          { id: "region", header: t("nodes.region"), sortable: true },
          { id: "version", header: t("nodes.version"), sortable: true },
          { id: "status", header: t("nodes.status") },
          { id: "lastSeen", header: t("nodes.lastSeen"), sortable: true },
          { id: "actions", header: "", align: "right", className: "w-12" },
        ]}
        rows={shown.map((node) => ({
          id: node.id,
          sortValues: {
            name: node.name,
            role: t(ROLES[node.role]),
            region: node.region,
            version: node.reported_version,
            lastSeen: node.last_seen_at,
          },
          cells: {
            name: <span className="font-medium">{node.name}</span>,
            role: t(ROLES[node.role]),
            region: node.region ?? "–",
            version: (
              <span className="tabular-nums">
                {node.reported_version ?? "–"}
              </span>
            ),
            status: nodeStatus(node, sync.version, t),
            lastSeen: node.last_seen_at
              ? format(node.last_seen_at)
              : t("nodes.never"),
            actions: (
              <RowActions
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
              />
            ),
          },
        }))}
        empty={q ? t("search.noResults") : t("nodes.empty")}
        emptyIcon={ServerIcon}
      />
      <Card>
        <CardHeader>
          <CardTitle>{t("nodes.signingKey")}</CardTitle>
          <CardDescription>{t("nodes.signingKeyHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Code value={sync.signing_key} size="sm" wrap />
        </CardContent>
      </Card>
    </>
  )
}
