"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import type { FormState, UpdateChannel } from "@/lib/types"

// Server Actions of in-dashboard updates (ADR-0079).

async function run(call: () => Promise<unknown>): Promise<FormState> {
  try {
    await call()
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/updates")
  return { ok: true }
}

/** Chooses which releases are offered: final releases only, betas too, or dev builds too. */
export async function setChannel(channel: UpdateChannel, _state: FormState) {
  return run(() =>
    control("/platform/updates/channel", { method: "PUT", body: { channel } })
  )
}

/** Turns automatic updates with health checks and rollback on or off. */
export async function setAuto(enabled: boolean, _state: FormState) {
  return run(() =>
    control("/platform/updates/auto", { method: "PUT", body: { enabled } })
  )
}

/** Asks GitHub for releases now instead of the list cached for ten minutes. */
export async function checkNow(_state: FormState) {
  return run(() => control("/platform/updates/check", { method: "POST" }))
}

/** Asks the updater container to install a release. */
export async function startUpdate(version: string, _state: FormState) {
  return run(() =>
    control("/platform/updates", { method: "POST", body: { version } })
  )
}
