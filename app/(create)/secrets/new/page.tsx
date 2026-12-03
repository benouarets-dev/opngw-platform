import { CreateFlow } from "@/components/page/create-flow"
import { TextAreaField, TextField } from "@/components/page/fields"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { createSecret } from "@/app/(console)/secrets/actions"

/** A new write-only credential of platform services. */
export default async function NewSecretPage() {
  await requirePlatformAdmin()
  const t = await getT()
  return (
    <CreateFlow
      title={t("secrets.create")}
      description={t("secrets.hint")}
      context={t("nav.secrets")}
      action={createSecret}
      submit={t("common.save")}
      cancelHref="/secrets"
      steps={[
        {
          value: "secret",
          label: t("secrets.name"),
          description: t("secrets.createHint"),
          content: (
            <>
              <TextField
                name="name"
                label={t("secrets.name")}
                required
                maxLength={100}
                autoComplete="off"
                placeholder="hetzner-cloud-api"
              />
              <TextAreaField
                name="description"
                label={t("secrets.description")}
                maxLength={500}
                rows={2}
              />
            </>
          ),
        },
        {
          value: "value",
          label: t("secrets.value"),
          description: t("secrets.valueHint"),
          content: (
            <TextAreaField
              name="value"
              label={t("secrets.value")}
              required
              maxLength={65536}
              rows={5}
              autoComplete="new-password"
              spellCheck={false}
              className="font-mono text-xs"
            />
          ),
        },
      ]}
    />
  )
}
