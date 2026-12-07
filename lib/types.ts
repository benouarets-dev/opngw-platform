// Types of the opngw management API (see /api/openapi.json?api-version=1 of opngw-control).

export type OrgRole = "owner" | "admin" | "compliance" | "member"
export type TenantRole = "admin" | "editor" | "operator" | "viewer" | "auditor"

export interface User {
  id: string
  email: string
  display_name: string
  super_admin: boolean
  platform_admin: boolean
  sso_idp_id: string | null
  created_at: string
}

export interface Organization {
  id: string
  name: string
  slug: string
  created_at: string
}

/** One kind of resource that keeps an organization from being deleted, with how many there are. */
export interface DeletionBlocker {
  /** applications, postgres, databases, buckets, managed_dns_records, … (unknown kinds possible). */
  kind: string
  count: number
}

/** `GET /organizations/{org}/deletion`: what deleting the organization would remove. */
export interface OrganizationDeletion {
  slug: string
  name: string
  /** Only kinds with resources; empty for an empty organization. */
  blockers: DeletionBlocker[]
}

/** A scheduled or running deletion of a tenant or a whole organization (ADR-0164 addendum). */
export interface DeletionView {
  id: string
  kind: "tenant" | "organization"
  organization_id: string
  organization_name: string | null
  tenant_id: string | null
  tenant_name: string | null
  /** When it runs (RFC 3339). */
  run_at: string
  /** Seconds until then as the server saw it (0 when due or running). */
  seconds_left: number
  /** The tenant (or the organization's tenants) is suspended until then. */
  suspend: boolean
  state: "scheduled" | "running"
  created_by: string | null
  created_at: string
}

/** `GET /platform/deletions/preview`: what deleting a tenant or an organization means. */
export interface DeletionPreview {
  kind: "tenant" | "organization"
  /** The name to type for an immediate deletion: the tenant's name or the organization's slug. */
  confirm: string
  organization_id: string
  organization_name: string
  tenant_name: string | null
  /** Tenants that go with it. */
  tenants: number
  /** The organization's last tenant: the organization stays, without tenants. */
  last_tenant: boolean
  /** What happens to the organization, in words. */
  organization_after: string
  /** A deletion that covers it already. */
  scheduled: DeletionView | null
}

/** The app confirmation an immediate deletion waits for (428 `mfa_confirmation_required`). */
export interface StepUp {
  challenge: string
  number: number
  expires_at: string
}

/** An organization that may use reserved domains (ADR-0113). */
export interface PlatformOrganization {
  organization_id: string
  marked_at: string
}

/** What claims a host under a reserved suffix. */
export type ViolationKind =
  | "route"
  | "application"
  | "directory"
  | "certificate"
  | "ca_certificate"
  | "email_domain"
  | "dns_zone"
  | "org_domain"

/** A host another organization claimed under a reserved suffix (reported, never deleted). */
export interface Violation {
  organization_id: string
  tenant_id: string | null
  kind: ViolationKind
  id: string
  host: string
  suffix: string
}

/** Reserved domains of the installation (`GET /platform/reserved-domains`, ADR-0113). */
export interface ReservedDomains {
  suffixes: string[]
  defaults: string[]
  customized: boolean
  platform_organizations: PlatformOrganization[]
  violations: Violation[]
}

export interface Tenant {
  id: string
  organization_id: string
  name: string
  slug: string
  created_at: string
}

export interface MeTenant {
  tenant: Tenant
  role: TenantRole | null
}

export interface Me {
  user: User
  organizations: {
    organization: Organization
    role: OrgRole | null
    tenants: MeTenant[]
  }[]
}

export interface HealthCheck {
  path?: string
  expected_status?: number
  interval_ms?: number
  timeout_ms?: number
  unhealthy_threshold?: number
  healthy_threshold?: number
  probation_ms?: number
}

export interface Pool {
  id: string
  tenant_id: string
  name: string
  targets: string[]
  health_check: HealthCheck | null
  tls: boolean
  updated_at: string
}

export interface Api {
  id: string
  tenant_id: string
  name: string
  created_at: string
}

export interface RouteAccess {
  public?: boolean
  api_key?: { scopes: string[] }
  oauth?: { directory: string; scopes: string[] }
}

export interface Route {
  id: string
  tenant_id: string
  api_id: string
  host: string | null
  prefix: string
  pool_id: string
  strip_prefix: boolean
  access: RouteAccess
  rate_limits: RateLimit[]
  updated_at: string
}

export type RateKey = "ip" | "credential" | "route"

export interface RateLimit {
  key: RateKey
  requests: number
  window_seconds: number
}

export interface ApiKey {
  id: string
  tenant_id: string
  name: string
  scopes: string[]
  created_at: string
  created_by: string
  expires_at: string | null
}

