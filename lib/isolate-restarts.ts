import type { IsolateRestart, Node } from "./types"

/** Every runner's isolate host restarts with the runner, newest first. */
export function runnerRestarts(
  nodes: Pick<Node, "id" | "name" | "role" | "isolate_restarts">[]
): { node: { id: string; name: string }; restart: IsolateRestart }[] {
  return nodes
    .filter((n) => n.role === "runner")
    .flatMap((n) =>
      (n.isolate_restarts ?? []).map((restart) => ({
        node: { id: n.id, name: n.name },
        restart,
      }))
    )
    .sort((a, b) =>
      a.restart.at < b.restart.at ? 1 : a.restart.at > b.restart.at ? -1 : 0
    )
}

/** Restarts of one runner, summed over its tenants (the badge on its row). */
export function restartCount(node: Pick<Node, "isolate_restarts">): number {
  return (node.isolate_restarts ?? []).reduce((sum, r) => sum + r.count, 0)
}
