import { FingerprintIcon } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { IdpForm } from "@/components/idp-form"
import { PageHeader } from "@/components/page-header"
import { SsoMembers } from "@/components/sso-members"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { getMe } from "@/lib/session"
import { deleteIdp, saveIdp } from "@/lib/sso-actions"
import type { IdpView, User } from "@/lib/types"

export const metadata: Metadata = { title: "Platform SSO" }

export default async function PlatformSsoPage({
  searchParams,
}: {
  searchParams: Promise<{ protocol?: string; accounts?: string }>
}) {
  const { protocol, accounts } = await searchParams
  const me = await getMe()
  if (!me.user.platform_admin) notFound()
  const [t, idp, admins] = await Promise.all([
    getT(),
    load<IdpView>("/platform/idp"),
    load<{ user: User }[]>("/platform/admins"),
  ])

  return (
    <>
      <PageHeader
        icon={FingerprintIcon}
        title={t("sso.platformTitle")}
        description={t("sso.platformHint")}
      />
      <IdpForm
        view={idp}
        save={saveIdp.bind(null, "/platform")}
        remove={deleteIdp.bind(null, "/platform")}
        protocol={protocol}
      />
      {idp.idp && (
        <SsoMembers
          base="/platform"
          idp={idp.idp}
          users={admins.map((a) => a.user)}
          page={accounts}
        />
      )}
    </>
  )
}
