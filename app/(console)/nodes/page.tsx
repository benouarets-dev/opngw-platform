import { ServerIcon } from "lucide-react"
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { ActionForm } from "@/components/action-form"
import { FormSlider } from "@/components/form-controls"
import { DataTable } from "@/components/data-table"
import { PagedTable } from "@/components/paged-table"
import { SearchBar } from "@/components/search-bar"
import { CheckboxField, SelectField, TextField } from "@/components/field"
import { CreateDialog } from "@/components/create-dialog"
import { PageHeader } from "@/components/page-header"
import { SettingsSection } from "@/components/settings-list"
import { SecretValue } from "@/components/secret-value"
import { Badge } from "@/components/ui/badge"
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UrlTabs } from "@/components/url-tabs"
import { load } from "@/lib/control"
import { matches } from "@/lib/search"
import { getLocale, getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"
import type { Node, SetupKey } from "@/lib/types"

import {
  approveNode,
  createSetupKey,
  registerNode,
  removeNode,
  revokeSetupKey,
  rotateNode,
} from "./actions"

const TABS = ["nodes", "setup-keys"] as const

const ROLE_LABEL = {
  gateway: "nodes.roleGateway",
  edge: "nodes.roleEdge",
  runner: "nodes.roleRunner",
  storage: "nodes.roleStorage",
  database: "nodes.roleDatabase",
} as const

export const metadata: Metadata = { title: "Nodes" }

export default async function NodesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string; page?: string }>
}) {
  const { q, tab: requested, page } = await searchParams
  if (requested === "pki") redirect("/pki")
  const tab = TABS.find((t) => t === requested) ?? "nodes"
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const [nodes, sync, setupKeys] = await Promise.all([
    load<Node[]>("/nodes"),
    load<{ signing_key: string; version: number }>("/sync"),
    load<SetupKey[]>("/setup-keys"),
  ])
  const keyState = (k: SetupKey) =>
    ({
      active: null,
      expired: t("setupKeys.expired"),
      used_up: t("setupKeys.usedUp"),
      revoked: t("setupKeys.revoked"),
    })[k.state]
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "short",
    timeStyle: "medium",
  })
  return (
    <>
      <PageHeader
        icon={ServerIcon}
        title={t("nodes.title")}
        description={t("nodes.pageHint")}
      >
        <CreateDialog
          trigger={t("nodes.new")}
          title={t("nodes.new")}
          description={t("nodes.newHint")}
          action={registerNode}
          submit={t("nodes.register")}
        >
          <TextField
            name="name"
            label={t("common.name")}
            required
            pattern="[a-z0-9-]{1,63}"
            placeholder="gw-eu-1"
          />
          <SelectField
            name="role"
            label={t("common.role")}
            defaultValue="gateway"
          >
            <option value="gateway">{t("nodes.roleGateway")}</option>
            <option value="edge">{t("nodes.roleEdge")}</option>
            <option value="runner">{t("nodes.roleRunner")}</option>
            <option value="storage">{t("nodes.roleStorage")}</option>
            <option value="database">{t("nodes.roleDatabase")}</option>
          </SelectField>
          <TextField
            name="region"
            label={t("nodes.region")}
            hint={t("nodes.regionHint")}
            pattern="[a-z0-9-]{1,63}"
            placeholder="eu-1"
          />
        </CreateDialog>
      </PageHeader>
      <UrlTabs key={tab} defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="nodes">{t("nodes.tabNodes")}</TabsTrigger>
          <TabsTrigger value="setup-keys">
            {t("nodes.tabSetupKeys")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="nodes" className="flex flex-col gap-6 pt-4">
          <SettingsSection
            title={t("nodes.tabNodes")}
            description={t("nodes.hint")}
          >
            <SearchBar
              placeholder={t("search.table")}
              value={q}
              reload={t("search.reload")}
            />
            <PagedTable
              paged={{ page, params: { q, tab } }}
              columns={[
                t("common.name"),
                t("common.role"),
                t("nodes.region"),
                t("nodes.version"),
                t("nodes.status"),
                t("nodes.lastSeen"),
                "",
              ]}
              empty={t("nodes.empty")}
              rows={nodes
                .filter((n) => matches(q, n.name, n.role, n.region ?? ""))
                .map((n) => [
                  <span key="n" className="font-medium">
                    {n.name}
                  </span>,
                  t(ROLE_LABEL[n.role]),
                  n.region ?? "–",
                  n.reported_version ?? "–",
                  !n.approved ? (
                    <Badge key="s" variant="outline">
                      {t("nodes.pending")}
                    </Badge>
                  ) : n.rotate_requested ? (
                    <Badge key="s" variant="secondary">
                      {t("nodes.rotating")}
                    </Badge>
                  ) : n.report_ok === false ? (
                    <Badge
                      key="s"
                      variant="destructive"
                      title={n.report_error ?? undefined}
                    >
                      {t("nodes.rejected")}
                    </Badge>
                  ) : (n.reported_version ?? 0) >= sync.version &&
                    sync.version > 0 ? (
                    <Badge key="s">{t("nodes.inSync")}</Badge>
                  ) : (
                    <Badge key="s" variant="secondary">
                      {t("nodes.behind")}
                    </Badge>
                  ),
                  n.last_seen_at
                    ? date.format(new Date(n.last_seen_at))
                    : t("nodes.never"),
                  <div key="d" className="flex justify-end gap-1">
                    {!n.approved && (
                      <ActionForm
                        action={approveNode.bind(null, n.id)}
                        submit={t("nodes.approve")}
                        success={t("nodes.approved")}
                        size="sm"
                      />
                    )}
                    {n.approved && (
                      <ActionForm
                        action={rotateNode.bind(null, n.id)}
                        submit={t("nodes.rotate")}
                        success={t("nodes.rotateRequested")}
                        confirm={t("nodes.rotateConfirm")}
                        variant="ghost"
                        size="sm"
                      />
                    )}
                    <ActionForm
                      action={removeNode.bind(null, n.id)}
                      submit={t("common.delete")}
                      variant="ghost"
                      size="sm"
                    />
                  </div>,
                ])}
            />
          </SettingsSection>
          <SettingsSection
            title={t("nodes.signingKey")}
            description={t("nodes.signingKeyHint")}
          >
            <SecretValue
              value={sync.signing_key}
              label={t("nodes.signingKey")}
            />
          </SettingsSection>
        </TabsContent>
        <TabsContent value="setup-keys" className="flex flex-col gap-4 pt-4">
          <SettingsSection
            title={t("nodes.tabSetupKeys")}
            description={t("setupKeys.hint")}
            action={
              <CreateDialog
                trigger={t("setupKeys.new")}
                title={t("setupKeys.new")}
                description={t("setupKeys.newHint")}
                action={createSetupKey}
                submit={t("setupKeys.create")}
              >
                <TextField
                  name="name"
                  label={t("common.name")}
                  required
                  maxLength={100}
                  placeholder="eu-1 gateways"
                />
                <SelectField
                  name="role"
                  label={t("common.role")}
                  defaultValue="gateway"
                >
                  <option value="gateway">{t("nodes.roleGateway")}</option>
                  <option value="edge">{t("nodes.roleEdge")}</option>
                  <option value="runner">{t("nodes.roleRunner")}</option>
                  <option value="storage">{t("nodes.roleStorage")}</option>
                  <option value="database">{t("nodes.roleDatabase")}</option>
                </SelectField>
                <TextField
                  name="region"
                  label={t("nodes.region")}
                  hint={t("nodes.regionHint")}
                  pattern="[a-z0-9-]{1,63}"
                  placeholder="eu-1"
                />
                <FormSlider
                  name="ttl_hours"
                  min={1}
                  max={720}
                  defaultValue={24}
                  label={t("setupKeys.ttl")}
                  visibleLabel
                />
                <TextField
                  name="max_uses"
                  type="number"
                  min={1}
                  max={1000}
                  defaultValue={1}
                  required
                  label={t("setupKeys.maxUses")}
                  hint={t("setupKeys.maxUsesHint")}
                />
                <CheckboxField
                  name="requires_approval"
                  label={t("setupKeys.approval")}
                />
              </CreateDialog>
            }
          >
            <DataTable
              columns={[
                t("common.name"),
                t("common.role"),
                t("nodes.region"),
                t("setupKeys.used"),
                t("setupKeys.expires"),
                t("setupKeys.state"),
                "",
              ]}
              empty={t("setupKeys.empty")}
              rows={setupKeys.map((k) => {
                const state = keyState(k)
                return [
                  <span key="n" className="font-medium">
                    {k.name}
                  </span>,
                  t(ROLE_LABEL[k.role]),
                  k.region ?? "–",
                  `${k.uses} / ${k.max_uses}`,
                  date.format(new Date(k.expires_at)),
                  <div key="s" className="flex gap-1">
                    <Badge variant={state ? "outline" : "secondary"}>
                      {state ?? t("setupKeys.active")}
                    </Badge>
                    {k.requires_approval && (
                      <Badge variant="outline">
                        {t("setupKeys.withApproval")}
                      </Badge>
                    )}
                  </div>,
                  state ? (
                    ""
                  ) : (
                    <ActionForm
                      key="r"
                      action={revokeSetupKey.bind(null, k.id)}
                      submit={t("setupKeys.revoke")}
                      confirm={t("setupKeys.revokeConfirm")}
                      variant="ghost"
                      size="sm"
                    />
                  ),
                ]
              })}
            />
          </SettingsSection>
        </TabsContent>
      </UrlTabs>
    </>
  )
}
