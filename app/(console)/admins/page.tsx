import { UserCogIcon, UserIcon } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { NewButton } from "@/components/page/new-button"
import { ListToolbar } from "@/components/page/list-toolbar"
import { NameCell } from "@/components/page/name-cell"
import { PageHeader } from "@/components/page/page-header"
import { Pager } from "@/components/page/pager"
import { ResourceList } from "@/components/page/resource-list"
import { RowActions } from "@/components/page/row-actions"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { listUrl, oneOf } from "@/lib/list"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"
import type { User } from "@/lib/types"

import { revokePlatformAdmin, transferSuperAdmin } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("admins.title") }
}

/** Platform admins; only the super admin adds, removes and hands over the role. */
export default async function AdminsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const query = await searchParams
  // The platform SSO settings lived on this page.
  if (query.protocol || query.accounts) {
    const keep = new URLSearchParams()
    if (query.protocol) keep.set("protocol", query.protocol)
    if (query.accounts) keep.set("accounts", query.accounts)
    redirect(`/sso?${keep}`)
  }
  const me = await requirePlatformAdmin()
  const isSuper = me.user.super_admin
  const [t, admins] = await Promise.all([
    getT(),
    load<{ user: User }[]>("/platform/admins"),
  ])
  const sort = oneOf(["role"] as const, query.sort)
  const role = oneOf(["super", "platform"] as const, query.role)
  const state = { q: query.q, sort, role }
  const url = listUrl(state)
  const list = paginate(
    admins
      .filter((a) => matches(query.q, a.user.email, a.user.display_name))
      .filter((a) => !role || a.user.super_admin === (role === "super"))
      .sort(
        (a, b) =>
          (sort === "role"
            ? Number(b.user.super_admin) - Number(a.user.super_admin)
            : 0) || a.user.display_name.localeCompare(b.user.display_name)
      ),
    query.page
  )
  const newAdmin = isSuper && (
    <NewButton href="/admins/new">{t("admins.grant")}</NewButton>
  )

  return (
    <>
      <PageHeader title={t("admins.title")} description={t("admins.hint")}>
        {newAdmin}
      </PageHeader>
      <ResourceList
        id="admins"
        toolbar={
          <ListToolbar
            state={state}
            filters={[
              {
                param: "role",
                label: t("common.role"),
                options: [
                  { value: "super", label: t("admins.super") },
                  { value: "platform", label: t("admins.platform") },
                ],
              },
            ]}
            sorts={[
              { label: t("common.name") },
              { value: "role", label: t("common.role") },
            ]}
          />
        }
        filtered={!!query.q || !!role}
        columns={[
          {
            id: "name",
            header: t("common.name"),
            sortHref: url({ sort: undefined }),
            sorted: !sort ? "asc" : undefined,
          },
          { id: "email", header: t("common.email") },
          {
            id: "role",
            header: t("common.role"),
            sortHref: url({ sort: "role" }),
            sorted: sort === "role" ? "asc" : undefined,
          },
          { id: "actions", header: "", align: "right", className: "w-0" },
        ]}
        footer={<Pager page={list.page} total={list.total} params={state} />}
        rows={list.rows.map(({ user }) => ({
          id: user.id,
          cells: {
            name: (
              <NameCell
                icon={UserIcon}
                extra={
                  user.id === me.user.id && (
                    <Badge variant="secondary">{t("admins.you")}</Badge>
                  )
                }
              >
                {user.display_name}
              </NameCell>
            ),
            email: <span className="text-muted-foreground">{user.email}</span>,
            role: user.super_admin ? (
              <Badge>{t("admins.super")}</Badge>
            ) : (
              <Badge variant="secondary">{t("admins.platform")}</Badge>
            ),
            actions:
              isSuper && !user.super_admin ? (
                <RowActions
                  label={user.display_name}
                  actions={[
                    {
                      label: t("admins.transfer"),
                      action: transferSuperAdmin.bind(null, user.id),
                      confirm: t("admins.transferConfirm", {
                        name: user.display_name,
                      }),
                    },
                    {
                      label: t("admins.revoke"),
                      action: revokePlatformAdmin.bind(null, user.id),
                      confirm: t("admins.revokeConfirm", {
                        name: user.display_name,
                      }),
                      destructive: true,
                    },
                  ]}
                />
              ) : null,
          },
        }))}
        empty={t("search.noResults")}
        emptyIcon={UserCogIcon}
        emptyAction={newAdmin}
      />
    </>
  )
}
