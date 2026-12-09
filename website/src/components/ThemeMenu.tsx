import { useEffect, useState } from "react";
import { ChevronDown, Monitor, Moon, Sun } from "lucide-react";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "./ui/dropdown-menu";

interface Props { labels: { system: string; light: string; dark: string; label: string } }
type ThemeLabel = "system" | "light" | "dark";
const options = [
  { value: "system", label: "system", Icon: Monitor },
  { value: "light", label: "light", Icon: Sun },
  { value: "dark", label: "dark", Icon: Moon },
];
const key = "registry-theme";

function applyTheme(value: string | null) {
  const root = document.documentElement;
  if (value === "light" || value === "dark") root.dataset.theme = value;
  else delete root.dataset.theme;
  return root.dataset.theme ?? "system";
}

export function ThemeMenu({ labels }: Props) {
  const [value, setValue] = useState("system");
  useEffect(() => {
    setValue(document.documentElement.dataset.theme ?? "system");
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setValue(applyTheme(event.newValue));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const current = options.find((option) => option.value === value) ?? options[0];
  const currentLabel = labels[current.label as ThemeLabel];
  const accessibleLabel = labels.label.replace("{theme}", currentLabel);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={accessibleLabel} type="button">
          <current.Icon aria-hidden="true" /> <span>{currentLabel}</span>
          <ChevronDown aria-hidden="true" className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => {
          setValue(applyTheme(next));
          try { localStorage.setItem(key, next); } catch { /* Theme remains active for this page. */ }
        }}>
          {options.map(({ value, label, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden="true" /> {labels[label as ThemeLabel]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
