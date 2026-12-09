import { useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

export type SelectOption = { value: string; label: string };

export function RegistrySelect({ id, options }: { id: string; options: SelectOption[] }) {
  const [value, setValue] = useState(options[0]?.value ?? "");
  useEffect(() => {
    const control = document.getElementById(id);
    if (!(control instanceof HTMLSelectElement)) return;
    const sync = () => setValue(control.value);
    const reset = () => queueMicrotask(sync);
    sync();
    control.addEventListener("registry-select-sync", sync);
    control.form?.addEventListener("reset", reset);
    return () => {
      control.removeEventListener("registry-select-sync", sync);
      control.form?.removeEventListener("reset", reset);
    };
  }, [id]);

  return (
    <Select value={`value:${value}`} onValueChange={(next) => {
      const control = document.getElementById(id);
      if (!(control instanceof HTMLSelectElement)) return;
      control.value = next.slice("value:".length);
      setValue(control.value);
      control.dispatchEvent(new Event("change", { bubbles: true }));
    }}>
      <SelectTrigger id={`${id}-trigger`} aria-labelledby={`${id}-label`} className="w-full">
        <SelectValue>{options.find((option) => option.value === value)?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" className="min-w-(--radix-select-trigger-width) max-w-[min(28rem,calc(100vw-2rem))]">
        {options.map((option) => <SelectItem key={option.value} value={`value:${option.value}`}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
