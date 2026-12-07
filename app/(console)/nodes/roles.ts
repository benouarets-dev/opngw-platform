import type { MessageKey, Translate } from "@/lib/i18n"
import type { Node } from "@/lib/types"

export const ROLES: Record<Node["role"], MessageKey> = {
  gateway: "nodes.roleGateway",
  edge: "nodes.roleEdge",
  runner: "nodes.roleRunner",
  storage: "nodes.roleStorage",
  database: "nodes.roleDatabase",
  builder: "nodes.roleBuilder",
}

/** Node names and regions. */
export const NAME = "[a-z0-9-]{1,63}"

export function roleOptions(t: Translate) {
  return Object.entries(ROLES).map(([value, label]) => ({
    value,
    label: t(label),
  }))
}
