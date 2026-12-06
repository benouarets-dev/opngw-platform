import {
  AlertCircleIcon,
  ArrowUpCircleIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  RefreshCwIcon,
  Undo2Icon,
} from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/app/action-form"
import { Code } from "@/components/app/code"
import { EmptyState } from "@/components/opngw/empty-state"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge, type Tone } from "@/components/opngw/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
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
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { Release, UpdateJob, Updates } from "@/lib/types"

import { checkNow, setAuto, setChannel, startUpdate } from "./actions"
import { AutoSwitch } from "./auto-switch"
import { ChannelSwitch } from "./channel-switch"
import { ControlInstancesCard } from "./instances"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("updates.title") }
}

const TONE: Record<UpdateJob["state"], Tone> = {
  pending: "warning",
  running: "warning",
  succeeded: "success",
  failed: "danger",
  rolled_back: "danger",
}

/** Installs new versions of opngw through the updater container (ADR-0079). */
export default async function UpdatesPage() {
  await requirePlatformAdmin()
  const [t, locale, updates] = await Promise.all([
    getT(),
    getLocale(),
    load<Updates>("/platform/updates"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const format = (d: string) => dateTime.format(new Date(d))
  const header = (
    <PageHeader title={t("updates.title")} description={t("updates.hint")}>
      {updates.available && (
        <ActionForm
          action={checkNow}
          submit={
            <>
              <RefreshCwIcon data-icon="inline-start" />
              {t("updates.checkNow")}
            </>
          }
          pendingLabel={t("updates.checking")}
          success={t("updates.checkedNow")}
          variant="outline"
        />
      )}
    </PageHeader>
  )
  if (!updates.available) {
    return (
      <>
        {header}
        <EmptyState
          icon={ArrowUpCircleIcon}
          title={t("updates.notAvailable")}
          description={t("updates.notAvailableHint")}
        />
      </>
    )
  }

  const { job, latest } = updates
  const history = updates.history ?? []
  const running = job?.state === "running" || job?.state === "pending"
  const channelName = t(`updates.channel.${updates.channel}`)
  const minutes = Math.max(1, Math.round(updates.auto_interval_secs / 60))
  const releaseBadges = (release: Release) => (
    <>
      {release.prerelease && (
        <Badge variant="outline" className="text-warning">
          {/-dev\./.test(release.version)
            ? t("updates.dev")
            : t("updates.beta")}
        </Badge>
      )}
      {release.bad && (
        <StatusBadge tone="danger">{t("updates.bad")}</StatusBadge>
      )}
    </>
  )

  return (
    <>
      {/* Reloads every 5 s while an update runs, without JavaScript. */}
      {running && <meta httpEquiv="refresh" content="5" />}
      {header}
      {updates.error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>
            {t("updates.githubError", { error: updates.error })}
          </AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {job && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {t("updates.job")} {job.version}
                </CardTitle>
                <CardDescription className="flex flex-wrap gap-x-4 gap-y-1">
                  {job.started_at && (
                    <span>
                      {t("updates.started")}: {format(job.started_at)}
                    </span>
                  )}
                  {job.finished_at && (
                    <span>
                      {t("updates.finished")}: {format(job.finished_at)}
                    </span>
                  )}
                  {job.auto && <span>{t("updates.automatic")}</span>}
                </CardDescription>
                <CardAction>
                  <StatusBadge tone={TONE[job.state]} pulse={running}>
                    {t(`updates.state.${job.state}`)}
                  </StatusBadge>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {job.state === "rolled_back" && (
                  <Alert variant="destructive">
                    <Undo2Icon />
                    <AlertDescription>
                      {t("updates.rolledBackHint", {
                        previous: job.previous ?? "—",
                        version: job.version,
                      })}
                    </AlertDescription>
                  </Alert>
                )}
                {(job.previous || job.gate) && (
                  <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                    {job.previous && (
                      <>
                        <dt className="text-muted-foreground">
                          {t("updates.previous")}
                        </dt>
                        <dd>
                          <code className="font-mono text-xs">
                            {job.previous}
                          </code>
                        </dd>
                      </>
                    )}
                    {job.gate && (
                      <>
                        <dt className="text-muted-foreground">
                          {t("updates.gate")}
                        </dt>
                        <dd>{t(`updates.gate.${job.gate}`)}</dd>
                      </>
                    )}
                  </dl>
                )}
                {job.message && (
                  <p
                    className={
                      job.state === "failed" || job.state === "rolled_back"
                        ? "text-sm text-destructive"
                        : "text-sm"
                    }
                  >
                    {job.message}
                  </p>
                )}
                {running && (
                  <p className="text-sm text-muted-foreground">
                    {t("updates.runningHint")}
                  </p>
                )}
                {job.log && (
                  <Code
                    value={job.log}
                    title={t("updates.log")}
                    size="sm"
                    wrap
                    contentClassName="max-h-96"
                  />
                )}
              </CardContent>
            </Card>
          )}
          {latest && updates.update_available ? (
            <Card>
              <CardHeader>
                <CardDescription className="flex items-center gap-2">
                  {t("updates.available")}
                  {releaseBadges(latest)}
                </CardDescription>
                <CardTitle className="text-lg">
                  {latest.name || latest.version}
                </CardTitle>
                <CardDescription>
                  {t("updates.published")} {format(latest.published_at)}
                </CardDescription>
                {!running && (
                  <CardAction>
                    <ActionForm
                      action={startUpdate.bind(null, latest.version)}
                      submit={t("updates.install", {
                        version: latest.version,
                      })}
                      confirm={t("updates.installConfirm", {
                        version: latest.version,
                      })}
                    />
                  </CardAction>
                )}
              </CardHeader>
              <CardContent>
                <h3 className="mb-2 text-sm font-medium">
                  {t("updates.notes")}
                </h3>
                {latest.notes.trim() ? (
                  <pre className="max-h-[28rem] overflow-auto rounded-md border bg-muted/50 p-3 font-sans text-sm whitespace-pre-wrap">
                    {latest.notes}
                  </pre>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {t("updates.noNotes")}
                  </p>
                )}
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              icon={CheckCircle2Icon}
              title={t("updates.upToDate")}
              description={t("updates.upToDateHint", {
                version: updates.current,
                channel: channelName,
              })}
            />
          )}
          {updates.releases.length > 0 && (
            <Card className="gap-0 pb-0">
              <CardHeader className="border-b pb-4">
                <CardTitle>{t("updates.releases")}</CardTitle>
              </CardHeader>
              <ul className="divide-y">
                {updates.releases.map((release) => (
                  <li
                    key={release.version}
                    className="flex items-center gap-3 px-4 py-3 text-sm"
                  >
                    <code className="font-mono text-xs">{release.version}</code>
                    {releaseBadges(release)}
                    {release.version === updates.current && (
                      <StatusBadge tone="success">
                        {t("updates.installed")}
                      </StatusBadge>
                    )}
                    <span className="ml-auto text-muted-foreground tabular-nums">
                      {format(release.published_at)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      nativeButton={false}
                      aria-label={t("updates.viewOnGitHub")}
                      render={
                        <a
                          href={release.url}
                          target="_blank"
                          rel="noreferrer"
                        />
                      }
                    >
                      <ExternalLinkIcon />
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {history.length > 0 && (
            <Card className="gap-0 pb-0">
              <CardHeader className="border-b pb-4">
                <CardTitle>{t("updates.history")}</CardTitle>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">
                      {t("updates.history.version")}
                    </TableHead>
                    <TableHead>{t("updates.history.requestedBy")}</TableHead>
                    <TableHead>{t("updates.history.state")}</TableHead>
                    <TableHead>{t("updates.history.finished")}</TableHead>
                    <TableHead className="pr-4">
                      {t("updates.history.message")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="pl-4 font-mono text-xs">
                        {entry.previous && (
                          <span className="text-muted-foreground">
                            {entry.previous} →{" "}
                          </span>
                        )}
                        {entry.version}
                      </TableCell>
                      <TableCell>
                        {entry.auto
                          ? t("updates.automatic")
                          : entry.requested_by}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge tone={TONE[entry.state]}>
                            {t(`updates.state.${entry.state}`)}
                          </StatusBadge>
                          {entry.gate && (
                            <span className="text-xs text-muted-foreground">
                              {t("updates.gate")}:{" "}
                              {t(`updates.gate.${entry.gate}`)}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {entry.finished_at ? format(entry.finished_at) : "—"}
                      </TableCell>
                      <TableCell className="max-w-80 pr-4 text-sm whitespace-normal">
                        {entry.message ?? ""}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </div>
        <Card>
          <CardHeader>
            <CardTitle>{t("updates.installation")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">
                  {t("updates.current")}
                </dt>
                <dd>
                  <code className="font-mono text-xs">{updates.current}</code>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">
                  {t("updates.channel")}
                </dt>
                <dd>{channelName}</dd>
              </div>
              {updates.checked_at && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {t("updates.checked")}
                  </dt>
                  <dd className="tabular-nums">{format(updates.checked_at)}</dd>
                </div>
              )}
            </dl>
          </CardContent>
          <CardFooter className="flex-col items-stretch gap-2 border-t bg-muted/30">
            <ChannelSwitch
              channel={updates.channel}
              disabled={running}
              actions={{
                final: setChannel.bind(null, "final"),
                beta: setChannel.bind(null, "beta"),
                dev: setChannel.bind(null, "dev"),
              }}
            />
            <p className="text-xs text-muted-foreground">
              {t("updates.channelHint")}
            </p>
            <div className="mt-2 flex flex-col gap-2 border-t pt-4">
              <AutoSwitch
                enabled={updates.auto}
                disabled={running}
                actions={{
                  on: setAuto.bind(null, true),
                  off: setAuto.bind(null, false),
                }}
              />
              <p className="text-xs text-muted-foreground">
                {t("updates.autoHint", { minutes })}
              </p>
            </div>
          </CardFooter>
        </Card>
      </div>
      <ControlInstancesCard />
    </>
  )
}
