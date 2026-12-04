import type { Metadata } from "next"

import { DataTable } from "@/components/app/data-table"
import { Pager } from "@/components/app/pager"
import { RowActions } from "@/components/app/row-actions"
import { SectionCard } from "@/components/app/section-card"
import { SelectField } from "@/components/page/fields"
import { PageHeader } from "@/components/opngw/page-header"
import { StatusBadge, type Tone } from "@/components/opngw/status-badge"
import { load } from "@/lib/control"
import { getLocale, getT } from "@/lib/i18n/server"
import { PAGE_SIZE, pageOf } from "@/lib/paging"
import { requirePlatformAdmin } from "@/lib/session"
import type {
  BillingAccount,
  BillingPlan,
  BillingSettings,
  DunningState,
} from "@/lib/types"

import { assignPlan, settleInvoice } from "../actions"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("billing.accounts") }
}

const STATE_TONE: Record<DunningState, Tone> = {
  active: "success",
  grace: "warning",
  read_only: "danger",
  suspended: "danger",
}

interface Invoice {
  id: string
  number: string
  period: string
  currency: string
  total_cents: number
  status: "open" | "paid" | "failed" | "void"
  due_at: string
  paid_at: string | null
}

const INVOICE_TONE: Record<Invoice["status"], Tone> = {
  open: "info",
  paid: "success",
  failed: "danger",
  void: "neutral",
}

/**
 * Organizations with their plan, dunning state and the current period's usage (ADR-0110), paged in
 * the URL; `?invoices=<organization>` lists that organization's invoices (`?ipage=` pages them).
 */
