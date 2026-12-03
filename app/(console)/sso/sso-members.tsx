import { UsersIcon } from "lucide-react"

import { ActionForm } from "@/components/page/action-form"
import { DataTable } from "@/components/page/data-table"
import { Pager } from "@/components/page/pager"
import { RowActions } from "@/components/page/row-actions"
import { StatusBadge } from "@/components/page/status-badge"
import { getT } from "@/lib/i18n/server"
import { paginate } from "@/lib/paging"
import { bindAll, bindUser, unbindUser } from "@/lib/sso-actions"
import type { IdentityProvider, User } from "@/lib/types"

/** Who signs in with the identity provider; single accounts or all of them can be bound. */
export async function SsoMembers({
  base,
  idp,
  users,
  page,
  keep,
}: {
  base: string
  idp: IdentityProvider
  users: User[]
  page?: string
  keep: Record<string, string | undefined>
}) {
  const t = await getT()
  const paged = paginate(users, page)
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
      <DataTable
        columns={[
          t("common.name"),
          t("common.email"),
          t("sso.signIn"),
          { label: "", align: "right", className: "w-12" },
        ]}
        rows={paged.rows.map((user) => {
          const bound = user.sso_idp_id === idp.id
          const other = !!user.sso_idp_id && !bound
          return {
            key: user.id,
            cells: [
              <span key="n" className="font-medium">
                {user.display_name}
              </span>,
              user.email,
              user.super_admin ? (
                <StatusBadge key="s" tone="neutral">
                  {t("sso.neverForced")}
                </StatusBadge>
              ) : bound ? (
                <StatusBadge key="s" tone="success">
                  {t("sso.forced")}
                </StatusBadge>
              ) : other ? (
                <StatusBadge key="s" tone="danger">
                  {t("sso.otherIdp")}
                </StatusBadge>
              ) : (
                <StatusBadge key="s" tone="info">
                  {t("sso.passkey")}
                </StatusBadge>
              ),
              user.super_admin || other ? null : (
                <RowActions
                  key="a"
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
            ],
          }
        })}
        empty={t("sso.noMembers")}
        emptyIcon={UsersIcon}
        footer={
          <Pager
            page={paged.page}
            total={paged.total}
            name="accounts"
            params={keep}
          />
        }
      />
    </section>
  )
}
