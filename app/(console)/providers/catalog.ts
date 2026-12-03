import type { MessageKey } from "@/lib/i18n"

import type { ProviderCatalog, ProviderKind } from "./types"

// What the console knows about each provider kind: card, logo and guided settings fields.

export const PROVIDERS: {
  kind: ProviderKind
  label: MessageKey
  status: MessageKey
  logo: string
}[] = [
  {
    kind: "hetzner_cloud",
    label: "providers.hetzner",
    status: "providers.statusAdapter",
    logo: "/providers/hetzner.svg",
  },
  {
    kind: "docker",
    label: "providers.docker",
    status: "providers.statusPlanned",
    logo: "/providers/docker.svg",
  },
  {
    kind: "proxmox",
    label: "providers.proxmox",
    status: "providers.statusDeferred",
    logo: "/providers/proxmox.svg",
  },
]

export function providerOf(kind: ProviderKind) {
  return PROVIDERS.find((p) => p.kind === kind) ?? PROVIDERS[1]
}

export const FIELDS: Record<
  ProviderKind,
  {
    key: string
    label: MessageKey
    help: MessageKey
    placeholder?: string
    options?: keyof ProviderCatalog
  }[]
> = {
  hetzner_cloud: [
    {
      key: "location",
      label: "providers.field.location",
      help: "providers.help.location",
      placeholder: "fsn1",
      options: "locations",
    },
    {
      key: "server_type",
      label: "providers.field.serverType",
      help: "providers.help.serverType",
      placeholder: "cx23",
      options: "server_types",
    },
    {
      key: "image",
      label: "providers.field.image",
      help: "providers.help.image",
      placeholder: "ubuntu-24.04",
      options: "images",
    },
    {
      key: "network_id",
      label: "providers.field.networkId",
      help: "providers.help.networkId",
      options: "networks",
    },
  ],
  docker: [
    {
      key: "socket_path",
      label: "providers.field.socketPath",
      help: "providers.help.socketPath",
      placeholder: "/var/run/docker.sock",
    },
    {
      key: "network",
      label: "providers.field.network",
      help: "providers.help.network",
    },
  ],
  proxmox: [
    {
      key: "endpoint",
      label: "providers.field.endpoint",
      help: "providers.help.endpoint",
      placeholder: "https://pve.example:8006",
    },
    {
      key: "node",
      label: "providers.field.node",
      help: "providers.help.node",
      options: "nodes",
    },
    {
      key: "storage",
      label: "providers.field.storage",
      help: "providers.help.storage",
      options: "storages",
    },
  ],
}

export function initialSettings(kind: ProviderKind): Record<string, unknown> {
  return kind === "docker" ? { socket_path: "/var/run/docker.sock" } : {}
}
