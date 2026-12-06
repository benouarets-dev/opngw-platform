import { CreateFlow } from "@/components/app/create-flow"
import { SelectField, TextField } from "@/components/page/fields"
import { load } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { deployNodes } from "@/app/(console)/deployments/actions"
import { NAME, ROLES } from "@/app/(console)/nodes/roles"
import type { InfrastructureProvider } from "@/app/(console)/providers/types"

/** Gateways, edges or runners per click: provider, role, placement and count (opngw ADR-0119). */
export default async function DeployNodesPage() {
  await requirePlatformAdmin()
  const [t, providers] = await Promise.all([
    getT(),
    load<InfrastructureProvider[]>("/platform/infrastructure/providers"),
  ])
  // Proxmox VE can only read its catalog so far.
  const usable = providers.filter((p) => p.kind !== "proxmox")
  const docker = usable.length > 0 && usable.every((p) => p.kind === "docker")
  return (
    <CreateFlow
      title={t("deployments.new")}
      description={t("deployments.hint")}
      context={t("nav.deployments")}
      action={deployNodes}
      submit={t("deployments.deploy")}
      cancelHref="/deployments"
      steps={[
        {
          value: "provider",
          label: t("deployments.provider"),
          description: t("deployments.providerHint"),
          content: (
            <>
              <SelectField
                name="provider_id"
                label={t("deployments.provider")}
                required
                options={usable.map((p) => ({ value: p.id, label: p.name }))}
              />
              <SelectField
                name="role"
                label={t("common.role")}
                defaultValue="gateway"
                options={(["gateway", "edge", "runner"] as const).map((r) => ({
                  value: r,
                  label: t(ROLES[r]),
                }))}
              />
            </>
          ),
        },
        {
          value: "placement",
          label: t("deployments.placement"),
          description: t("deployments.placementHint"),
          content: (
            <>
              <TextField
                name="location"
                label={t("deployments.location")}
                description={t("deployments.locationHint")}
                required
                defaultValue={docker ? "local" : undefined}
                placeholder="fsn1"
              />
              <TextField
                name="size"
                label={t("deployments.size")}
                description={t("deployments.sizeHint")}
                required
                defaultValue={docker ? "small" : undefined}
                placeholder="cx22"
              />
              <TextField
                name="region"
                label={t("nodes.region")}
                description={t("nodes.regionHint")}
                pattern={NAME}
              />
              <TextField
                name="count"
                type="number"
                label={t("deployments.count")}
                required
                min={1}
                max={20}
                defaultValue={1}
              />
            </>
          ),
        },
      ]}
    />
  )
}
