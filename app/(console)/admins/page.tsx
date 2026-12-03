import { UserCogIcon } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { NewButton } from "@/components/page/new-button"
import { SearchField } from "@/components/page/data-table"
import { PageHeader } from "@/components/page/page-header"
import { PagedTable } from "@/components/page/paged-table"
import { RowActions } from "@/components/page/row-actions"
import { UserAvatar } from "@/components/shell/user-avatar"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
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
  const rows = admins.filter((a) =>
    matches(query.q, a.user.email, a.user.display_name)
  )

  return (
    <>
      <PageHeader title={t("admins.title")} description={t("admins.hint")}>
        {isSuper && (
          <NewButton href="/admins/new">{t("admins.grant")}</NewButton>
        )}
      </PageHeader>
      <PagedTable
        id="admins"
        page={query.page}
        params={{ q: query.q }}
        sort={{ value: query.sort }}
        toolbar={
          <SearchField
            placeholder={t("search.table")}
            value={query.q}
            keep={{ sort: query.sort }}
          />
        }
        columns={[
          { id: "name", header: t("common.name"), sortable: true },
          { id: "email", header: t("common.email"), sortable: true },
          { id: "role", header: t("common.role"), sortable: true },
          { id: "actions", header: "", align: "right", className: "w-12" },
        ]}
        rows={rows.map(({ user }) => ({
          id: user.id,
          sortValues: {
            name: user.display_name,
            email: user.email,
            role: user.super_admin ? 0 : 1,
          },
          cells: {
            name: (
              <span className="flex items-center gap-2 font-medium">
                <UserAvatar
                  name={user.display_name}
                  email={user.email}
                  className="size-6"
                />
                {user.display_name}
                {user.id === me.user.id && (
                  <Badge variant="secondary">{t("admins.you")}</Badge>
                )}
              </span>
            ),
            email: user.email,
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
      />
    </>
  )
}
