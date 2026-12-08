import {
  BanIcon,
  KeyRoundIcon,
  ServerIcon,
  TriangleAlertIcon,
} from "lucide-react"
import Link from "next/link"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { MetricCell } from "@/components/opngw/metric-cell"
import { MetricStrip } from "@/components/opngw/metric-strip"
import { ActionForm } from "@/components/app/action-form"
import { Code } from "@/components/app/code"
import { LinkTabs } from "@/components/app/link-tabs"
import { type ListFilter, ListToolbar } from "@/components/app/list-toolbar"
import { NameCell } from "@/components/app/name-cell"
import { NewButton } from "@/components/app/new-button"
import { PageHeader } from "@/components/opngw/page-header"
import { Pager } from "@/components/app/pager"
import { ResourceCard } from "@/components/app/resource-grid"
import { ResourceList } from "@/components/app/resource-list"
import { RowActions } from "@/components/app/row-actions"
import { SectionCard } from "@/components/app/section-card"
import { StatusBadge } from "@/components/opngw/status-badge"
import type { View } from "@/components/opngw/view-toggle"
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
import { listUrl, newestFirst, oneOf } from "@/lib/list"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"
import { restartCount, runnerRestarts } from "@/lib/isolate-restarts"
import { capacityBadges, runnerCapacities } from "@/lib/runner-capacity"
import type {
  Node,
  NodeSyncStatus,
  Organization,
  SetupKey,
  Tenant,
} from "@/lib/types"

import { approveNode, removeNode, revokeSetupKey, rotateNode } from "./actions"
import { ROLES } from "./roles"
import { RunnerCapacityCard } from "./runner-capacity"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("nodes.title") }
}

/** Whether a node runs what it should: the API's status by role (gateways the configuration
 * snapshot, runners their assignment, database and storage nodes their state, liveness for all);
 * control planes without it fall back to the snapshot version. */
function syncStatus(node: Node, version: number): NodeSyncStatus {
  if (node.status) return node.status
  if (!node.approved) return "pending"
  if (node.report_ok === false) return "rejected"
  return (node.reported_version ?? 0) >= version && version > 0
    ? "in_sync"
    : "behind"
}

/** A node's state: approval, rotation, report and whether it runs what it should. */
function nodeStatus(node: Node, version: number, t: Translate) {
  const status = syncStatus(node, version)
  const reason = node.status_reason ?? node.report_error ?? undefined
  if (!node.approved)
    return <StatusBadge tone="warning">{t("nodes.pending")}</StatusBadge>
  if (node.rotate_requested)
    return (
      <StatusBadge tone="info" pulse>
        {t("nodes.rotating")}
      </StatusBadge>
    )
  const badge =
    status === "in_sync" ? (
      <StatusBadge tone="success">{t("nodes.inSync")}</StatusBadge>
    ) : status === "rejected" ? (
      <StatusBadge tone="danger">{t("nodes.rejected")}</StatusBadge>
    ) : status === "offline" ? (
      <StatusBadge tone="danger">{t("nodes.offline")}</StatusBadge>
    ) : status === "pending" ? (
      <StatusBadge tone="warning">{t("nodes.pending")}</StatusBadge>
    ) : (
      <StatusBadge tone="neutral">{t("nodes.behind")}</StatusBadge>
    )
  return reason ? <span title={reason}>{badge}</span> : badge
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
    view?: string
    role?: string
    status?: string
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
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  // Tenant names only when a runner reports a restart: the view names the tenant's id.
  const restarts = tab === "nodes" ? runnerRestarts(nodes) : []
  const tenants = restarts.length > 0 ? await tenantsById() : new Map()
  const roles = Object.keys(ROLES) as Node["role"][]
  const view: View = tab === "nodes" && query.view === "grid" ? "grid" : "list"
  const sort =
    tab === "nodes"
      ? oneOf(["newest", "lastSeen"] as const, query.sort)
      : oneOf(["newest", "expires"] as const, query.sort)
  const status =
    tab === "nodes"
      ? oneOf(["approved", "pending"] as const, query.status)
      : oneOf(
          ["active", "expired", "used_up", "revoked"] as const,
          query.status
        )
  const state = {
    tab,
    q: query.q,
    sort,
    role: oneOf(roles, query.role),
    status,
    view: view === "grid" ? view : undefined,
  }
  const newNode = <NewButton href="/nodes/new">{t("nodes.new")}</NewButton>
  const newKey = (
    <NewButton href="/nodes/setup-keys/new">{t("setupKeys.new")}</NewButton>
  )

  return (
    <>
      <PageHeader title={t("nodes.title")} description={t("nodes.pageHint")}>
        {tab === "nodes" ? newNode : newKey}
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
          state={state}
          view={view}
          page={query.page}
          newNode={newNode}
          format={(d) => date.format(new Date(d))}
          restarts={
            <IsolateRestarts
              t={t}
              restarts={restarts}
              tenants={tenants}
              format={(d) => dateTime.format(new Date(d))}
            />
          }
          capacity={
            <RunnerCapacityCard t={t} capacities={runnerCapacities(nodes)} />
          }
        />
      ) : (
        <SetupKeysTab
          t={t}
          keys={keys}
          state={state}
          page={query.page}
          newKey={newKey}
          format={(d) => date.format(new Date(d))}
        />
      )}
    </>
  )
}

