import { ShieldCheckIcon, SmartphoneIcon, Trash2Icon } from "lucide-react"

import { ActionForm } from "@/components/app/action-form"
import { DataTable } from "@/components/app/data-table"
import { NameCell } from "@/components/app/name-cell"
import { Badge } from "@/components/ui/badge"
import { getLocale, getT } from "@/lib/i18n/server"
import type { FormState } from "@/lib/types"

/** A connected phone (opngw ADR-0163 addendum "confirmed pairing"). */
export interface Device {
  id: string
  name: string
  client: "app" | "authenticator"
  status: "pending" | "active"
  paired_at: string
  last_used_at: string | null
  push: boolean
}

/** Devices of a person; `remove` adds a Remove action (own devices only). */
export async function DeviceTable({
  id,
  devices,
  footer,
  remove,
}: {
  id: string
  devices: Device[]
  footer?: React.ReactNode
  remove?: (id: string, state: FormState) => Promise<FormState>
}) {
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  return (
    <DataTable
      bare
      id={id}
      columns={[
        { id: "name", header: t("pairing.deviceName") },
        { id: "kind", header: t("pairing.kind") },
        { id: "status", header: t("pairing.status") },
        { id: "paired", header: t("pairing.pairedAt") },
        { id: "lastUsed", header: t("pairing.lastUsed") },
        { id: "push", header: t("pairing.push") },
        ...(remove
          ? [
              {
                id: "actions",
                header: "",
                align: "right" as const,
                className: "w-0",
              },
            ]
          : []),
      ]}
      empty={t("pairing.noDevices")}
      emptyIcon={SmartphoneIcon}
      footer={footer}
      rows={devices.map((d) => ({
        id: d.id,
        cells: {
          name: (
            <NameCell
              icon={d.client === "app" ? SmartphoneIcon : ShieldCheckIcon}
            >
              {d.name}
            </NameCell>
          ),
          kind:
            d.client === "app"
              ? t("pairing.appName")
              : t("pairing.authenticatorName"),
          status: (
            <Badge variant={d.status === "active" ? "secondary" : "outline"}>
              {d.status === "active"
                ? t("pairing.statusActive")
                : t("pairing.statusPending")}
            </Badge>
          ),
          paired: date.format(new Date(d.paired_at)),
          lastUsed: d.last_used_at
            ? date.format(new Date(d.last_used_at))
            : t("pairing.never"),
          push: d.push ? t("pairing.yes") : t("pairing.no"),
          actions: remove ? (
            <ActionForm
              action={remove.bind(null, d.id)}
              submit={t("pairing.remove")}
              confirm={t("pairing.removeConfirm", { name: d.name })}
              icon={<Trash2Icon />}
              variant="destructive"
            />
          ) : null,
        },
      }))}
    />
  )
}