export interface Directory {
  id: string
  tenant_id: string
  name: string
  issuer: string
  jwks_uri: string
  audiences: string[]
  algorithms: string[]
  updated_at: string
}

export interface Deployment {
  revision: number
  config_version: number
  created_at: string
  created_by: string
  routes: number
}

/** Sync status of a node by role (`GET /api/v1/nodes`). */
export type NodeSyncStatus =
  "in_sync" | "behind" | "rejected" | "offline" | "pending"

export interface Node {
  id: string
  name: string
  role: "gateway" | "edge" | "runner" | "storage" | "database" | "builder"
  created_at: string
  last_seen_at: string | null
  software_version: string | null
  reported_version: number | null
  report_ok: boolean | null
  report_error: string | null
  region: string | null
  approved: boolean
  rotate_requested: boolean
  token_issued_at: string
  /** Missing from control planes before the role-aware status. */
  status?: NodeSyncStatus
  status_reason?: string | null
  target_version?: number
  /** Runners only: the last isolate host restart per tenant in the last 24 h, newest first
   * (at most 20; gone once the tenant's host gets a new generation or the agent restarts). */
  isolate_restarts?: IsolateRestart[]
  /** Runners only: what their workloads may use and what is assigned to them (M18). */
  memory?: NodeMemory
  /** Runners only, after their first measurement: file systems and volumes. */
  disk?: NodeDisk
}

/** A runner's memory budget on `GET /api/v1/nodes`; the nullable fields are null without a
 * report from the last 15 minutes (`stale`). */
export interface NodeMemory {
  /** Budgets of the assigned workloads, 64 MiB per isolate host included. */
  assigned_bytes: number
  /** Its cgroup's limit, else the machine's memory. */
  total_bytes: number | null
  available_bytes: number | null
  /** RFC 3339. */
  measured_at: string | null
  /** No report in the last 15 minutes (or an agent too old to send one). */
  stale: boolean
  reserve_bytes: number | null
  /** Total minus reserve. */
  budget_bytes: number | null
  /** Budget minus assigned, at least 0. */
  free_bytes: number | null
  /** Assigned over the budget. */
  over: boolean
}

/** A runner's disk as it last measured it. */
export interface NodeDisk {
  /** RFC 3339. */
  measured_at: string
  file_systems: {
    path: string
    total_bytes: number
    available_bytes: number
    /** Under 5 % or under 1 GiB free. */
    low: boolean
  }[]
  /** Largest first. */
  volumes: { name: string; used_bytes: number }[]
}

/** Why an isolate host was restarted: its memory limit, another exit, or it stopped answering. */
export type IsolateRestartReason = "memory" | "crashed" | "stalled"

/** The last restart of a tenant's isolate host on a runner. */
export interface IsolateRestart {
  tenant: string
  /** RFC 3339 UTC. */
  at: string
  reason: IsolateRestartReason
  /** Restarts in the host's current generation, at least 1. */
  count: number
}

export interface SetupKey {
  id: string
  name: string
  role: "gateway" | "edge" | "runner" | "storage" | "database" | "builder"
  region: string | null
  expires_at: string
  max_uses: number
  uses: number
  requires_approval: boolean
  revoked_at: string | null
  created_at: string
  state: "active" | "expired" | "used_up" | "revoked"
}

export interface Rollout {
  published_version: number
  revision: number | null
  required_version: number | null
  nodes: Node[]
}

export interface AuditRecord {
  seq: number
  id: string
  at: string
  actor_user_id: string | null
  action: string
  subject: string
  before: unknown
  after: unknown
  hash: string
}

export interface Member<R> {
  user: User
  role: R
}

export interface Ceremony {
  ceremony_id: string
  options: unknown
}

/** Result of a Server Action used with `useActionState`. */
export interface FormState {
  ok?: boolean
  error?: string
  /** One-time secret to show after success (node token, invitation link). */
  secret?: string
  /** One-time file to save after success (exported key). */
  download?: { name: string; type: string; base64: string }
}

export interface CertificateInfo {
  serial: string
  profile: "server" | "client" | "node"
  common_name: string
  names: string[]
  not_after: string
  created_at: string
  revoked_at: string | null
}

export interface PublicCertificate {
  id: string
  hosts: string[]
  status: "pending" | "valid" | "failed"
  not_after: string | null
  last_error: string | null
  created_at: string
}

export interface PkiInfo {
  configured: boolean
  acme: boolean
  authorities: {
    id: string
    parent_id: string | null
    subject: string
    not_after: string
    key_online: boolean
    offline_crl_next_update: string | null
    pem: string
  }[]
}

export interface AcmeServerInfo {
  directory: string | null
  eab_keys: { id: string; name: string; created_at: string }[]
}

export interface Changes {
  added: number
  changed: number
  removed: number
}

