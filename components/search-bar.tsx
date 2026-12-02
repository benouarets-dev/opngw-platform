import { RotateCwIcon, SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

/**
 * Search field above a table (GET `?q=`, filtered on the server, works without JavaScript); the
 * button reloads the list.
 */
export function SearchBar({
  placeholder,
  value,
  reload,
}: {
  placeholder: string
  value?: string
  reload: string
}) {
  return (
    <form
      role="search"
      className="flex items-center gap-1 rounded-xl border bg-kumo-recessed p-1"
    >
      <div className="relative flex-1">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          name="q"
          defaultValue={value}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full pl-9"
        />
      </div>
      <Button type="submit" variant="ghost" size="icon" aria-label={reload}>
        <RotateCwIcon />
      </Button>
    </form>
  )
}
