"use client"

import { CopyValue as BaseCopyValue } from "@/components/opngw/copy-button"
import { useI18n } from "@/lib/i18n/client"

/** @opngw/copy-button's value with a copy button, in the current language. */
export function CopyValue(props: React.ComponentProps<typeof BaseCopyValue>) {
  const { t } = useI18n()
  return (
    <BaseCopyValue
      label={t("common.copy")}
      copied={t("common.copied")}
      {...props}
    />
  )
}