export interface PendingChanges {
  deployed_revision: number | null
  apis: Changes
  pools: Changes
  routes: Changes
  discardable: boolean
}

export interface IdentityProvider {
  id: string
  tenant_id: string | null
  name: string
  config:
    | {
        protocol: "oidc"
        issuer: string
        client_id: string
        scopes: string[]
        groups_claim: string
      }
    | {
        protocol: "saml"
        entity_id: string
        sso_url: string
        certificates: string[]
        email_attribute: string
        name_attribute: string
        groups_attribute: string
      }
  has_secret: boolean
  enforce_new: boolean
  created_at: string
  updated_at: string
}

export interface IdpView {
  idp: IdentityProvider | null
  redirect_uri: string
  saml: { entity_id: string; acs_url: string; metadata: string }
  certificates: { subject: string; fingerprint: string; not_after: string }[]
}

/** Result of `GET /audit/verify` (ADR-0037). */
export interface AuditVerification {
  ok: boolean
  broken_at_seq: number | null
  records: number
  checkpoints: number
  problem: string | null
  last_checkpoint: { seq: number; at: string } | null
  public_key: string
}

/** A release of opngw (GitHub release; `prerelease` for the beta channel, ADR-0079). */
export interface Release {
  version: string
  name: string
  /** Release notes (Markdown). */
  notes: string
  published_at: string
  url: string
  prerelease: boolean
  /** This version was rolled back on this installation; automatic updates skip it. */
  bad: boolean
}

export type UpdateChannel = "final" | "beta" | "dev"

/** Health check after an update that failed and caused a rollback. */
export type UpdateGate =
  "version" | "control" | "gateway" | "route" | "installer"

/** An update run by the updater container. */
export interface UpdateJob {
  id: string
  version: string
  channel: UpdateChannel
  state: "pending" | "running" | "succeeded" | "failed" | "rolled_back"
  /** Started by automatic updates rather than a person. */
  auto: boolean
  /** Version that ran before this update. */
  previous: string | null
  /** Health check that failed after the update. */
  gate: UpdateGate | null
  requested_by: string
  requested_at: string
  started_at: string | null
  finished_at: string | null
  message: string | null
  /** Last lines of the installer's output. */
  log: string
}

export interface Updates {
  /** The updater container is set up. */
  available: boolean
  current: string
  channel: UpdateChannel
  latest: Release | null
  update_available: boolean
  releases: Release[]
  job: UpdateJob | null
  /** Finished updates, newest first (at most 20). */
  history: UpdateJob[]
  /** Installs the newest release of the channel by itself. */
  auto: boolean
  auto_interval_secs: number
  /** Versions rolled back on this installation. */
  bad: string[]
  checked_at: string | null
  /** GitHub could not be asked. */
  error: string | null
}

/** Billing settings of the installation (ADR-0110). */
export interface BillingSettings {
  enabled: boolean
  enabled_at: string | null
  currency: string
  due_days: number
  grace_days: number
  read_only_days: number
  provider: {
    provider: "stripe" | "mollie"
    test_mode: boolean
    webhook_secret: boolean
  } | null
  webhook_url: string
}

export interface BillingPlan {
  id: string
  name: string
  description: string
  price_cents: number
  included_requests: number | null
  included_bandwidth_bytes: number | null
  max_routes: number | null
  max_nodes: number | null
  request_overage_cents_per_million: number
  bandwidth_overage_cents_per_gb: number
  is_default: boolean
  archived: boolean
  created_at: string
  updated_at: string
  /** Organizations with the plan assigned. */
  organizations: number
}

export type DunningState = "active" | "grace" | "read_only" | "suspended"

export interface BillingAccount {
  organization_id: string
  organization_name: string
  plan_id: string | null
  plan: string | null
  state: DunningState
  state_since: string
  provider: string | null
  payment_method_ready: boolean
  usage: { requests: number; bytes_in: number; bytes_out: number }
}

// Outbound email delivery (opngw ADR-0123 §8).

/** A recipient domain the MTA has open connections to or recently failed on. */
export interface MtaDestination {
  domain: string
  /** Connections in use. */
  busy: number
  /** Open idle connections. */
  idle: number
  last_error: string | null
}

/** The MTA's counters since the control plane started. */
export interface MtaStats {
  attempts: number
  delivered: number
  deferred: number
  bounced: number
  connections: number
  reused: number
  tls_sessions: number
  plaintext_sessions: number
  mta_sts_enforced: number
  mta_sts_failures: number
  mta_sts_policies: number
  source_addresses: string[]
  helo: string
  destinations: MtaDestination[]
}

/** How mail leaves the installation: opngw's own MTA (`direct`) or a relay. */
export interface EmailDelivery {
  mode: "direct" | "relay"
  /** Only in direct mode. */
  mta: MtaStats | null
}
