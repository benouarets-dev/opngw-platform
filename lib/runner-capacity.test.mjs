import assert from "node:assert/strict"
import { test } from "node:test"

import {
  capacityBadges,
  formatBytes,
  memoryState,
  percent,
  runnerCapacities,
} from "./runner-capacity.ts"

const GIB = 1024 ** 3
const memory = (over = {}) => ({
  assigned_bytes: 2 * GIB,
  total_bytes: 8 * GIB,
  available_bytes: 5 * GIB,
  measured_at: "2026-12-08T07:00:00Z",
  stale: false,
  reserve_bytes: GIB,
  budget_bytes: 7 * GIB,
  free_bytes: 5 * GIB,
  over: false,
  ...over,
})
const stale = {
  assigned_bytes: GIB,
  total_bytes: null,
  available_bytes: null,
  measured_at: null,
  stale: true,
  reserve_bytes: null,
  budget_bytes: null,
  free_bytes: null,
  over: false,
}
const disk = (low = false, volumes = 0) => ({
  measured_at: "2026-12-08T07:00:00Z",
  file_systems: [
    {
      path: "/var/lib/docker",
      total_bytes: 100 * GIB,
      available_bytes: low ? GIB / 2 : 60 * GIB,
      low,
    },
  ],
  volumes: Array.from({ length: volumes }, (_, i) => ({
    name: `v${i}`,
    used_bytes: (volumes - i) * GIB,
  })),
})

test("sizes read in binary units", () => {
  assert.equal(formatBytes(512), "512 B")
  assert.equal(formatBytes(64 * 1024 ** 2), "64 MiB")
  assert.equal(formatBytes(3.5 * GIB), "3.5 GiB")
  assert.equal(formatBytes(1536 * GIB), "1.5 TiB")
})

test("percent is capped and zero without a whole", () => {
  assert.equal(percent(2, 8), 25)
  assert.equal(percent(9, 8), 100)
  assert.equal(percent(1, null), 0)
  assert.equal(percent(1, 0), 0)
})

test("a runner without a fresh report is stale, over its budget is over", () => {
  assert.equal(memoryState(stale), "stale")
  assert.equal(memoryState(memory({ over: true, free_bytes: 0 })), "over")
  assert.equal(memoryState(memory()), "ok")
})

test("runners needing attention come first, other roles and silent runners are left out", () => {
  const nodes = [
    { id: "1", name: "a-runner", role: "runner", memory: memory() },
    {
      id: "2",
      name: "b-runner",
      role: "runner",
      memory: memory(),
      disk: disk(true, 5),
    },
    {
      id: "3",
      name: "c-runner",
      role: "runner",
      memory: memory({ over: true }),
    },
    { id: "4", name: "gw", role: "gateway" },
    { id: "5", name: "new-runner", role: "runner" },
  ]
  const list = runnerCapacities(nodes)
  assert.deepEqual(
    list.map((c) => c.node.name),
    ["b-runner", "c-runner", "a-runner"]
  )
  assert.equal(list[0].volumes.length, 3)
  assert.equal(list[0].moreVolumes, 2)
  assert.equal(list[2].memory.assigned_bytes, 2 * GIB)
})

test("row badges name memory over budget and low disk", () => {
  assert.deepEqual(
    capacityBadges({ memory: memory({ over: true }), disk: disk(true) }),
    ["memoryOver", "diskLow"]
  )
  assert.deepEqual(capacityBadges({ memory: stale }), [])
  assert.deepEqual(capacityBadges({}), [])
})
