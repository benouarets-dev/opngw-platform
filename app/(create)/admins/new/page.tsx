import { notFound } from "next/navigation"

import { CreateFlow } from "@/components/page/create-flow"
import { TextField } from "@/components/page/fields"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { grantPlatformAdmin } from "@/app/(console)/admins/actions"

/** Makes a person a platform admin. Only the super admin grants the role. */
export default async function GrantAdminPage() {
  const me = await requirePlatformAdmin()
  if (!me.user.super_admin) notFound()
  const t = await getT()
  return (
    <CreateFlow
      title={t("admins.grant")}
      description={t("admins.hint")}
      context={t("nav.admins")}
      action={grantPlatformAdmin}
      submit={t("admins.grant")}
      cancelHref="/admins"
      steps={[
        {
          value: "person",
          label: t("common.email"),
          content: (
            <TextField
              name="email"
              type="email"
              label={t("common.email")}
              description={t("admins.grantHint")}
              required
            />
          ),
        },
      ]}
    />
  )
}
