import { CreateFlow } from "@/components/page/create-flow"
import { CheckboxField, SelectField, TextField } from "@/components/page/fields"
import { FormSlider } from "@/components/page/form-controls"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { createSetupKey } from "@/app/(console)/nodes/actions"
import { NAME, roleOptions } from "@/app/(console)/nodes/roles"

/** A new setup key that nodes register themselves with; the key is shown once here. */
export default async function NewSetupKeyPage() {
  await requirePlatformAdmin()
  const t = await getT()
  return (
    <CreateFlow
      title={t("setupKeys.new")}
      description={t("nodes.pageHint")}
      context={t("nav.nodes")}
      action={createSetupKey}
      submit={t("setupKeys.create")}
      cancelHref="/nodes?tab=setup-keys"
      steps={[
        {
          value: "key",
          label: t("common.name"),
          description: t("setupKeys.newHint"),
          content: (
            <>
              <TextField
                name="name"
                label={t("common.name")}
                required
                maxLength={100}
                placeholder="eu-1 gateways"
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
              />
            </>
          ),
        },
        {
          value: "limits",
          label: t("setupKeys.ttl"),
          content: (
            <>
              <FormSlider
                name="ttl_hours"
                label={t("setupKeys.ttl")}
                min={1}
                max={720}
                defaultValue={24}
                visibleLabel
              />
              <TextField
                name="max_uses"
                type="number"
                label={t("setupKeys.maxUses")}
                description={t("setupKeys.maxUsesHint")}
                required
                min={1}
                max={1000}
                defaultValue={1}
              />
              <CheckboxField
                name="requires_approval"
                label={t("setupKeys.approval")}
              />
            </>
          ),
        },
      ]}
    />
  )
}
