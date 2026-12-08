"use server"

import { revalidatePath } from "next/cache"

import { signOutEverywhere } from "@/app/actions"
import { control, errorMessage } from "@/lib/control"
import type { Ceremony, FormState } from "@/lib/types"

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

async function run(call: () => Promise<unknown>): Promise<FormState> {
  try {
    await call()
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function passkeyStart(formData: FormData) {
  try {
    const ceremony = await control<Ceremony>("/me/passkeys/start", {
      method: "POST",
      body: { name: text(formData, "name") },
    })
    return { ok: true as const, ceremony }
  } catch (error) {
    return { ok: false as const, error: errorMessage(error) }
  }
}

export async function passkeyFinish(ceremonyId: string, credential: unknown) {
  return run(() =>
    control("/me/passkeys/finish", {
      method: "POST",
      body: { ceremony_id: ceremonyId, credential },
    })
  )
}

export async function removePasskey(id: string, _state: FormState) {
  return run(() => control(`/me/passkeys/${id}`, { method: "DELETE" }))
}

export async function generateRecoveryCodes(
  _state: FormState
): Promise<FormState> {
  try {
    const { codes } = await control<{ codes: string[] }>("/me/recovery-codes", {
      method: "POST",
    })
    revalidatePath("/settings")
    return { ok: true, secret: codes.join("\n") }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

export async function revokeSession(id: string, _state: FormState) {
  return run(() => control(`/account/sessions/${id}`, { method: "DELETE" }))
}

/** Ends a platform login of the command line tool (`opngw login --platform`, ADR-0089). */
export async function revokeCliLogin(id: string, _state: FormState) {
  return run(() =>
    control(`/platform/cli-logins/${encodeURIComponent(id)}`, {
      method: "DELETE",
    })
  )
}

/** Ends every session of the person, this one included, and goes to the sign-in page. */
export async function endAllSessions(): Promise<FormState> {
  await signOutEverywhere()
  return {}
}

/** A pairing code of the opngw app's QR code, rendered as an SVG data URL (opngw ADR-0163 §2). */
export type Pairing =
  | { ok: true; id: string; url: string; qr: string; expiresAt: string }
  | { ok: false; error: string }

/** Connects the opngw app or Authenticator: a one-time pairing code as a QR code. */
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

/** Follows a pairing of the QR code; `null` when it cannot be read. */
export async function pairingStatus(id: string): Promise<PairingStatus | null> {
  try {
    return await control<PairingStatus>(
      `/me/app-pairings/${encodeURIComponent(id)}`
    )
  } catch {
    return null
  }
}

/** Removes a device of the person: its app session and push registration end. */
export async function removeDevice(id: string, _state: FormState) {
  return run(() =>
    control(`/me/app-devices/${encodeURIComponent(id)}`, { method: "DELETE" })
  )
}
