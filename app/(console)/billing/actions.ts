"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { control, errorMessage } from "@/lib/control"
import { getMe } from "@/lib/session"
import type { FormState } from "@/lib/types"

// Server Actions of the installation's billing (ADR-0110). The control plane validates and
// authorizes every change; provider credentials go to it once and are sealed there.

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

/** A whole number, or `null` for an empty field. */
const optional = (formData: FormData, name: string) => {
  const value = text(formData, name)
  return value === "" ? null : Number(value)
}

/** An amount in the currency's main unit (e.g. "29.00") as cents. */
const cents = (formData: FormData, name: string) => {
  const value = text(formData, name).replace(",", ".")
  return value === "" ? 0 : Math.round(Number(value) * 100)
}

const GB = 1_000_000_000

async function run(call: () => Promise<unknown>): Promise<FormState> {
  try {
    const me = await getMe()
    if (!me.user.platform_admin)
      return { error: "Platform administrator access required." }
    await call()
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/billing", "layout")
  return { ok: true }
}

/** Switches billing on or off and sets currency and dunning periods. */
export async function saveBillingSettings(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  return run(() =>
    control("/platform/billing", {
      method: "PUT",
      body: {
        enabled: formData.get("enabled") === "on",
        currency: text(formData, "currency"),
        due_days: Number(text(formData, "due_days")),
        grace_days: Number(text(formData, "grace_days")),
        read_only_days: Number(text(formData, "read_only_days")),
      },
    })
  )
}

/** Stores the payment provider's credentials (sealed by the control plane). */
export async function saveProvider(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  return run(() =>
    control("/platform/billing/provider", {
      method: "PUT",
      body: {
        provider: text(formData, "provider"),
        api_key: text(formData, "api_key"),
        webhook_secret: text(formData, "webhook_secret") || null,
      },
    })
  )
}

/** Removes the payment provider. */
export async function removeProvider(_state: FormState): Promise<FormState> {
  return run(() => control("/platform/billing/provider", { method: "DELETE" }))
}

function planBody(formData: FormData) {
  const bandwidth = optional(formData, "included_bandwidth_gb")
  return {
    name: text(formData, "name"),
    description: text(formData, "description"),
    price_cents: cents(formData, "price"),
    included_requests: optional(formData, "included_requests"),
    included_bandwidth_bytes:
      bandwidth === null ? null : Math.round(bandwidth * GB),
    max_routes: optional(formData, "max_routes"),
    max_nodes: optional(formData, "max_nodes"),
    request_overage_cents_per_million: cents(formData, "request_overage"),
    bandwidth_overage_cents_per_gb: cents(formData, "bandwidth_overage"),
    is_default: formData.get("is_default") === "on",
    archived: formData.get("archived") === "on",
  }
}

/** Creates a plan. */
export async function createPlan(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  return run(() =>
    control("/platform/billing/plans", {
      method: "POST",
      body: planBody(formData),
    })
  )
}

/** Changes a plan and goes back to the list. */
export async function updatePlan(
  id: string,
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const state = await run(() =>
    control(`/platform/billing/plans/${id}`, {
      method: "PUT",
      body: planBody(formData),
    })
  )
  if (state.ok) redirect("/billing/plans")
  return state
}

/** Deletes a plan no organization has. */
export async function deletePlan(
  id: string,
  _state: FormState
): Promise<FormState> {
  return run(() =>
    control(`/platform/billing/plans/${id}`, { method: "DELETE" })
  )
}

/** Assigns a plan to an organization (empty: the default plan). */
export async function assignPlan(
  organization: string,
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  return run(() =>
    control(`/platform/billing/accounts/${organization}`, {
      method: "PUT",
      body: { plan_id: text(formData, "plan_id") || null },
    })
  )
}

/** Marks an invoice paid (outside the provider) or void. */
export async function settleInvoice(
  id: string,
  status: "paid" | "void",
  _state: FormState
): Promise<FormState> {
  return run(() =>
    control(`/platform/billing/invoices/${id}`, {
      method: "PUT",
      body: { status },
    })
  )
}
