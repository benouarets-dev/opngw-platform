import { UserCogIcon } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { CreateDialog } from "@/components/page/create-dialog"
import { DataTable, SearchField } from "@/components/page/data-table"
import { TextField } from "@/components/page/fields"
import { PageHeader } from "@/components/page/page-header"
import { Pager } from "@/components/page/pager"
import { RowActions } from "@/components/page/row-actions"
import { UserAvatar } from "@/components/shell/user-avatar"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { paginate } from "@/lib/paging"
import { matches } from "@/lib/search"
import { requirePlatformAdmin } from "@/lib/session"
import type { User } from "@/lib/types"

import {
  grantPlatformAdmin,
  revokePlatformAdmin,
  transferSuperAdmin,
} from "./actions"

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
  const paged = paginate(
    admins.filter((a) => matches(query.q, a.user.email, a.user.display_name)),
    query.page
  )

  return (
    <>
      <PageHeader title={t("admins.title")} description={t("admins.hint")}>
        {isSuper && (
          <CreateDialog
            trigger={t("admins.grant")}
            title={t("admins.grant")}
            action={grantPlatformAdmin}
            submit={t("admins.grant")}
          >
            <TextField
              name="email"
              type="email"
              label={t("common.email")}
              description={t("admins.grantHint")}
              required
            />
          </CreateDialog>
        )}
      </PageHeader>
      <DataTable
        toolbar={
          <SearchField placeholder={t("search.table")} value={query.q} />
        }
        columns={[
          t("common.name"),
          t("common.email"),
          t("common.role"),
          { label: "", align: "right", className: "w-12" },
        ]}
        rows={paged.rows.map(({ user }) => ({
          key: user.id,
          cells: [
            <span key="n" className="flex items-center gap-2 font-medium">
              <UserAvatar
                name={user.display_name}
                email={user.email}
                className="size-6"
              />
              {user.display_name}
              {user.id === me.user.id && (
                <Badge variant="secondary">{t("admins.you")}</Badge>
              )}
            </span>,
            user.email,
            user.super_admin ? (
              <Badge key="r">{t("admins.super")}</Badge>
            ) : (
              <Badge key="r" variant="secondary">
                {t("admins.platform")}
              </Badge>
            ),
            isSuper && !user.super_admin ? (
              <RowActions
                key="a"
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
          ],
        }))}
        empty={t("search.noResults")}
        emptyIcon={UserCogIcon}
        footer={
          <Pager
            page={paged.page}
            total={paged.total}
            params={{ q: query.q }}
          />
        }
      />
    </>
  )
}
