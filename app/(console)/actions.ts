"use server"

import { revalidatePath } from "next/cache"

import { control, errorMessage } from "@/lib/control"
import type { FormState } from "@/lib/types"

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
