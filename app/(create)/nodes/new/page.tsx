import { CreateFlow } from "@/components/page/create-flow"
import { SelectField, TextField } from "@/components/page/fields"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { registerNode } from "@/app/(console)/nodes/actions"
import { NAME, roleOptions } from "@/app/(console)/nodes/roles"

/** Registers a new node of the installation; its credentials are shown once here. */
export default async function NewNodePage() {
  await requirePlatformAdmin()
  const t = await getT()
  return (
    <CreateFlow
      title={t("nodes.new")}
      description={t("nodes.pageHint")}
      context={t("nav.nodes")}
      action={registerNode}
      submit={t("nodes.register")}
      cancelHref="/nodes"
      steps={[
        {
          value: "node",
          label: t("common.name"),
          description: t("nodes.newHint"),
          content: (
            <>
              <TextField
                name="name"
                label={t("common.name")}
                required
                pattern={NAME}
                placeholder="gw-eu-1"
              />
              <SelectField
                name="role"
                label={t("common.role")}
                defaultValue="gateway"
                options={roleOptions(t)}
              />
              <TextField
                name="region"
                label={t("nodes.region")}
                description={t("nodes.regionHint")}
                pattern={NAME}
                placeholder="eu-1"
              />
            </>
          ),
        },
      ]}
    />
  )
}
