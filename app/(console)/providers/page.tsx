import { CloudIcon, PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { EmptyState } from "@/components/page/empty-state"
import { PageHeader } from "@/components/page/page-header"
import { StatusBadge } from "@/components/page/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"

import { providerOf } from "./catalog"
import type { InfrastructureProvider, PlatformSecret } from "./types"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("providers.title") }
}

/** Infrastructure connections of the installation; each card opens the provider's settings. */
export default async function ProvidersPage() {
  await requirePlatformAdmin()
  const [t, locale, providers, secrets] = await Promise.all([
    getT(),
    getLocale(),
    load<InfrastructureProvider[]>("/platform/infrastructure/providers"),
    load<PlatformSecret[]>("/platform/secrets"),
  ])
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  })
  const add = (
    <Button nativeButton={false} render={<Link href="/providers/new" />}>
      <PlusIcon data-icon="inline-start" />
      {t("providers.create")}
    </Button>
  )
  return (
    <>
      <PageHeader
        title={t("providers.title")}
        description={t("providers.hint")}
      >
        {providers.length > 0 && add}
      </PageHeader>
      {providers.length === 0 ? (
        <EmptyState
          icon={CloudIcon}
          title={t("providers.empty")}
          description={t("providers.createHint")}
        >
          {add}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {providers.map((provider) => {
            const kind = providerOf(provider.kind)
            const secret = secrets.find(
              (s) => s.id === provider.credentials_secret_id
            )
            return (
              <li key={provider.id} className="min-w-0">
                <Link
                  href={`/providers/${provider.id}`}
                  className="group/resource block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Card className="h-full gap-3 px-4 transition-shadow group-hover/resource:shadow-sm group-hover/resource:ring-foreground/25">
                    <div className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
                        {/* eslint-disable-next-line @next/next/no-img-element -- local provider mark */}
                        <img
                          src={kind.logo}
                          alt=""
                          width={20}
                          height={20}
                          className="size-5 object-contain"
                        />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium">
                            {provider.name}
                          </span>
                          {provider.has_credentials && (
                            <StatusBadge tone="success">
                              {t("secrets.stored")}
                            </StatusBadge>
                          )}
                        </div>
                        <span className="truncate text-muted-foreground">
                          {t(kind.label)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className="font-normal">
                        {provider.kind === "docker" &&
                        !provider.credentials_secret_id
                          ? t("providers.dockerNoSecret")
                          : `${t("providers.secret")}: ${secret?.name ?? t("providers.noCredentials")}`}
                      </Badge>
                    </div>
                    <div className="mt-auto border-t pt-3 text-xs text-muted-foreground">
                      {t("providers.updated")}:{" "}
                      {dateTime.format(new Date(provider.updated_at))}
                    </div>
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
