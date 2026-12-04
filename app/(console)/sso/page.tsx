import type { Metadata } from "next"

import { ActionForm } from "@/components/app/action-form"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge } from "@/components/opngw/status-badge"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import { deleteIdp, saveIdp } from "@/lib/sso-actions"
import type { IdpView, User } from "@/lib/types"

import { IdpForm } from "./idp-form"
import { SsoMembers } from "./sso-members"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("nav.platformSso") }
}

/** Single sign-on for platform admins: the identity provider and who is bound to it. */
export default async function PlatformSsoPage({
  searchParams,
}: {
  searchParams: Promise<{
    protocol?: string
    accounts?: string
    accountsSort?: string
  }>
}) {
  await requirePlatformAdmin()
  const [t, { protocol, accounts, accountsSort }, view, admins] =
    await Promise.all([
      getT(),
      searchParams,
      load<IdpView>("/platform/idp"),
      load<{ user: User }[]>("/platform/admins"),
    ])
  return (
    <>
      <PageHeader
        title={t("sso.platformTitle")}
        description={t("sso.platformHint")}
        badge={
          view.idp ? (
            <StatusBadge tone="success">{t("sso.connected")}</StatusBadge>
          ) : (
            <StatusBadge tone="neutral">{t("sso.notConnected")}</StatusBadge>
          )
        }
      />
      <IdpForm
        view={view}
        save={saveIdp.bind(null, "/platform")}
        protocol={protocol}
        keep={{ accounts, accountsSort }}
      />
      {view.idp && (
        <SsoMembers
          base="/platform"
          idp={view.idp}
          users={admins.map((a) => a.user)}
          page={accounts}
          sort={accountsSort}
          keep={{ protocol }}
        />
      )}
      {view.idp && (
        <ActionForm
          action={deleteIdp.bind(null, "/platform")}
          title={t("sso.disconnect")}
          description={t("sso.disconnectHint")}
          submit={t("sso.disconnect")}
          confirm={t("sso.disconnectConfirm")}
          variant="destructive"
          danger
        />
      )}
    </>
  )
}
