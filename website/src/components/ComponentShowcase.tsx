import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Spinner } from "./ui/spinner";
import { Switch } from "./ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";

export function ComponentShowcase({ copy }: { copy: Record<string, string> }) {
  const t = (key: string) => copy[key];
  return (
    <div className="showcase">
      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading">{t("actions")}</h2>
        <div className="actions">
          <Button type="button">{t("primaryAction")}</Button>
          <Button type="button" variant="outline" disabled>{t("disabledAction")}</Button>
          <Button type="button" variant="outline" disabled aria-busy="true"><Spinner aria-hidden="true" /> {t("loading")}</Button>
          <Dialog>
            <DialogTrigger asChild><Button variant="outline">{t("openDialog")}</Button></DialogTrigger>
            <DialogContent closeLabel={copy.close}>
              <DialogTitle>{t("dialogTitle")}</DialogTitle>
              <DialogDescription>{t("dialogDescription")}</DialogDescription>
            </DialogContent>
          </Dialog>
          <Popover>
            <PopoverTrigger asChild><Button variant="outline">{t("openPopover")}</Button></PopoverTrigger>
            <PopoverContent aria-label={t("snapshotLabel")} align="start">{t("snapshotText")}</PopoverContent>
          </Popover>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild><Button variant="outline">{t("showTooltip")}</Button></TooltipTrigger>
              <TooltipContent>{t("tooltipText")}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </section>
      <section aria-labelledby="fields-heading">
        <h2 id="fields-heading">{t("fields")}</h2>
        <div className="showcase-fields">
          <label className="field" htmlFor="showcase-search">{t("search")}<Input id="showcase-search" type="search" placeholder={t("searchPlaceholder")} /></label>
          <label className="field" htmlFor="showcase-invalid">{t("invalidSearch")}<Input id="showcase-invalid" defaultValue="*" aria-invalid="true" aria-describedby="showcase-error" /></label>
          <label className="field" htmlFor="showcase-edition">{t("edition")}
            <Select defaultValue="all">
              <SelectTrigger id="showcase-edition" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="all">{copy.allEditions}</SelectItem>
                <SelectItem value="java">{copy.javaEdition}</SelectItem>
                <SelectItem value="bedrock">{copy.bedrockEdition}</SelectItem>
                <SelectItem value="unavailable" disabled>{t("unavailable")}</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="field" htmlFor="showcase-disabled">{t("disabledField")}<Input id="showcase-disabled" value={t("readOnly")} disabled /></label>
        </div>
        <div className="actions">
          <label className="showcase-toggle"><Checkbox /> {t("historical")}</label>
          <label className="showcase-toggle"><Checkbox checked="indeterminate" disabled /> {t("partial")}</label>
          <label className="showcase-toggle"><Switch /> {t("observations")}</label>
          <label className="showcase-toggle"><Switch checked disabled /> {t("alwaysVisible")}</label>
        </div>
        <Alert variant="destructive" id="showcase-error">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{t("invalidTitle")}</AlertTitle>
          <AlertDescription>{t("invalidDescription")}</AlertDescription>
        </Alert>
      </section>
      <section aria-labelledby="navigation-heading">
        <h2 id="navigation-heading">{t("panels")}</h2>
        <Tabs defaultValue="summary">
          <TabsList aria-label={t("recordSections")}>
            <TabsTrigger value="summary">{t("summary")}</TabsTrigger>
            <TabsTrigger value="evidence">{t("evidence")}</TabsTrigger>
            <TabsTrigger value="unavailable" disabled>{t("unavailable")}</TabsTrigger>
          </TabsList>
          <TabsContent value="summary">{t("summaryText")}</TabsContent>
          <TabsContent value="evidence">{t("evidenceText")}</TabsContent>
        </Tabs>
        <details><summary>{t("disclosure")}</summary><p>{t("disclosureText")}</p></details>
      </section>
    </div>
  );
}
