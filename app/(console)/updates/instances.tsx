import { ServerIcon } from "lucide-react"

import { StatusBadge } from "@/components/opngw/status-badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError, control } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"

type ControlInstances = {
  instances: {
    id: string
    name: string
    started_at: string
    last_seen: string
    version: string
    runs_jobs: boolean
    nodes: number
  }[]
  jobs_generation: number | null
}

/** Control plane instances on one database and the one running the background jobs (ADR-0151, ADR-0153). */
export async function ControlInstancesCard() {
  let data: ControlInstances
  try {
    data = await control<ControlInstances>("/platform/control-instances")
  } catch (error) {
    // A control plane without the endpoint (older version): no card.
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ServerIcon className="size-4 text-muted-foreground" />
          {t("instances.title")}
        </CardTitle>
        <CardDescription>{t("instances.hint")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("instances.name")}</TableHead>
              <TableHead>{t("instances.version")}</TableHead>
              <TableHead>{t("instances.started")}</TableHead>
              <TableHead className="text-right">
                {t("instances.nodes")}
              </TableHead>
              <TableHead>{t("instances.jobs")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.instances.map((instance) => (
              <TableRow key={instance.id}>
                <TableCell className="font-medium">{instance.name}</TableCell>
                <TableCell className="tabular-nums">
                  {instance.version}
                </TableCell>
                <TableCell className="tabular-nums">
                  {dateTime.format(new Date(instance.started_at))}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {instance.nodes}
                </TableCell>
                <TableCell>
                  {instance.runs_jobs ? (
                    <StatusBadge tone="success">
                      {t("instances.runsJobs")}
                    </StatusBadge>
                  ) : (
                    <span className="text-muted-foreground">
                      {t("instances.standby")}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
