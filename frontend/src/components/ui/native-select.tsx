import * as React from "react"
import { cn } from "cn"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const EMPTY_VALUE_SENTINEL = "__cafepos_empty__"

type ParsedOption = {
  value: string
  label: React.ReactNode
  disabled?: boolean
}

type ParsedGroup = {
  label?: React.ReactNode
  options: ParsedOption[]
}

function toInternalValue(val: string | number | readonly string[] | undefined): string {
  if (val === undefined || val === null) return ""
  const str = Array.isArray(val) ? String(val[0] ?? "") : String(val)
  return str === "" ? EMPTY_VALUE_SENTINEL : str
}

function toExternalValue(val: string): string {
  return val === EMPTY_VALUE_SENTINEL ? "" : val
}

function parseSelectChildren(children: React.ReactNode): {
  groups: ParsedGroup[]
  flatOptions: ParsedOption[]
} {
  const groups: ParsedGroup[] = []
  const flatOptions: ParsedOption[] = []
  let ungrouped: ParsedOption[] = []

  const flushUngrouped = () => {
    if (ungrouped.length > 0) {
      groups.push({ options: ungrouped })
      ungrouped = []
    }
  }

  const visit = (node: React.ReactNode) => {
    React.Children.forEach(node, (child) => {
      if (!React.isValidElement(child)) return

      if (child.type === React.Fragment) {
        visit((child.props as { children?: React.ReactNode }).children)
        return
      }

      const props = child.props as {
        value?: string | number
        label?: React.ReactNode
        disabled?: boolean
        children?: React.ReactNode
      }

      if (child.type === NativeSelectOptGroup || child.type === "optgroup") {
        flushUngrouped()
        const groupOptions: ParsedOption[] = []
        React.Children.forEach(props.children, (optChild) => {
          if (!React.isValidElement(optChild)) return
          const optProps = optChild.props as {
            value?: string | number
            disabled?: boolean
            children?: React.ReactNode
          }
          const rawVal = optProps.value !== undefined ? String(optProps.value) : ""
          const parsed: ParsedOption = {
            value: rawVal,
            label: optProps.children ?? rawVal,
            disabled: optProps.disabled,
          }
          groupOptions.push(parsed)
          flatOptions.push(parsed)
        })
        groups.push({ label: props.label, options: groupOptions })
        return
      }

      if (child.type === NativeSelectOption || child.type === "option") {
        const rawVal = props.value !== undefined ? String(props.value) : ""
        const parsed: ParsedOption = {
          value: rawVal,
          label: props.children ?? rawVal,
          disabled: props.disabled,
        }
        ungrouped.push(parsed)
        flatOptions.push(parsed)
      }
    })
  }

  visit(children)
  flushUngrouped()
  return { groups, flatOptions }
}

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default"
}

function NativeSelect({
  className,
  size = "default",
  children,
  value,
  defaultValue,
  onChange,
  name,
  id,
  disabled,
  required: _required,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-invalid": ariaInvalid,
}: NativeSelectProps) {
  const { groups, flatOptions } = React.useMemo(
    () => parseSelectChildren(children),
    [children]
  )

  const isControlled = value !== undefined
  const firstValue = flatOptions[0]?.value ?? ""
  const [uncontrolledValue, setUncontrolledValue] = React.useState<string>(() =>
    defaultValue !== undefined ? String(defaultValue) : firstValue
  )

  const currentExternalValue = isControlled
    ? String(Array.isArray(value) ? value[0] ?? "" : value ?? "")
    : uncontrolledValue

  const currentInternalValue = toInternalValue(currentExternalValue)
  const selectedOption = flatOptions.find((opt) => opt.value === currentExternalValue)

  const handleValueChange = (nextInternal: string | null) => {
    const nextExternal = nextInternal === null ? "" : toExternalValue(nextInternal)
    if (!isControlled) {
      setUncontrolledValue(nextExternal)
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextExternal, name: name ?? "" },
        currentTarget: { value: nextExternal, name: name ?? "" },
      } as React.ChangeEvent<HTMLSelectElement>
      onChange(syntheticEvent)
    }
  }

  return (
    <>
      {name && <input type="hidden" name={name} value={currentExternalValue} />}
      <Select
        value={currentInternalValue}
        onValueChange={handleValueChange}
        disabled={disabled}
      >
        <SelectTrigger
          id={id}
          size={size}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-invalid={ariaInvalid}
          data-slot="native-select"
          className={cn("bg-card", className)}
        >
          <SelectValue>
            {selectedOption ? selectedOption.label : currentExternalValue || "Select…"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {groups.map((group, gIdx) => (
            <SelectGroup key={gIdx}>
              {group.label !== undefined && <SelectLabel>{group.label}</SelectLabel>}
              {group.options.map((opt) => (
                <SelectItem
                  key={opt.value === "" ? EMPTY_VALUE_SENTINEL : opt.value}
                  value={toInternalValue(opt.value)}
                  disabled={opt.disabled}
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </>
  )
}

function NativeSelectOption({
  children,
}: React.ComponentProps<"option">) {
  return <>{children}</>
}

function NativeSelectOptGroup({
  children,
}: React.ComponentProps<"optgroup">) {
  return <>{children}</>
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption }
