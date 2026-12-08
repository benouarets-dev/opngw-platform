"use server"

import { redirect } from "next/navigation"

import { ApiError, control, errorMessage } from "@/lib/control"
import { getT } from "@/lib/i18n/server"
import type { StepUp } from "@/lib/types"

// Approving `opngw login --platform` in the platform console (opngw ADR-0089 addendum): the admin
// typed the code, sees the asking device, and confirms the approval in the opngw app.

/** The state of an approval: an error, or the app confirmation it waits for. */
export interface ApproveState {
  error?: string
  /** The number to approve in the opngw app; the next request sends its challenge. */
  stepUp?: StepUp
  /** The request named an approval the app has not given yet: the same number is still open. */
  notApproved?: boolean
}

const done = (code: string, outcome: "approved" | "denied") =>
  `/device?${new URLSearchParams({ code, done: outcome })}`

/** Approves the device login `code`, first asking for a confirmation in the opngw app. */
export async function approveDevice(
  code: string,
  _state: ApproveState,
  formData: FormData
): Promise<ApproveState> {
  const challenge = String(formData.get("mfa_challenge") ?? "").trim()
  try {
    await control(`/device/${encodeURIComponent(code)}/approve`, {
      method: "POST",
      body: challenge ? { mfa_challenge: challenge } : {},
    })
  } catch (error) {
    if (error instanceof ApiError) {
      if (
        error.code === "mfa_confirmation_required" &&
        error.diagnostics?.step_up
      ) {
        return {
          stepUp: error.diagnostics.step_up as StepUp,
          notApproved: challenge !== "",
        }
      }
      if (error.code === "mfa_denied") {
        return { error: (await getT())("device.mfaDenied") }
      }
      if (error.code === "mfa_expired") {
        return { error: (await getT())("device.mfaExpired") }
      }
    }
    return { error: errorMessage(error) }
  }
  redirect(done(code, "approved"))
}

/** Denies the device login `code`. */
export async function denyDevice(
  code: string,
  _state: ApproveState
): Promise<ApproveState> {
  try {
    await control(`/device/${encodeURIComponent(code)}/deny`, {
      method: "POST",
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  redirect(done(code, "denied"))
}
