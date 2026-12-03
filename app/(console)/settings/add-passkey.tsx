"use client"

import { toast } from "sonner"

import { PasskeyForm } from "@/components/auth/passkey-form"
import { TextField } from "@/components/page/fields"
import { useI18n } from "@/lib/i18n/client"

import { passkeyFinish, passkeyStart } from "./actions"

/** Registers another passkey of this account under a label. */
export function AddPasskey() {
  const { t } = useI18n()
  return (
    <PasskeyForm
      mode="create"
      start={passkeyStart}
      finish={passkeyFinish}
      submit={t("settings.addPasskey")}
      className="sm:flex-row sm:items-end"
      onDone={(form) => {
        form.reset()
        toast.success(t("settings.passkeyAdded"))
      }}
    >
      <div className="flex-1">
        <TextField
          name="name"
          label={t("settings.passkeyName")}
          required
          maxLength={100}
          placeholder="MacBook"
        />
      </div>
    </PasskeyForm>
  )
}
