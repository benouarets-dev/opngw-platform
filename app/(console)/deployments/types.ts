/** A provisioning job of the control plane (opngw ADR-0119 §3): one node per job. */
export interface ProvisioningJob {
  id: string
  provider_id: string
  pool_id: string | null
  role: "gateway" | "edge" | "runner"
  region: string | null
  name: string
  location: string
  size: string
  state:
    | "requested"
    | "creating"
    | "enrolling"
    | "ready"
    | "draining"
    | "failed"
    | "cleaned"
  machine_id: string | null
  node_id: string | null
  error: string | null
  created_at: string
  updated_at: string
}

/** The steps a job walks through, for its progress. */
export const STEPS = ["requested", "creating", "enrolling", "ready"] as const
