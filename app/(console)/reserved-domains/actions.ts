"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import { getMe } from "@/lib/session"
import type { FormState } from "@/lib/types"

// Server Actions of reserved domains and platform organizations (ADR-0113). The control plane
// validates and audits every change.

async function run(call: () => Promise<unknown>): Promise<FormState> {
  try {
    const me = await getMe()
    if (!me.user.platform_admin)
      return { error: "Platform administrator access required." }
    await call()
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}

/** Stores the reserved domains: one per line; an empty list reserves nothing. */
export async function saveReservedDomains(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  const suffixes = String(formData.get("suffixes") ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return run(() =>
    control("/platform/reserved-domains", {
      method: "PUT",
      body: { suffixes },
    })
  )
}

/** Goes back to the domains derived from the configuration. */
export async function resetReservedDomains(
  _state: FormState
): Promise<FormState> {
  return run(() =>
    control("/platform/reserved-domains", {
      method: "PUT",
      body: { suffixes: null },
    })
  )
}

/** Marks an organization as platform organization (it may use reserved domains), or unmarks it. */
export async function setPlatformOrganization(
  organization: string,
  platform: boolean,
  _state: FormState
): Promise<FormState> {
  return run(() =>
    control(`/platform/organizations/${organization}/platform`, {
      method: "PUT",
      body: { platform },
    })
  )
}
