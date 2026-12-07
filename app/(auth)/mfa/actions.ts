"use server"

import { redirect } from "next/navigation"

import { ApiError, control, errorMessage } from "@/lib/control"

/** Sends a new sign-in request to the person's apps (opngw ADR-0163 §5). */
export async function requestChallenge(next: string | null) {
  let error: string | null = null
  try {
    await control("/auth/mfa/challenge", { method: "POST" })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/login")
    error = e instanceof ApiError ? e.code : "error"
  }
  const query = new URLSearchParams()
  if (next) query.set("next", next)
  if (error) query.set("error", error)
  const suffix = query.toString()
  redirect(suffix ? `/mfa?${suffix}` : "/mfa")
}

/** A pairing code of the opngw app's QR code, rendered as an SVG data URL (opngw ADR-0163 §2). */
export type Pairing =
  | { ok: true; id: string; url: string; qr: string; expiresAt: string }
  | { ok: false; error: string }

/** Connects the opngw app while enrolling: a one-time pairing code as a QR code. */
export async function createPairing(
  client: "app" | "authenticator"
): Promise<Pairing> {
  try {
    const answer = await control<{
      id: string
      url: string
      expires_at: string
    }>("/me/app-pairings", { method: "POST", body: { client } })
    const { toString } = await import("qrcode")
    const svg = await toString(answer.url, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
    })
    return {
      ok: true,
      id: answer.id,
      url: answer.url,
      qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
      expiresAt: answer.expires_at,
    }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

/** Where a pairing stands after the scan (opngw ADR-0163 addendum "confirmed pairing"). */
export interface PairingStatus {
  status: "waiting" | "scanned" | "active" | "rejected" | "expired"
  number: number | null
  device_name: string | null
  expires_at: string
}

/** Follows the enrolling pairing; `null` when it cannot be read. */
export async function pairingStatus(id: string): Promise<PairingStatus | null> {
  try {
    return await control<PairingStatus>(
      `/me/app-pairings/${encodeURIComponent(id)}`
    )
  } catch {
    return null
  }
}

/** The same-device links of a waiting challenge (opngw ADR-0163 addendum "Same-device approval"). */
export interface HandoffLinks {
  /** `opngw://approve?…` for the opngw app. */
  app: string
  /** `opngw-auth://approve?…` for Authenticator. */
  authenticator: string
}

/**
 * A fresh one-time handoff link for the session's pending challenge; each call replaces the
 * previous code. `null` once the challenge is no longer pending.
 */
export async function handoffLinks(
  challenge: string
): Promise<HandoffLinks | null> {
  if (!/^[0-9a-f-]{36}$/i.test(challenge)) return null
  try {
    const answer = await control<{ url: string; app_url: string }>(
      `/auth/mfa/challenges/${challenge}/handoff`,
      { method: "POST" }
    )
    return { app: answer.app_url, authenticator: answer.url }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/login")
    return null
  }
}
