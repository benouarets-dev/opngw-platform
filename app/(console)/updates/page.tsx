import {
  ArrowUpCircleIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
} from "lucide-react"
import type { Metadata } from "next"

import { ActionForm } from "@/components/action-form"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { DetailLayout, Panel, StatusPill, SummaryRow } from "@/components/panel"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import type { UpdateChannel, UpdateJob, Updates } from "@/lib/types"
import { cn } from "@/lib/utils"

import { checkNow, setChannel, startUpdate } from "./actions"

export const metadata: Metadata = { title: "Updates" }

const TONE: Record<UpdateJob["state"], "success" | "warning" | "danger"> = {
  pending: "warning",
  running: "warning",
  succeeded: "success",
  failed: "danger",
}

/**
 * Updates of the installation from the platform console (ADR-0079): the installed version, the
 * channel (final or beta), the newest release with its notes and the running or last update.
 * The updater container installs; this page only asks for a version.
 */
export default async function UpdatesPage() {
  const [t, locale, updates] = await Promise.all([
    getT(),
    getLocale(),
    load<Updates>("/platform/updates"),
  ])
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const header = (
    <PageHeader title={t("updates.title")} description={t("updates.hint")}>
      {updates.available && (
        <ActionForm
          action={checkNow}
          submit={
            <>
              <RefreshCwIcon aria-hidden />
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
  const { latest, job } = updates
  // Pending: written for the updater, which has not picked it up yet.
  const running = job?.state === "running" || job?.state === "pending"
  const channelName = t(`updates.channel.${updates.channel}`)

  return (
    <>
      {/* While an update runs the page follows it without JavaScript. */}
      {running && <meta httpEquiv="refresh" content="5" />}
      {header}
      {updates.error && (
        <Alert variant="destructive">
          <AlertDescription>
            {t("updates.githubError", { error: updates.error })}
          </AlertDescription>
        </Alert>
      )}
      <DetailLayout
        rail={
          <Panel title={t("updates.installation")}>
            <SummaryRow label={t("updates.current")}>
              <code className="text-xs">{updates.current}</code>
            </SummaryRow>
            <SummaryRow label={t("updates.channel")}>{channelName}</SummaryRow>
            {updates.checked_at && (
              <SummaryRow label={t("updates.checked")}>
                {date.format(new Date(updates.checked_at))}
              </SummaryRow>
            )}
            <div className="flex flex-col gap-3 border-t p-4">
              <ChannelSwitch
                current={updates.channel}
                label={t("updates.channel")}
                names={{
                  final: t("updates.channel.final"),
                  beta: t("updates.channel.beta"),
                }}
                disabled={running}
              />
              <p className="text-xs text-muted-foreground">
                {t("updates.channelHint")}
              </p>
            </div>
          </Panel>
        }
      >
        {job && (
          <Panel
            title={`${t("updates.job")} ${job.version}`}
            chip={
              <StatusPill tone={TONE[job.state]}>
                {t(`updates.state.${job.state}`)}
              </StatusPill>
            }
          >
            {job.started_at && (
              <SummaryRow label={t("updates.started")}>
                {date.format(new Date(job.started_at))}
              </SummaryRow>
            )}
            {job.finished_at && (
              <SummaryRow label={t("updates.finished")}>
                {date.format(new Date(job.finished_at))}
              </SummaryRow>
            )}
            {job.message && (
              <p
                className={cn(
                  "border-b px-4 py-2.5 text-sm",
                  job.state === "failed" && "text-destructive"
                )}
              >
                {job.message}
              </p>
            )}
            {running && (
              <p className="border-b px-4 py-2.5 text-sm text-muted-foreground">
                {t("updates.runningHint")}
              </p>
            )}
            {job.log && (
              <pre className="max-h-96 overflow-auto bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {job.log}
              </pre>
            )}
          </Panel>
        )}
        {latest && updates.update_available ? (
          <Panel
            title={t("updates.available")}
            chip={
              latest.prerelease ? (
                <Badge variant="warning">{t("updates.beta")}</Badge>
              ) : undefined
            }
          >
            <div className="flex flex-col gap-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="text-lg font-semibold">
                    {latest.name || latest.version}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {t("updates.published")}{" "}
                    {date.format(new Date(latest.published_at))}
                  </span>
                </div>
                {!running && (
                  <ActionForm
                    action={startUpdate.bind(null, latest.version)}
                    submit={t("updates.install", { version: latest.version })}
                    confirm={t("updates.installConfirm", {
                      version: latest.version,
                    })}
                  />
                )}
              </div>
              <Notes notes={latest.notes} empty={t("updates.noNotes")} />
            </div>
          </Panel>
        ) : (
          <EmptyState
            icon={ArrowUpCircleIcon}
            title={t("updates.upToDate")}
            description={t("updates.upToDateHint", {
              version: updates.current,
              channel: channelName,
            })}
          />
        )}
        {updates.releases.length > 0 && (
          <Panel title={t("updates.releases")}>
            <ul className="divide-y">
              {updates.releases.map((release) => (
                <li
                  key={release.version}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm"
                >
                  <code className="font-medium">{release.version}</code>
                  {release.prerelease && (
                    <Badge variant="warning">{t("updates.beta")}</Badge>
                  )}
                  {release.version === updates.current && (
                    <Badge variant="success">{t("updates.installed")}</Badge>
                  )}
                  <span className="ml-auto text-muted-foreground">
                    {date.format(new Date(release.published_at))}
                  </span>
                  <a
                    href={release.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t("updates.viewOnGitHub")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <ExternalLinkIcon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </DetailLayout>
    </>
  )
}

/** Final or beta, as a segmented control; each side is a form of its own. */
function ChannelSwitch({
  current,
  label,
  names,
  disabled,
}: {
  current: UpdateChannel
  label: string
  names: Record<UpdateChannel, string>
  disabled: boolean
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-9 w-fit items-center rounded-lg bg-kumo-recessed p-[3px] ring ring-kumo-hairline"
    >
      {(["final", "beta"] as const).map((channel) =>
        channel === current || disabled ? (
          <span
            key={channel}
            aria-current={channel === current ? "true" : undefined}
            className="inline-flex h-full items-center rounded-md px-2.5 text-sm font-medium text-muted-foreground aria-[current=true]:bg-kumo-base aria-[current=true]:text-foreground aria-[current=true]:shadow-sm aria-[current=true]:ring aria-[current=true]:ring-kumo-line"
          >
            {names[channel]}
          </span>
        ) : (
          <ActionForm
            key={channel}
            action={setChannel.bind(null, channel)}
            submit={names[channel]}
            success={false}
            variant="ghost"
            size="sm"
          />
        )
      )}
    </div>
  )
}

/** Release notes as written (Markdown kept as plain text, headings and lists stay readable). */
function Notes({ notes, empty }: { notes: string; empty: string }) {
  if (!notes.trim()) {
    return <p className="text-sm text-muted-foreground">{empty}</p>
  }
  return (
    <div className="max-h-[28rem] overflow-auto rounded-md border bg-muted/30 p-4 text-sm leading-relaxed whitespace-pre-wrap">
      {notes}
    </div>
  )
}
