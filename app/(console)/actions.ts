"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { ApiError, control, errorMessage } from "@/lib/control"
import type { DeletionBlocker, FormState } from "@/lib/types"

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

export async function createOrganization(
  _state: FormState,
  formData: FormData
) {
  return run(() =>
    control("/organizations", {
      method: "POST",
      body: { name: text(formData, "name"), slug: text(formData, "slug") },
    })
  )
}

export async function createTenant(
  org: string,
  _state: FormState,
  formData: FormData
) {
  return run(() =>
    control(`/organizations/${org}/tenants`, {
      method: "POST",
      body: { name: text(formData, "name"), slug: text(formData, "slug") },
    })
  )
}

/** The result of deleting an organization: an error, with the current blockers on a 409. */
export interface DeleteOrganizationState {
  error?: string
  blockers?: DeletionBlocker[]
}

/**
 * Deletes an organization as platform admin: `confirm` is the typed slug, `cascade` also removes
 * all its resources. Leads back to the list of organizations.
 */
export async function deleteOrganization(
  org: string,
  _state: DeleteOrganizationState,
  formData: FormData
): Promise<DeleteOrganizationState> {
  try {
    await control(`/organizations/${encodeURIComponent(org)}`, {
      method: "DELETE",
      body: {
        confirm: text(formData, "confirm"),
        cascade: text(formData, "cascade") === "true",
      },
    })
  } catch (error) {
    const blockers =
      error instanceof ApiError && Array.isArray(error.diagnostics?.blockers)
        ? (error.diagnostics.blockers as DeletionBlocker[])
        : undefined
    return { error: errorMessage(error), blockers }
  }
  revalidatePath("/", "layout")
  redirect("/")
}
