// Types of the platform's infrastructure providers (shared by the pages, the wizard and the actions).

export type ProviderKind = "proxmox" | "hetzner_cloud" | "docker"

export interface InfrastructureProvider {
  id: string
  name: string
  kind: ProviderKind
  settings: Record<string, unknown>
  has_credentials: boolean
  credentials_secret_id: string | null
  created_at: string
  updated_at: string
}

export interface PlatformSecret {
  id: string
  name: string
  description: string
  has_value: boolean
}

export interface ProviderCatalog {
  locations: { value: string; label: string }[]
  server_types: { value: string; label: string }[]
  images: { value: string; label: string }[]
  networks: { value: string; label: string }[]
  nodes: { value: string; label: string }[]
  storages: { value: string; label: string }[]
}
