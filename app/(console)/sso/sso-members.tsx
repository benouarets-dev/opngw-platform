import { UsersIcon } from "lucide-react"

import { ActionForm } from "@/components/page/action-form"
import { PagedTable } from "@/components/page/paged-table"
import { RowActions } from "@/components/page/row-actions"
import { StatusBadge } from "@/components/page/status-badge"
import { getT } from "@/lib/i18n/server"
import { bindAll, bindUser, unbindUser } from "@/lib/sso-actions"
import type { IdentityProvider, User } from "@/lib/types"

/** Who signs in with the identity provider; single accounts or all of them can be bound. */
export async function SsoMembers({
  base,
  idp,
  users,
  page,
  sort,
  keep,
}: {
  base: string
  idp: IdentityProvider
  users: User[]
  page?: string
  /** `?accountsSort=` of the address. */
  sort?: string
  keep: Record<string, string | undefined>
}) {
  const t = await getT()
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight">
            {t("sso.members")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("sso.membersHint")}
          </p>
        </div>
        <ActionForm
          action={bindAll.bind(null, base)}
          submit={t("sso.enforceAll")}
          confirm={t("sso.enforceAllConfirm")}
          variant="outline"
          className="items-end"
        />
      </div>
      <PagedTable
        id="sso-members"
        page={page}
        name="accounts"
        params={keep}
        sort={{ value: sort, name: "accountsSort" }}
        columns={[
          { id: "name", header: t("common.name"), sortable: true },
          { id: "email", header: t("common.email"), sortable: true },
          { id: "signIn", header: t("sso.signIn") },
          { id: "actions", header: "", align: "right", className: "w-12" },
        ]}
        rows={users.map((user) => {
          const bound = user.sso_idp_id === idp.id
          const other = !!user.sso_idp_id && !bound
          return {
            id: user.id,
            sortValues: { name: user.display_name, email: user.email },
            cells: {
              name: <span className="font-medium">{user.display_name}</span>,
              email: user.email,
              signIn: user.super_admin ? (
                <StatusBadge tone="neutral">{t("sso.neverForced")}</StatusBadge>
              ) : bound ? (
                <StatusBadge tone="success">{t("sso.forced")}</StatusBadge>
              ) : other ? (
                <StatusBadge tone="danger">{t("sso.otherIdp")}</StatusBadge>
              ) : (
                <StatusBadge tone="info">{t("sso.passkey")}</StatusBadge>
              ),
              actions:
                user.super_admin || other ? null : (
                  <RowActions
                    label={user.display_name}
                    actions={[
                      bound
                        ? {
                            label: t("sso.release"),
                            action: unbindUser.bind(null, base, user.id),
                          }
                        : {
                            label: t("sso.enforce"),
                            action: bindUser.bind(null, base, user.id),
                          },
                    ]}
                  />
                ),
            },
          }
        })}
        empty={t("sso.noMembers")}
        emptyIcon={UsersIcon}
      />
    </section>
  )
}
