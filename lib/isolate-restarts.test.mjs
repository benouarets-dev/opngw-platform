// node --test: isolate host restarts on the nodes page (opngw node view `isolate_restarts`).
import assert from "node:assert/strict"
import { test } from "node:test"

import { restartCount, runnerRestarts } from "./isolate-restarts.ts"

const r = (tenant, at, reason = "memory", count = 1) => ({
  tenant,
  at,
  reason,
  count,
})

test("restarts of all runners, newest first; other roles and runners without restarts add none", () => {
  const rows = runnerRestarts([
    {
      id: "1",
      name: "runner-1",
      role: "runner",
      isolate_restarts: [r("a", "2026-12-08T04:25:07.904Z")],
    },
    {
      id: "2",
      name: "runner-2",
      role: "runner",
      isolate_restarts: [r("b", "2026-12-08T05:00:00.000Z", "stalled", 3)],
    },
    { id: "3", name: "runner-3", role: "runner", isolate_restarts: [] },
    { id: "4", name: "runner-4", role: "runner" },
    { id: "5", name: "gw", role: "gateway" },
  ])
  assert.deepEqual(
    rows.map((x) => [x.node.name, x.restart.tenant, x.restart.count]),
    [
      ["runner-2", "b", 3],
      ["runner-1", "a", 1],
    ]
  )
})

test("a runner's badge sums the restarts of its tenants", () => {
  assert.equal(
    restartCount({
      isolate_restarts: [r("a", "x", "memory", 2), r("b", "y", "crashed", 1)],
    }),
    3
  )
  assert.equal(restartCount({ isolate_restarts: [] }), 0)
  assert.equal(restartCount({}), 0)
})
