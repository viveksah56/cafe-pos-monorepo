import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useId, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

export function OperationDialog({ title, description, label, disabled, pending, error, children, submit, onOpenChange, open, confirm, wide }: {
  title: string; description: string; label?: string; disabled?: boolean; pending?: boolean; error?: string;
  children?: ReactNode; submit: (data: FormData) => void; onOpenChange: (open: boolean) => void; open: boolean; confirm?: string; wide?: boolean;
}) {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) submit(new FormData(event.currentTarget));
  }

  return <Dialog open={open} onOpenChange={(next) => { if (!pending) onOpenChange(next); }}>
    {label && <DialogTrigger render={<Button type="button" variant="outline" disabled={disabled} />}>{label}</DialogTrigger>}
    <DialogContent className={cn("max-h-[90dvh] min-w-0 overflow-y-auto", wide && "sm:max-w-4xl")}>
      <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
      <form onSubmit={onSubmit} className="grid gap-4">
        {children && <FieldSet className="min-w-0" disabled={pending}><FieldGroup>{children}</FieldGroup></FieldSet>}
        {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button>
          <Button type="submit" disabled={pending || disabled}>{pending && <Spinner data-icon="inline-start" aria-hidden />}{pending ? "Saving…" : confirm ?? title}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

export function TextField({ name, label, type = "text", required = true, defaultValue, min, max, maxLength }: {
  name: string; label: string; type?: string; required?: boolean; defaultValue?: string | number; min?: number; max?: number; maxLength?: number;
}) {
  const id = useId();
  return <Field><FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Input id={id} name={name} type={type} required={required} defaultValue={defaultValue} min={min} max={max} maxLength={maxLength} className="h-10" />
  </Field>;
}

export function ChoiceField({ name, label, options, defaultValue }: {
  name: string; label: string; defaultValue?: string; options: { value: string; label: string }[];
}) {
  const id = useId();
  return <Field><FieldLabel htmlFor={id}>{label}</FieldLabel>
    <NativeSelect id={id} name={name} defaultValue={defaultValue} required className="w-full max-w-full">
      {options.map((choice) => <NativeSelectOption key={choice.value} value={choice.value}>{choice.label}</NativeSelectOption>)}
    </NativeSelect>
  </Field>;
}
