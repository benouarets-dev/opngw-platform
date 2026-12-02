import { NativeSelect } from "@/components/native-select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/** Labelled text input with an optional hint (ui/field). */
export function TextField({
  name,
  label,
  info,
  hint,
  fieldClassName,
  ...props
}: {
  name: string
  label: React.ReactNode
  info?: React.ReactNode
  hint?: string
  /** Classes of the field container (`className` styles the input). */
  fieldClassName?: string
} & React.ComponentProps<typeof Input>) {
  // `id` defaults to the name; pass one when a page has two forms with the same field name.
  const id = props.id ?? name
  return (
    <Field className={cn("min-w-48 flex-1", fieldClassName)}>
      <div className="flex items-center gap-1.5">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {info}
      </div>
      <Input
        id={id}
        name={name}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      />
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
    </Field>
  )
}

/** Labelled multi-line input. */
export function TextAreaField({
  name,
  label,
  hint,
  ...props
}: {
  name: string
  label: React.ReactNode
  hint?: string
} & React.ComponentProps<typeof Textarea>) {
  const id = props.id ?? name
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        name={name}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      />
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
    </Field>
  )
}

/** Checkbox with label and optional hint; submits `on` under `name` when checked. */
export function CheckboxField({
  name,
  label,
  hint,
  id,
  defaultChecked,
  required,
  value,
}: {
  name: string
  label: React.ReactNode
  hint?: string
  id?: string
  defaultChecked?: boolean
  required?: boolean
  /** Submitted value (several checkboxes with one name, e.g. categories). */
  value?: string
}) {
  const fieldId = id ?? name
  return (
    <Field orientation="horizontal">
      <Checkbox
        id={fieldId}
        name={name}
        defaultChecked={defaultChecked}
        required={required}
        value={value}
      />
      <FieldContent>
        <FieldLabel htmlFor={fieldId} className="font-normal">
          {label}
        </FieldLabel>
        {hint && <FieldDescription>{hint}</FieldDescription>}
      </FieldContent>
    </Field>
  )
}

/** Labelled native select (ui/native-select); options are plain `<option>` elements. */
export function SelectField({
  name,
  label,
  info,
  hint,
  className,
  children,
  ...props
}: {
  name: string
  label: React.ReactNode
  info?: React.ReactNode
  hint?: string
} & React.ComponentProps<typeof NativeSelect>) {
  const id = props.id ?? name
  return (
    <Field className={cn("min-w-40 flex-1", className)}>
      <div className="flex items-center gap-1.5">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {info}
      </div>
      <NativeSelect
        id={id}
        name={name}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      >
        {children}
      </NativeSelect>
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
    </Field>
  )
}
