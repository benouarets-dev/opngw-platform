import type { Node, NodeMemory } from "./types"

/** Bytes as a short binary size: "512 MiB", "3.5 GiB", "1.2 TiB". */
export function formatBytes(bytes: number): string {
  const units = ["B", "KiB", "MiB", "GiB", "TiB"]
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1
  return `${Number(value.toFixed(digits))} ${units[unit]}`
}

/** Share of `part` in `whole` as 0–100, capped; 0 when the whole is unknown or empty. */
export function percent(part: number, whole: number | null): number {
  if (!whole || whole <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((part / whole) * 100)))
}

/** What a runner's memory says: no report, over its budget, or fine. */
export type MemoryState = "stale" | "over" | "ok"

export function memoryState(memory: NodeMemory): MemoryState {
  if (memory.stale || memory.budget_bytes === null) return "stale"
  return memory.over ? "over" : "ok"
}

/** One runner's capacity: memory, file systems and its largest volumes. */
export interface RunnerCapacity {
  node: { id: string; name: string }
  memory: NodeMemory | null
  fileSystems: NonNullable<Node["disk"]>["file_systems"]
  volumes: NonNullable<Node["disk"]>["volumes"]
  /** Volumes beyond the shown ones. */
  moreVolumes: number
  /** Over budget or a file system low on space. */
  warning: boolean
}

/** Every runner that reports memory or disk, the ones needing attention first, then by name. */
export function runnerCapacities(
  nodes: Pick<Node, "id" | "name" | "role" | "memory" | "disk">[],
  shownVolumes = 3
): RunnerCapacity[] {
  return nodes
    .filter((n) => n.role === "runner" && (n.memory || n.disk))
    .map((n) => {
      const fileSystems = n.disk?.file_systems ?? []
      const volumes = n.disk?.volumes ?? []
      return {
        node: { id: n.id, name: n.name },
        memory: n.memory ?? null,
        fileSystems,
        volumes: volumes.slice(0, shownVolumes),
        moreVolumes: Math.max(0, volumes.length - shownVolumes),
        warning: Boolean(n.memory?.over) || fileSystems.some((f) => f.low),
      }
    })
    .sort((a, b) =>
      a.warning !== b.warning
        ? a.warning
          ? -1
          : 1
        : a.node.name.localeCompare(b.node.name)
    )
}

/** The badge of a runner's row: over its memory budget, or low on disk. */
export function capacityBadges(
  node: Pick<Node, "memory" | "disk">
): ("memoryOver" | "diskLow")[] {
  const badges: ("memoryOver" | "diskLow")[] = []
  if (node.memory?.over) badges.push("memoryOver")
  if (node.disk?.file_systems.some((f) => f.low)) badges.push("diskLow")
  return badges
}
