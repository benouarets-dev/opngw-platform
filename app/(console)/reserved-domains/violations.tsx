import { DataTable } from "@/components/app/data-table"
import { Badge } from "@/components/ui/badge"
import type { Translate } from "@/lib/i18n"
import type { Organization, Violation } from "@/lib/types"

/** Hosts claimed under reserved domains by organizations that are no platform organizations. */
export function ViolationsTable({
  id,
  t,
  violations,
  organizations,
}: {
  id: string
  t: Translate
  violations: Violation[]
  /** Names for the organization column; without it the column is left out. */
  organizations?: Organization[]
}) {
  const name = (org: string) =>
    organizations?.find((o) => o.id === org)?.name ?? org
  return (
    <DataTable
      bare
      id={id}
      columns={[
        ...(organizations
          ? [{ id: "organization", header: t("reserved.organization") }]
          : []),
        { id: "tenant", header: t("reserved.tenant") },
        { id: "kind", header: t("reserved.kind") },
        { id: "host", header: t("reserved.host") },
        { id: "suffix", header: t("reserved.suffix") },
      ]}
      empty={t("reserved.noViolations")}
      rows={violations.map((v, i) => ({
        id: `${v.kind}-${v.id}-${v.host}-${i}`,
        cells: {
          organization: (
            <span className="font-medium">{name(v.organization_id)}</span>
          ),
          tenant: v.tenant_id ? (
            <code className="font-mono text-xs text-muted-foreground">
              {v.tenant_id}
            </code>
          ) : (
            <span className="text-muted-foreground">–</span>
          ),
          kind: <Badge variant="outline">{t(`reserved.kind.${v.kind}`)}</Badge>,
          host: <code className="font-mono text-xs">{v.host}</code>,
          suffix: <code className="font-mono text-xs">{v.suffix}</code>,
        },
      }))}
    />
  )
}
