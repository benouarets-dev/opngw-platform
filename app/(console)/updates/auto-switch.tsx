"use client"

import * as React from "react"
import { toast } from "sonner"

import type { Action } from "@/components/app/action-form"
import { Switch } from "@/components/ui/switch"
import { useI18n } from "@/lib/i18n/client"

/** Automatic updates on or off: a switch that saves on change (locked while updating). */
export function AutoSwitch({
  enabled,
  actions,
  disabled,
}: {
  enabled: boolean
  /** `setAuto` bound to on and off. */
  actions: { on: Action; off: Action }
  disabled?: boolean
}) {
  const { t } = useI18n()
  const [pending, start] = React.useTransition()
  const [checked, setChecked] = React.useState(enabled)
  return (
    <label className="flex items-center justify-between gap-4 text-sm">
      <span className="font-medium">{t("updates.auto")}</span>
      <span className="flex items-center gap-2 text-muted-foreground">
        {checked ? t("updates.autoOn") : t("updates.autoOff")}
        <Switch
          aria-label={t("updates.auto")}
          checked={checked}
          disabled={disabled || pending}
          onCheckedChange={(next) => {
            setChecked(next)
            start(async () => {
              const result = await actions[next ? "on" : "off"](
                {},
                new FormData()
              )
              if (result.error) {
                setChecked(!next)
                toast.error(result.error)
              } else {
                toast.success(t("updates.autoSaved"))
              }
            })
          }}
        />
      </span>
    </label>
  )
}
