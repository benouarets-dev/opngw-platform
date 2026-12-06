/** How a bucket's replicas are doing (opngw ADR-0139). */
export type ReplicationStatus =
  "replicated" | "degraded" | "unavailable" | "unplaced"

/** A replica of a bucket. */
export interface ReplicaView {
  node_id: string
  role: "primary" | "follower"
  /** False while a replacement copies the bucket. */
  ready: boolean
  in_sync: boolean
  reported_at?: string | null
}

/** Where a bucket is kept and how its replicas are doing. */
export interface BucketReplicationView {
  bucket_id: string
  name: string
  /** Null for the platform's backup buckets. */
  tenant_id?: string | null
  status: ReplicationStatus
  replication_factor: number
  /** Increases whenever the primary changes. */
  epoch?: number | null
  /** The replica set, primary first. */
  replicas: ReplicaView[]
}

/** `GET /storage/replication`: a page of buckets, paged by name. */
export interface ReplicationPage {
  buckets: BucketReplicationView[]
  total: number
}
