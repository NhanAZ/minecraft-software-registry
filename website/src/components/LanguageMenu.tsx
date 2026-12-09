import { Languages, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { localeSwitchPath, type Locale } from "../i18n/paths";

interface Props {
  locale: Locale;
  labels: { current: string; switchCurrent: string; menu: string; english: string; vietnamese: string };
}

const options: { value: Locale; label: "english" | "vietnamese" }[] = [
  { value: "en", label: "english" },
  { value: "vi", label: "vietnamese" },
];

export function LanguageMenu({ locale, labels }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={labels.switchCurrent} type="button">
          <Languages aria-hidden="true" /> <span>{labels.current}</span>
          <ChevronDown aria-hidden="true" className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{labels.menu}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={locale} onValueChange={(next) => {
          if (next !== "en" && next !== "vi") return;
          try { localStorage.setItem("registry-locale", next); } catch { /* The selected route remains active for this page. */ }
          const destination = localeSwitchPath(next, window.location.pathname);
          window.location.assign(`${destination}${window.location.search}${window.location.hash}`);
        }}>
          {options.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value}>{labels[label]}</DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
