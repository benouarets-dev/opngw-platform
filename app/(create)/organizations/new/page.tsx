import { CreateFlow } from "@/components/page/create-flow"
import { TextField } from "@/components/page/fields"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { createOrganization } from "@/app/(console)/actions"

/** A new organization of the installation. */
export default async function NewOrganizationPage() {
  await requirePlatformAdmin()
  const t = await getT()
  return (
    <CreateFlow
      title={t("orgs.new")}
      description={t("orgs.hint")}
      context={t("nav.organizations")}
      action={createOrganization}
      submit={t("orgs.create")}
      cancelHref="/"
      steps={[
        {
          value: "organization",
          label: t("common.name"),
          content: (
            <>
              <TextField
                name="name"
                label={t("common.name")}
                required
                maxLength={100}
                placeholder="Acme"
              />
              <TextField
                name="slug"
                label={t("orgs.slug")}
                description={t("orgs.slugHint")}
                required
                pattern="[a-z0-9-]+"
                maxLength={63}
                placeholder="acme"
              />
            </>
          ),
        },
      ]}
    />
  )
}
