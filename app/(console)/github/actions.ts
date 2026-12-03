"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { control, errorMessage } from "@/lib/control"
import { getMe } from "@/lib/session"
import type { FormState } from "@/lib/types"

async function requirePlatformAdmin(): Promise<FormState | undefined> {
  try {
    const me = await getMe()
    if (!me.user.platform_admin)
      return { error: "Platform administrator access required." }
  } catch (error) {
    return { error: errorMessage(error) }
  }
}

/** Exchanges the code GitHub returned for the app's credentials (sealed by opngw-control). */
export async function finishGitHubApp(
  code: string,
  _state: FormState
): Promise<FormState> {
  const denied = await requirePlatformAdmin()
  if (denied) return denied
  try {
    await control("/platform/github/conversion", {
      method: "POST",
      body: { code },
    })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/github")
  redirect("/github")
}

export async function deleteGitHubApp(_state: FormState): Promise<FormState> {
  const denied = await requirePlatformAdmin()
  if (denied) return denied
  try {
    await control("/platform/github", { method: "DELETE" })
  } catch (error) {
    return { error: errorMessage(error) }
  }
  revalidatePath("/github")
  return { ok: true }
}

/**
 * The app manifest for "Create on GitHub" and the "new app" page of the GitHub organization that
 * will own the app (ADR-0084), fetched when the form is sent; opngw-control checks the login.
 */
export async function githubManifest(
  organization: string
): Promise<{ url: string; manifest: string } | { error: string }> {
  const denied = await requirePlatformAdmin()
  if (denied) return { error: denied.error ?? "" }
  try {
    return await control<{ url: string; manifest: string }>(
      "/platform/github/manifest",
      { method: "POST", body: { organization } }
    )
  } catch (error) {
    return { error: errorMessage(error) }
  }
}
