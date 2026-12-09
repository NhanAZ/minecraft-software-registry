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

export function ComponentShowcase() {
  return (
    <div className="showcase">
      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading">Actions and overlays</h2>
        <div className="actions">
          <Button type="button">Primary action</Button>
          <Button type="button" variant="outline" disabled>Disabled action</Button>
          <Button type="button" variant="outline" disabled aria-busy="true"><Spinner aria-hidden="true" /> Loading</Button>
          <Dialog>
            <DialogTrigger asChild><Button variant="outline">Open dialog</Button></DialogTrigger>
            <DialogContent>
              <DialogTitle>Registry sources</DialogTitle>
              <DialogDescription>A record lists the sources behind its classification and lifecycle.</DialogDescription>
            </DialogContent>
          </Dialog>
          <Popover>
            <PopoverTrigger asChild><Button variant="outline">Open popover</Button></PopoverTrigger>
            <PopoverContent aria-label="Snapshot information" align="start">A snapshot contains observations from one build.</PopoverContent>
          </Popover>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild><Button variant="outline">Show tooltip</Button></TooltipTrigger>
              <TooltipContent>Open data includes versioned JSON exports.</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </section>
      <section aria-labelledby="fields-heading">
        <h2 id="fields-heading">Fields and selection</h2>
        <div className="showcase-fields">
          <label className="field" htmlFor="showcase-search">Search<Input id="showcase-search" type="search" placeholder="Name or alias" /></label>
          <label className="field" htmlFor="showcase-invalid">Invalid search<Input id="showcase-invalid" defaultValue="*" aria-invalid="true" aria-describedby="showcase-error" /></label>
          <label className="field" htmlFor="showcase-edition">Edition
            <Select defaultValue="all">
              <SelectTrigger id="showcase-edition" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="all">All editions</SelectItem>
                <SelectItem value="java">Java Edition</SelectItem>
                <SelectItem value="bedrock">Bedrock Edition</SelectItem>
                <SelectItem value="unavailable" disabled>Unavailable</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="field" htmlFor="showcase-disabled">Disabled field<Input id="showcase-disabled" value="Read-only example" disabled /></label>
        </div>
        <div className="actions">
          <label className="showcase-toggle"><Checkbox /> Include historical records</label>
          <label className="showcase-toggle"><Checkbox checked="indeterminate" disabled /> Partial selection</label>
          <label className="showcase-toggle"><Switch /> Show observations</label>
          <label className="showcase-toggle"><Switch checked disabled /> Always visible</label>
        </div>
        <Alert variant="destructive" id="showcase-error">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Enter a software name or alias</AlertTitle>
          <AlertDescription>The search needs at least one letter or number.</AlertDescription>
        </Alert>
      </section>
      <section aria-labelledby="navigation-heading">
        <h2 id="navigation-heading">Panels and disclosure</h2>
        <Tabs defaultValue="summary">
          <TabsList aria-label="Record sections">
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="evidence">Evidence</TabsTrigger>
            <TabsTrigger value="unavailable" disabled>Unavailable</TabsTrigger>
          </TabsList>
          <TabsContent value="summary">Classification and lifecycle at a glance.</TabsContent>
          <TabsContent value="evidence">Sources support individual claims.</TabsContent>
        </Tabs>
        <details><summary>Disclosure</summary><p>Supplementary content is available with scripts disabled.</p></details>
      </section>
    </div>
  );
}
