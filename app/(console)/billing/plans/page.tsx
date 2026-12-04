import type { Metadata } from "next"
import Link from "next/link"

import { ActionForm } from "@/components/app/action-form"
import { DataTable } from "@/components/app/data-table"
import { RowActions } from "@/components/app/row-actions"
import { SectionCard } from "@/components/app/section-card"
import {
  CheckboxField,
  TextAreaField,
  TextField,
} from "@/components/page/fields"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge } from "@/components/opngw/status-badge"
import { Button } from "@/components/ui/button"
import { load } from "@/lib/control"
import type { Translate } from "@/lib/i18n"
import { getLocale, getT } from "@/lib/i18n/server"
import { requirePlatformAdmin } from "@/lib/session"
import type { BillingPlan, BillingSettings } from "@/lib/types"

import { createPlan, deletePlan, updatePlan } from "../actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("billing.plans") }
}

const GB = 1_000_000_000

/** The plan form's fields, prefilled with `plan` when editing. */
function PlanFields({
  t,
  plan,
  currency,
}: {
  t: Translate
  plan?: BillingPlan
  currency: string
}) {
  const amount = (cents?: number) =>
    cents === undefined ? undefined : (cents / 100).toFixed(2)
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label={t("billing.plan.name")}
          defaultValue={plan?.name}
          required
          maxLength={80}
        />
        <TextField
          name="price"
          type="number"
          step="0.01"
          min={0}
          label={t("billing.plan.price", { currency })}
          defaultValue={amount(plan?.price_cents) ?? "0.00"}
          required
        />
      </div>
      <TextAreaField
        name="description"
        label={t("billing.plan.description")}
        defaultValue={plan?.description}
        maxLength={500}
        rows={2}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="included_requests"
          type="number"
          min={0}
          label={t("billing.plan.includedRequests")}
          description={t("billing.plan.includedHint")}
          defaultValue={plan?.included_requests ?? undefined}
        />
        <TextField
          name="request_overage"
          type="number"
          step="0.01"
          min={0}
          label={t("billing.plan.requestOverage", { currency })}
          defaultValue={amount(plan?.request_overage_cents_per_million)}
        />
        <TextField
          name="included_bandwidth_gb"
          type="number"
          step="any"
          min={0}
          label={t("billing.plan.includedBandwidth")}
          description={t("billing.plan.includedHint")}
          defaultValue={
            plan?.included_bandwidth_bytes == null
              ? undefined
              : plan.included_bandwidth_bytes / GB
          }
        />
        <TextField
          name="bandwidth_overage"
          type="number"
          step="0.01"
          min={0}
          label={t("billing.plan.bandwidthOverage", { currency })}
          defaultValue={amount(plan?.bandwidth_overage_cents_per_gb)}
        />
        <TextField
          name="max_routes"
          type="number"
          min={0}
          label={t("billing.plan.maxRoutes")}
          description={t("billing.plan.limitHint")}
          defaultValue={plan?.max_routes ?? undefined}
        />
        <TextField
          name="max_nodes"
          type="number"
          min={0}
          label={t("billing.plan.maxNodes")}
          description={t("billing.plan.nodesHint")}
          defaultValue={plan?.max_nodes ?? undefined}
        />
      </div>
      <CheckboxField
        name="is_default"
        label={t("billing.plan.default")}
        description={t("billing.plan.defaultHint")}
        defaultChecked={plan?.is_default}
      />
      {plan && (
        <CheckboxField
          name="archived"
          label={t("billing.plan.archived")}
          description={t("billing.plan.archivedHint")}
          defaultChecked={plan.archived}
        />
      )}
    </>
  )
}

/**
 * Plans of the installation (ADR-0110): monthly price, included requests and bandwidth with
 * overage prices, route and node limits. `?edit=<id>` opens a plan in the form.
 */
export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>
}) {
  await requirePlatformAdmin()
  const [t, locale, query, plans, settings] = await Promise.all([
    getT(),
    getLocale(),
    searchParams,
    load<BillingPlan[]>("/platform/billing/plans"),
    load<BillingSettings>("/platform/billing"),
  ])
  const currency = settings.currency
  const money = (cents: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(
      cents / 100
    )
  const number = new Intl.NumberFormat(locale, { notation: "compact" })
  const editing = plans.find((p) => p.id === query.edit)
  const limit = (value: number | null, none: string) =>
    value === null ? none : number.format(value)

  return (
    <>
      <PageHeader
        title={t("billing.plans")}
        description={t("billing.plansHint")}
      />
      <SectionCard title={t("billing.plans")} flush>
        <DataTable
          bare
          id="billing-plans"
          columns={[
            { id: "name", header: t("billing.plan.name") },
            { id: "price", header: t("billing.plan.priceShort") },
            { id: "requests", header: t("billing.plan.requestsShort") },
            { id: "bandwidth", header: t("billing.plan.bandwidthShort") },
            { id: "routes", header: t("billing.plan.routesShort") },
            { id: "organizations", header: t("billing.plan.organizations") },
            { id: "actions", header: "" },
          ]}
          empty={t("billing.noPlans")}
          rows={plans.map((plan) => ({
            id: plan.id,
            cells: {
              name: (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{plan.name}</span>
                  {plan.is_default && (
                    <StatusBadge tone="info">
                      {t("billing.plan.default")}
                    </StatusBadge>
                  )}
                  {plan.archived && (
                    <StatusBadge tone="neutral">
                      {t("billing.plan.archived")}
                    </StatusBadge>
                  )}
                </span>
              ),
              price: (
                <span className="tabular-nums">{money(plan.price_cents)}</span>
              ),
              requests: limit(plan.included_requests, "–"),
              bandwidth:
                plan.included_bandwidth_bytes === null
                  ? "–"
                  : `${number.format(plan.included_bandwidth_bytes / GB)} GB`,
              routes: limit(plan.max_routes, "∞"),
              organizations: (
                <span className="tabular-nums">{plan.organizations}</span>
              ),
              actions: (
                <RowActions
                  actions={[
                    {
                      kind: "link",
                      label: t("common.edit"),
                      href: `/billing/plans?edit=${plan.id}`,
                    },
                    ...(plan.organizations === 0
                      ? [
                          {
                            label: t("common.delete"),
                            action: deletePlan.bind(null, plan.id),
                            confirm: t("billing.plan.deleteConfirm", {
                              name: plan.name,
                            }),
                            destructive: true,
                          },
                        ]
                      : []),
                  ]}
                />
              ),
            },
          }))}
        />
      </SectionCard>
      {editing ? (
        <ActionForm
          key={editing.id}
          title={t("billing.editPlan", { name: editing.name })}
          action={updatePlan.bind(null, editing.id)}
          submit={t("common.save")}
          hint={
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<Link href="/billing/plans" />}
            >
              {t("common.cancel")}
            </Button>
          }
        >
          <PlanFields t={t} plan={editing} currency={currency} />
        </ActionForm>
      ) : (
        <ActionForm
          title={t("billing.newPlan")}
          description={t("billing.newPlanHint")}
          action={createPlan}
          submit={t("billing.createPlan")}
        >
          <PlanFields t={t} currency={currency} />
        </ActionForm>
      )}
    </>
  )
}
