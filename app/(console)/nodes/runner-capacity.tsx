import { HardDriveIcon, MemoryStickIcon } from "lucide-react"

import { SectionCard } from "@/components/app/section-card"
import { StatusBadge } from "@/components/opngw/status-badge"
import type { Translate } from "@/lib/i18n"
import {
  formatBytes,
  memoryState,
  percent,
  type RunnerCapacity,
} from "@/lib/runner-capacity"
import type { NodeMemory } from "@/lib/types"

/** A thin bar: the share used, red when over or low, amber from 85 %. */
function Bar({ value, alert }: { value: number; alert: boolean }) {
  const tone = alert
    ? "bg-destructive"
    : value >= 85
      ? "bg-warning"
      : "bg-primary"
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div
        className={`h-full rounded-full ${tone}`}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

function Memory({ t, memory }: { t: Translate; memory: NodeMemory | null }) {
  if (!memory) return null
  const state = memoryState(memory)
  const label = (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      <MemoryStickIcon className="size-3.5 shrink-0" />
      {t("nodes.capacity.memory")}
    </span>
  )
  if (state === "stale") {
    return (
      <div className="space-y-1">
        {label}
        <p className="text-muted-foreground">
          {t("nodes.capacity.memoryStale", {
            assigned: formatBytes(memory.assigned_bytes),
          })}
        </p>
      </div>
    )
  }
  const budget = memory.budget_bytes ?? 0
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        {label}
        <span className="tabular-nums">
          {t("nodes.capacity.memoryUsed", {
            assigned: formatBytes(memory.assigned_bytes),
            budget: formatBytes(budget),
          })}
        </span>
      </div>
      <Bar value={percent(memory.assigned_bytes, budget)} alert={memory.over} />
      <p className="text-xs text-muted-foreground tabular-nums">
        {state === "over"
          ? t("nodes.capacity.memoryOver", {
              by: formatBytes(memory.assigned_bytes - budget),
            })
          : t("nodes.capacity.memoryFree", {
              free: formatBytes(memory.free_bytes ?? 0),
            })}
        {" · "}
        {t("nodes.capacity.memoryDetail", {
          total: formatBytes(memory.total_bytes ?? 0),
          reserve: formatBytes(memory.reserve_bytes ?? 0),
          available: formatBytes(memory.available_bytes ?? 0),
        })}
      </p>
    </div>
  )
}

function Disk({ t, capacity }: { t: Translate; capacity: RunnerCapacity }) {
  if (capacity.fileSystems.length === 0) return null
  return (
    <div className="space-y-2">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <HardDriveIcon className="size-3.5 shrink-0" />
        {t("nodes.capacity.disk")}
      </span>
      {capacity.fileSystems.map((fs) => {
        const used = fs.total_bytes - fs.available_bytes
        return (
          <div key={fs.path} className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 truncate font-mono text-xs">
                {fs.path}
              </span>
              <span className="tabular-nums">
                {t("nodes.capacity.diskFree", {
                  available: formatBytes(fs.available_bytes),
                  total: formatBytes(fs.total_bytes),
                })}
              </span>
            </div>
            <Bar value={percent(used, fs.total_bytes)} alert={fs.low} />
          </div>
        )
      })}
      {capacity.volumes.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("nodes.capacity.volumes")}{" "}
          {capacity.volumes
            .map((v) => `${v.name} (${formatBytes(v.used_bytes)})`)
            .join(", ")}
          {capacity.moreVolumes > 0 &&
            ` ${t("nodes.capacity.moreVolumes", { count: capacity.moreVolumes })}`}
        </p>
      )}
    </div>
  )
}

/**
 * Memory budget and disk of every runner that reports them (opngw node view `memory`, `disk`):
 * runners over their budget or low on space first.
 */
export function RunnerCapacityCard({
  t,
  capacities,
}: {
  t: Translate
  capacities: RunnerCapacity[]
}) {
  if (capacities.length === 0) return null
  return (
    <SectionCard
      title={t("nodes.capacity.title")}
      description={t("nodes.capacity.hint")}
      flush
    >
      <ul className="grid gap-px border-t bg-border text-sm sm:grid-cols-2">
        {capacities.map((capacity) => (
          <li key={capacity.node.id} className="space-y-3 bg-card px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{capacity.node.name}</span>
              {capacity.warning && (
                <StatusBadge tone="danger" icon>
                  {t("nodes.capacity.attention")}
                </StatusBadge>
              )}
            </div>
            <Memory t={t} memory={capacity.memory} />
            <Disk t={t} capacity={capacity} />
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}
