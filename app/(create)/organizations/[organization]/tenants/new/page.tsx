import { notFound } from "next/navigation"

import { CreateFlow } from "@/components/page/create-flow"
import { TextField } from "@/components/page/fields"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { Organization } from "@/lib/types"

import { createTenant } from "@/app/(console)/actions"

/** A new tenant in an organization of the installation. */
export default async function NewTenantPage({
  params,
}: {
  params: Promise<{ organization: string }>
}) {
  await requirePlatformAdmin()
  const [{ organization: id }, t, organizations] = await Promise.all([
    params,
    getT(),
    load<Organization[]>("/organizations"),
  ])
  const organization = organizations.find((o) => o.id === id)
  if (!organization) notFound()
  return (
    <CreateFlow
      title={t("orgs.createTenantIn", { name: organization.name })}
      description={t("orgs.hint")}
      context={`${t("nav.organizations")} · ${organization.name}`}
      action={createTenant.bind(null, organization.id)}
      submit={t("orgs.createTenant")}
      cancelHref="/"
      steps={[
        {
          value: "tenant",
          label: t("orgs.tenantName"),
          content: (
            <>
              <TextField
                id="tenant-name"
                name="name"
                label={t("orgs.tenantName")}
                required
                maxLength={100}
                placeholder="Production"
              />
              <TextField
                id="tenant-slug"
                name="slug"
                label={t("orgs.slug")}
                description={t("orgs.slugHint")}
                required
                pattern="[a-z0-9-]+"
                maxLength={63}
                placeholder="prod"
              />
            </>
          ),
        },
      ]}
    />
  )
}
