import type { Metadata } from "next"
import Link from "next/link"

import { ActionForm } from "@/components/app/action-form"
import { SectionCard } from "@/components/app/section-card"
import { TextAreaField } from "@/components/page/fields"
import { PageHeader } from "@/components/opngw/page-header"
import { Badge } from "@/components/ui/badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { Organization, ReservedDomains } from "@/lib/types"

import { resetReservedDomains, saveReservedDomains } from "./actions"
import { ViolationsTable } from "./violations"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("reserved.title") }
}

/** The installation's own domains, which only platform organizations may claim (ADR-0113). */
export default async function ReservedDomainsPage() {
  await requirePlatformAdmin()
  const [t, locale, reserved, organizations] = await Promise.all([
    getT(),
    getLocale(),
    load<ReservedDomains>("/platform/reserved-domains"),
    load<Organization[]>("/organizations"),
  ])
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const list = (domains: string[]) =>
    domains.length > 0 ? (
      <span className="flex flex-wrap gap-1">
        {domains.map((d) => (
          <Badge key={d} variant="secondary" className="font-mono">
            {d}
          </Badge>
        ))}
      </span>
    ) : (
      <span className="text-muted-foreground">{t("reserved.none")}</span>
    )

  return (
    <>
      <PageHeader
        title={t("reserved.title")}
        description={t("reserved.hint")}
      />
      <SectionCard
        title={t("reserved.inForce")}
        description={
          reserved.customized
            ? t("reserved.customized")
            : t("reserved.usingDefaults")
        }
        action={
          reserved.customized && (
            <ActionForm
              action={resetReservedDomains}
              submit={t("reserved.useDefaults")}
              confirm={t("reserved.useDefaultsConfirm", {
                defaults: reserved.defaults.join(", ") || "–",
              })}
              variant="outline"
              size="sm"
            />
          )
        }
      >
        <dl className="grid gap-3 text-sm">
          <div className="grid gap-1">
            <dt className="text-muted-foreground">{t("reserved.inForce")}</dt>
            <dd>{list(reserved.suffixes)}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">{t("reserved.defaults")}</dt>
            <dd>{list(reserved.defaults)}</dd>
            <dd className="text-xs text-muted-foreground">
              {t("reserved.defaultsHint")}
            </dd>
          </div>
        </dl>
      </SectionCard>
      <ActionForm
        title={t("reserved.edit")}
        description={t("reserved.editHint")}
        action={saveReservedDomains}
        submit={t("common.save")}
      >
        <TextAreaField
          name="suffixes"
          label={t("reserved.domains")}
          defaultValue={reserved.suffixes.join("\n")}
          rows={5}
          spellCheck={false}
          className="font-mono text-sm"
        />
      </ActionForm>
      <SectionCard
        title={t("reserved.platformOrgs")}
        description={t("reserved.platformOrgsHint")}
      >
        {reserved.platform_organizations.length > 0 ? (
          <ul className="grid gap-2 text-sm">
            {reserved.platform_organizations.map((p) => (
              <li key={p.organization_id} className="flex items-center gap-2">
                <Link
                  href={`/organizations/${p.organization_id}`}
                  className="font-medium hover:underline"
                >
                  {organizations.find((o) => o.id === p.organization_id)
                    ?.name ?? p.organization_id}
                </Link>
                <span className="text-muted-foreground">
                  {t("orgDetail.marked", {
                    date: date.format(new Date(p.marked_at)),
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("reserved.noPlatformOrgs")}
          </p>
        )}
      </SectionCard>
      <SectionCard
        title={t("reserved.violations")}
        description={t("reserved.violationsHint")}
        flush
      >
        <ViolationsTable
          id="reserved-violations"
          t={t}
          violations={reserved.violations}
          organizations={organizations}
        />
      </SectionCard>
    </>
  )
}