export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; invoices?: string; ipage?: string }>
}) {
  await requirePlatformAdmin()
  const query = await searchParams
  const page = pageOf(query.page)
  const ipage = pageOf(query.ipage)
  const [t, locale, accounts, plans, settings] = await Promise.all([
    getT(),
    getLocale(),
    load<{ accounts: BillingAccount[]; total: number }>(
      `/platform/billing/accounts?offset=${(page - 1) * PAGE_SIZE}&limit=${PAGE_SIZE}`
    ),
    load<BillingPlan[]>("/platform/billing/plans"),
    load<BillingSettings>("/platform/billing"),
  ])
  const selected = accounts.accounts.find(
    (a) => a.organization_id === query.invoices
  )
  const invoices = query.invoices
    ? await load<{ invoices: Invoice[]; total: number }>(
        `/platform/billing/accounts/${query.invoices}/invoices?offset=${(ipage - 1) * PAGE_SIZE}&limit=${PAGE_SIZE}`
      )
    : null
  const number = new Intl.NumberFormat(locale, { notation: "compact" })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })
  const bytes = (n: number) =>
    new Intl.NumberFormat(locale, {
      notation: "compact",
      style: "unit",
      unit: "byte",
      unitDisplay: "narrow",
    }).format(n)
  const money = (cents: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(
      cents / 100
    )
  const assignable = plans.filter((p) => !p.archived)
  const defaultPlan = plans.find((p) => p.is_default)

  return (
    <>
      <PageHeader
        title={t("billing.accounts")}
        description={
          settings.enabled
            ? t("billing.accountsHint")
            : t("billing.accountsOff")
        }
      />
      <SectionCard title={t("billing.accounts")} flush>
        <DataTable
          bare
          id="billing-accounts"
          columns={[
            { id: "organization", header: t("billing.organization") },
            { id: "plan", header: t("billing.planColumn") },
            { id: "state", header: t("common.status") },
            { id: "requests", header: t("billing.requests") },
            { id: "bandwidth", header: t("billing.bandwidth") },
            { id: "payment", header: t("billing.paymentMethod") },
            { id: "actions", header: "" },
          ]}
          empty={t("billing.noAccounts")}
          rows={accounts.accounts.map((a) => ({
            id: a.organization_id,
            cells: {
              organization: (
                <span className="font-medium">{a.organization_name}</span>
              ),
              plan: a.plan
                ? a.plan_id
                  ? a.plan
                  : t("billing.defaultPlan", { name: a.plan })
                : "–",
              state: (
                <StatusBadge tone={STATE_TONE[a.state]}>
                  {t(`billing.state.${a.state}`)}
                </StatusBadge>
              ),
              requests: (
                <span className="tabular-nums">
                  {number.format(a.usage.requests)}
                </span>
              ),
              bandwidth: (
                <span className="tabular-nums">{bytes(a.usage.bytes_out)}</span>
              ),
              payment: a.payment_method_ready
                ? t("billing.paymentReady")
                : t("billing.paymentMissing"),
              actions: (
                <RowActions
                  actions={[
                    {
                      kind: "form",
                      label: t("billing.assignPlan"),
                      title: t("billing.assignPlanTitle", {
                        name: a.organization_name,
                      }),
                      submit: t("common.save"),
                      action: assignPlan.bind(null, a.organization_id),
                      fields: (
                        <SelectField
                          name="plan_id"
                          id={`plan-${a.organization_id}`}
                          label={t("billing.planColumn")}
                          defaultValue={a.plan_id ?? ""}
                          options={[
                            {
                              value: "",
                              label: defaultPlan
                                ? t("billing.defaultPlan", {
                                    name: defaultPlan.name,
                                  })
                                : t("billing.noPlanOption"),
                            },
                            ...assignable.map((p) => ({
                              value: p.id,
                              label: p.name,
                            })),
                          ]}
                        />
                      ),
                    },
                    {
                      kind: "link",
                      label: t("billing.invoices"),
                      href: `/billing/accounts?${new URLSearchParams({
                        ...(page > 1 ? { page: String(page) } : {}),
                        invoices: a.organization_id,
                      })}`,
                    },
                  ]}
                />
              ),
            },
          }))}
        />
      </SectionCard>
      <Pager
        page={page}
        total={accounts.total}
        params={{ invoices: query.invoices }}
      />
      {invoices && (
        <>
          <SectionCard
            title={t("billing.invoicesOf", {
              name: selected?.organization_name ?? "",
            })}
            description={t("billing.invoicesPlatformHint")}
            flush
          >
            <DataTable
              bare
              id="billing-invoices"
              columns={[
                { id: "number", header: t("billing.invoice.number") },
                { id: "period", header: t("billing.invoice.period") },
                { id: "total", header: t("billing.invoice.total") },
                { id: "status", header: t("common.status") },
                { id: "due", header: t("billing.invoice.due") },
                { id: "actions", header: "" },
              ]}
              empty={t("billing.noInvoices")}
              rows={invoices.invoices.map((inv) => ({
                id: inv.id,
                cells: {
                  number: (
                    <code className="font-mono text-xs">{inv.number}</code>
                  ),
                  period: inv.period,
                  total: (
                    <span className="tabular-nums">
                      {money(inv.total_cents, inv.currency)}
                    </span>
                  ),
                  status: (
                    <StatusBadge tone={INVOICE_TONE[inv.status]}>
                      {t(`billing.invoice.${inv.status}`)}
                    </StatusBadge>
                  ),
                  due: date.format(new Date(inv.paid_at ?? inv.due_at)),
                  actions: (inv.status === "open" ||
                    inv.status === "failed") && (
                    <RowActions
                      actions={[
                        {
                          label: t("billing.markPaid"),
                          action: settleInvoice.bind(null, inv.id, "paid"),
                          confirm: t("billing.markPaidConfirm", {
                            number: inv.number,
                          }),
                        },
                        {
                          label: t("billing.markVoid"),
                          action: settleInvoice.bind(null, inv.id, "void"),
                          confirm: t("billing.markVoidConfirm", {
                            number: inv.number,
                          }),
                          destructive: true,
                        },
                      ]}
                    />
                  ),
                },
              }))}
            />
          </SectionCard>
          <Pager
            page={ipage}
            total={invoices.total}
            name="ipage"
            params={{
              page: page > 1 ? String(page) : undefined,
              invoices: query.invoices,
            }}
          />
        </>
      )}
    </>
  )
}
