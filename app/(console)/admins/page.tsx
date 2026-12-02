import { UserCogIcon } from "lucide-react"
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { ActionForm } from "@/components/action-form"
import { CreateDialog } from "@/components/create-dialog"
import { PagedTable } from "@/components/paged-table"
import { SearchBar } from "@/components/search-bar"
import { TextField } from "@/components/field"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { matches } from "@/lib/search"
import { getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"
import type { User } from "@/lib/types"

import {
  grantPlatformAdmin,
  revokePlatformAdmin,
  transferSuperAdmin,
} from "./actions"

export const metadata: Metadata = { title: "Administrators" }

export default async function AdminsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    page?: string
    protocol?: string
    accounts?: string
  }>
}) {
  const { q, page, protocol, accounts } = await searchParams
  if (protocol || accounts) {
    const query = new URLSearchParams()
    if (protocol) query.set("protocol", protocol)
    if (accounts) query.set("accounts", accounts)
    redirect(`/sso?${query}`)
  }
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const t = await getT()
  const admins = await load<{ user: User }[]>("/platform/admins")
  const isSuper = me.user.super_admin
  return (
    <>
      <PageHeader
        icon={UserCogIcon}
        title={t("admins.title")}
        description={t("admins.hint")}
      >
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
              hint={t("admins.grantHint")}
              required
            />
          </CreateDialog>
        )}
      </PageHeader>
      <SearchBar
        placeholder={t("search.table")}
        value={q}
        reload={t("search.reload")}
      />
      <PagedTable
        paged={{ page, params: { q } }}
        columns={[t("common.name"), t("common.email"), t("common.role"), ""]}
        empty="–"
        rows={admins
          .filter(({ user }) => matches(q, user.email, user.display_name))
          .map(({ user }) => [
            <span key="n" className="font-medium">
              {user.display_name}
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
              <div key="a" className="flex justify-end gap-2">
                <ActionForm
                  action={transferSuperAdmin.bind(null, user.id)}
                  submit={t("admins.transfer")}
                  confirm={t("admins.transferConfirm").replace(
                    "{name}",
                    user.display_name
                  )}
                  variant="outline"
                  size="sm"
                />
                <ActionForm
                  action={revokePlatformAdmin.bind(null, user.id)}
                  submit={t("admins.revoke")}
                  variant="ghost"
                  size="sm"
                />
              </div>
            ) : null,
          ])}
      />
    </>
  )
}
