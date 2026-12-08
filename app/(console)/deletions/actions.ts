"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { ApiError, control, errorMessage } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import type { FormState, StepUp } from "@/lib/types"

// Deleting tenants and organizations from the platform console, now or on a date
// (opngw ADR-0164 addendum).

/** What a deletion removes: one tenant or a whole organization. */
export type DeletionTarget = { tenant_id: string } | { organization_id: string }

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

/** Schedules the deletion of `target` at `at` (RFC 3339), suspended until then unless unticked. */
export async function scheduleDeletion(
  target: DeletionTarget,
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  try {
    await control("/platform/deletions", {
      method: "POST",
      body: {
        ...target,
        at: text(formData, "at"),
        suspend: text(formData, "suspend") !== "false",
      },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}

/** The state of an immediate deletion: an error, or the app confirmation it waits for. */
export interface DeleteNowState {
  error?: string
  /** The number to approve in the opngw app; the next request sends its challenge. */
  stepUp?: StepUp
  /** The request named an approval the app has not given yet: the same number is still open. */
  notApproved?: boolean
}

/**
 * Deletes `target` now: `confirm` is the typed name, `mfa_challenge` the approved app
 * confirmation of the previous answer. An organization leads back to the list of organizations.
 */
export async function deleteNow(
  target: DeletionTarget,
  _state: DeleteNowState,
  formData: FormData
): Promise<DeleteNowState> {
  const challenge = text(formData, "mfa_challenge")
  try {
    await control("/platform/deletions", {
      method: "POST",
      body: {
        ...target,
        now: true,
        confirm: text(formData, "confirm"),
        ...(challenge ? { mfa_challenge: challenge } : {}),
      },
    })
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.code === "mfa_confirmation_required" &&
      error.diagnostics?.step_up
    ) {
      return {
        stepUp: error.diagnostics.step_up as StepUp,
        notApproved: challenge !== "",
      }
    }
    // Denied or expired in the app: start over without the old number.
    if (error instanceof ApiError && error.code === "mfa_denied") {
      return { error: (await getT())("deletions.mfaDenied") }
    }
    if (error instanceof ApiError && error.code === "mfa_expired") {
      return { error: (await getT())("deletions.mfaExpired") }
    }
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  if ("organization_id" in target) redirect("/")
  return {}
}

/** Cancels a scheduled deletion; a running one answers 409. */
export async function cancelDeletion(
  id: string,
  _state: FormState
): Promise<FormState> {
  try {
    await control(`/platform/deletions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}