type State = Record<string, string | undefined>

/** Every tenant of the installation with its organization, by tenant id. */
async function tenantsById(): Promise<Map<string, Tenant>> {
  const organizations = await load<Organization[]>("/organizations")
  const lists = await Promise.all(
    organizations.map((o) => load<Tenant[]>(`/organizations/${o.id}/tenants`))
  )
  return new Map(lists.flat().map((tenant) => [tenant.id, tenant]))
}

/**
 * Runners that restarted a tenant's isolate host in the last 24 hours (opngw node view
 * `isolate_restarts`): runner, tenant (linking to its organization), reason, time, count.
 */
function IsolateRestarts({
  t,
  restarts,
  tenants,
  format,
}: {
  t: Translate
  restarts: ReturnType<typeof runnerRestarts>
  tenants: Map<string, Tenant>
  format: (date: string) => string
}) {
  if (restarts.length === 0) return null
  return (
    <SectionCard
      title={
        <span className="flex items-center gap-2">
          <TriangleAlertIcon className="size-4 shrink-0 text-warning" />
          {t("nodes.isolateRestartsTitle")}
        </span>
      }
      description={t("nodes.isolateRestartsHint")}
      flush
    >
      <ul className="divide-y border-t text-sm">
        {restarts.map(({ node, restart }) => {
          const tenant = tenants.get(restart.tenant)
          return (
            <li
              key={`${node.id}/${restart.tenant}`}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5"
            >
              <span className="font-medium">
                {t(`nodes.isolateRestart.${restart.reason}`)}
              </span>
              <span className="text-muted-foreground">{node.name}</span>
              {tenant ? (
                <Link
                  href={`/organizations/${tenant.organization_id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {tenant.name}
                </Link>
              ) : (
                <span className="font-mono text-xs text-muted-foreground">
                  {t("nodes.isolateRestartUnknownTenant", {
                    id: restart.tenant,
                  })}
                </span>
              )}
              <time
                dateTime={restart.at}
                className="text-muted-foreground tabular-nums"
              >
                {t("nodes.isolateRestartAt", { time: format(restart.at) })}
              </time>
              {restart.count > 1 && (
                <span className="text-muted-foreground">
                  {t("nodes.isolateRestartCount", { count: restart.count })}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </SectionCard>
  )
}

/** The role filter of both tabs. */
function roleFilter(t: Translate): ListFilter {
  return {
    param: "role",
    label: t("common.role"),
    options: Object.entries(ROLES).map(([value, label]) => ({
      value,
      label: t(label),
    })),
  }
}

function SetupKeysTab({
  t,
  keys,
  state,
  page,
  newKey,
  format,
}: {
  t: Translate
  keys: SetupKey[]
  state: State
  page?: string
  newKey: React.ReactNode
  format: (date: string) => string
}) {
  const url = listUrl(state)
  const { sort } = state
  const list = paginate(
    keys
      .filter((k) => matches(state.q, k.name, k.region))
      .filter((k) => !state.role || k.role === state.role)
      .filter((k) => !state.status || k.state === state.status)
      .sort((a, b) =>
        sort === "newest"
          ? newestFirst(a.created_at, b.created_at)
          : sort === "expires"
            ? a.expires_at.localeCompare(b.expires_at)
            : a.name.localeCompare(b.name)
      ),
    page
  )
  const label = (key: SetupKey["state"]) =>
    t(key === "used_up" ? "setupKeys.usedUp" : `setupKeys.${key}`)
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("setupKeys.hint")}</p>
      <ResourceList
        id="setup-keys"
        toolbar={
          <ListToolbar
            state={state}
            filters={[
              {
                param: "status",
                label: t("setupKeys.state"),
                options: (
                  ["active", "expired", "used_up", "revoked"] as const
                ).map((s) => ({ value: s, label: label(s) })),
              },
              roleFilter(t),
            ]}
            sorts={[
              { label: t("common.name") },
              { value: "newest", label: t("filter.newest") },
              { value: "expires", label: t("setupKeys.expires") },
            ]}
          />
        }
        filtered={!!state.q || !!state.role || !!state.status}
        columns={[
          {
            id: "name",
            header: t("common.name"),
            sortHref: url({ sort: undefined }),
            sorted: !sort ? "asc" : undefined,
          },
          { id: "role", header: t("common.role") },
          { id: "region", header: t("nodes.region") },
          { id: "used", header: t("setupKeys.used"), align: "right" },
          { id: "state", header: t("setupKeys.state") },
          {
            id: "created",
            header: t("common.created"),
            sortHref: url({ sort: "newest" }),
            sorted: sort === "newest" ? "desc" : undefined,
          },
          {
            id: "expires",
            header: t("setupKeys.expires"),
            sortHref: url({ sort: "expires" }),
            sorted: sort === "expires" ? "asc" : undefined,
          },
          { id: "actions", header: "", align: "right", className: "w-0" },
        ]}
        rows={list.rows.map((key) => ({
          id: key.id,
          cells: {
            name: <NameCell icon={KeyRoundIcon}>{key.name}</NameCell>,
            role: t(ROLES[key.role]),
            region: key.region ?? "–",
            used: `${key.uses} / ${key.max_uses}`,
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
                  {label(key.state)}
                </StatusBadge>
                {key.requires_approval && (
                  <Badge variant="outline">{t("setupKeys.withApproval")}</Badge>
                )}
              </span>
            ),
            created: format(key.created_at),
            expires: format(key.expires_at),
            actions:
              key.state === "active" ? (
                <ActionForm
                  action={revokeSetupKey.bind(null, key.id)}
                  submit={t("setupKeys.revoke")}
                  confirm={t("setupKeys.revokeConfirm")}
                  icon={<BanIcon />}
                  variant="destructive"
                />
              ) : null,
          },
        }))}
        empty={t("setupKeys.empty")}
        emptyIcon={KeyRoundIcon}
        emptyAction={newKey}
        footer={<Pager page={list.page} total={list.total} params={state} />}
      />
    </>
  )
}

function NodesTab({
  t,
  nodes,
  sync,
  state,
  view,
  page,
  newNode,
  format,
  restarts,
  capacity,
}: {
  t: Translate
  nodes: Node[]
  sync: { signing_key: string; version: number }
  state: State
  view: View
  page?: string
  newNode: React.ReactNode
  format: (date: string) => string
  /** The isolate host restarts card, if any. */
  restarts: React.ReactNode
  /** The runners' memory and disk card, if any runner reports them. */
  capacity: React.ReactNode
}) {
  const url = listUrl(state)
  const { sort } = state
  const approved = nodes.filter((n) => n.approved)
  const inSync = approved.filter(
    (n) => syncStatus(n, sync.version) === "in_sync"
  )
  const list = paginate(
    nodes
      .filter((n) => matches(state.q, n.name, n.role, n.region))
      .filter((n) => !state.role || n.role === state.role)
      .filter(
        (n) => !state.status || n.approved === (state.status === "approved")
      )
      .sort((a, b) =>
        sort === "newest"
          ? newestFirst(a.created_at, b.created_at)
          : sort === "lastSeen"
            ? newestFirst(a.last_seen_at ?? "", b.last_seen_at ?? "")
            : a.name.localeCompare(b.name)
      ),
    page
  )
  const lastSeen = (node: Node) =>
    node.last_seen_at ? format(node.last_seen_at) : t("nodes.never")
  return (
    <>
      <MetricStrip title={t("common.atAGlance")}>
        <MetricCell label={t("nodes.title")} value={nodes.length} />
        <MetricCell
          label={t("nodes.inSyncCount")}
          value={`${inSync.length} / ${approved.length}`}
          tone={
            approved.length > 0 && inSync.length === approved.length
              ? "success"
              : "default"
          }
        />
        <MetricCell
          label={t("nodes.pendingCount")}
          value={nodes.length - approved.length}
          tone={nodes.length > approved.length ? "warning" : "default"}
        />
        <MetricCell label={t("nodes.configVersion")} value={sync.version} />
      </MetricStrip>
      <p className="text-sm text-muted-foreground">{t("nodes.hint")}</p>
      {restarts}
      {capacity}
      <ResourceList
        view={view}
        id="nodes"
        toolbar={
          <ListToolbar
            state={state}
            view={view}
            filters={[
              {
                param: "status",
                options: [
                  { value: "approved", label: t("nodes.filterApproved") },
                  { value: "pending", label: t("nodes.pending") },
                ],
              },
              roleFilter(t),
            ]}
            sorts={[
              { label: t("common.name") },
              { value: "newest", label: t("filter.newest") },
              { value: "lastSeen", label: t("nodes.lastSeen") },
            ]}
          />
        }
        filtered={!!state.q || !!state.role || !!state.status}
        columns={[
          {
            id: "name",
            header: t("common.name"),
            sortHref: url({ sort: undefined }),
            sorted: !sort ? "asc" : undefined,
          },
          { id: "role", header: t("common.role") },
          { id: "region", header: t("nodes.region") },
          { id: "version", header: t("nodes.version"), align: "right" },
          { id: "status", header: t("nodes.status") },
          {
            id: "created",
            header: t("common.created"),
            sortHref: url({ sort: "newest" }),
            sorted: sort === "newest" ? "desc" : undefined,
          },
          {
            id: "lastSeen",
            header: t("nodes.lastSeen"),
            sortHref: url({ sort: "lastSeen" }),
            sorted: sort === "lastSeen" ? "desc" : undefined,
          },
          { id: "actions", header: "", align: "right", className: "w-0" },
        ]}
        rows={list.rows.map((node) => ({
          id: node.id,
          cells: {
            name: <NameCell icon={ServerIcon}>{node.name}</NameCell>,
            role: t(ROLES[node.role]),
            region: node.region ?? "–",
            version: node.reported_version ?? "–",
            status: (
              <span className="flex flex-wrap items-center gap-1.5">
                {nodeStatus(node, sync.version, t)}
                {restartCount(node) > 0 && (
                  <StatusBadge tone="warning">
                    {t("nodes.isolateRestartBadge", {
                      count: restartCount(node),
                    })}
                  </StatusBadge>
                )}
                {capacityBadges(node).map((badge) => (
                  <StatusBadge key={badge} tone="danger">
                    {t(`nodes.capacity.badge.${badge}`)}
                  </StatusBadge>
                ))}
              </span>
            ),
            created: format(node.created_at),
            lastSeen: lastSeen(node),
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
        cards={list.rows.map((node) => (
          <ResourceCard
            key={node.id}
            icon={ServerIcon}
            title={node.name}
            status={nodeStatus(node, sync.version, t)}
            meta={[t(ROLES[node.role]), node.region]
              .filter(Boolean)
              .join(" · ")}
            footer={lastSeen(node)}
          />
        ))}
        empty={t("nodes.empty")}
        emptyIcon={ServerIcon}
        emptyAction={newNode}
        footer={<Pager page={list.page} total={list.total} params={state} />}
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
