import { mountPagination, pageNumber, pageSlice, selectValue, writeUrl } from "./browser.js";

const directory = document.querySelector<HTMLElement>("[data-directory]");
if (directory) mountDirectory(directory);

function mountDirectory(root: HTMLElement) {
  const archive = root.dataset.directory === "archive";
  const locale = root.dataset.locale === "vi" ? "vi-VN" : "en-US";
  const historical = ["discontinued", "presumed-abandoned"];
  const form = root.querySelector<HTMLFormElement>("form");
  const input = form?.querySelector<HTMLInputElement>('input[name="q"]');
  const selects = Array.from(form?.querySelectorAll<HTMLSelectElement>("[data-select-state]") ?? []);
  const sort = root.querySelector<HTMLSelectElement>("select[name=sort]");
  const headings = root.querySelectorAll<HTMLButtonElement>("[data-sort-column]");
  const region = root.querySelector<HTMLElement>("#directory-table");
  const tbody = region?.querySelector("tbody");
  const rows = Array.from(root.querySelectorAll<HTMLTableRowElement>("[data-directory-row]"), (element) => ({
    element,
    data: element.dataset,
    languages: JSON.parse(element.dataset.language ?? "[]") as string[],
  }));
  const details = form?.querySelector("details");
  const extraCount = root.querySelector<HTMLElement>("[data-extra-count]");
  const results = root.querySelector<HTMLElement>("[data-results]");
  const empty = root.querySelector<HTMLElement>("[data-empty]");
  const params = new URLSearchParams(location.search);
  const index = new Intl.Collator(locale, { sensitivity: "base" });
  const formatter = new Intl.NumberFormat(locale);
  let currentPage = pageNumber(params);
  const renderPagination = mountPagination(root, (change) => {
    currentPage += change;
    render();
    results?.focus();
  });

  if (input) input.value = params.get("q") ?? "";
  for (const select of selects) selectValue(select, params.get(select.name));
  if (sort) selectValue(sort, params.get("sort"));

  const extra = Array.from(details?.querySelectorAll<HTMLSelectElement>("[data-select-state]") ?? []);
  if (details && extra.some((select) => select.value)) details.open = true;

  function render(resetPage = false) {
    if (resetPage) currentPage = 1;
    const term = input?.value.trim() ?? "";
    const search = term.toLocaleLowerCase(locale);
    const filters = Object.fromEntries(selects.map((select) => [select.name, select.value]));
    const [column, direction] = (sort?.value ?? "name:ascending").split(":");
    const directionFactor = direction === "ascending" ? 1 : -1;
    const filtered = rows.filter(({ data, languages }) => {
      if (search && !data.search?.includes(search)) return false;
      if (archive && filters.lifecycle === "archive") return historical.includes(data.lifecycle ?? "");
      if (filters.lifecycle && filters.lifecycle !== "all" && data.lifecycle !== filters.lifecycle) return false;
      if (filters.edition) {
        if (filters.editionScope === "primary" && data.primaryEdition !== filters.edition) return false;
        if (filters.editionScope !== "primary" && !data.edition?.split(" ").includes(filters.edition)) return false;
      }
      return (!filters.category || data.category?.split(" ").includes(filters.category))
        && (!filters.listing || data.listing === filters.listing)
        && (!filters.language || languages.includes(filters.language))
        && (!filters.source || data.source === filters.source)
        && (!filters.family || data.family === filters.family);
    });
    if (!archive) {
      filtered.sort(({ data: left }, { data: right }) => {
        let order: number;
        if (column === "stars") {
          if (left.stars === undefined && right.stars !== undefined) return 1;
          if (right.stars === undefined && left.stars !== undefined) return -1;
          order = Number(left.stars ?? 0) - Number(right.stars ?? 0);
        } else {
          order = index.compare(left[column] ?? "", right[column] ?? "");
        }
        return directionFactor * order || index.compare(left.name ?? "", right.name ?? "") || index.compare(left.record ?? "", right.record ?? "");
      });
    }

    const slice = pageSlice(filtered, currentPage, 25);
    currentPage = slice.page;
    const visible = new Set(slice.current);
    for (const row of rows) row.element.hidden = !visible.has(row);
    for (const row of slice.current) tbody?.append(row.element);
    if (region) region.hidden = filtered.length === 0;
    if (empty) empty.hidden = filtered.length > 0;
    if (results) results.textContent = (root.dataset.resultTemplate ?? "{count} {noun}.")
      .replace("{count}", formatter.format(filtered.length))
      .replace("{noun}", root.dataset.noun ?? "software");
    renderPagination(currentPage, slice.pages);

    const activeExtras = extra.filter((select) => select.value).length;
    if (extraCount) extraCount.textContent = activeExtras
      ? (root.dataset.activeFormat ?? "({count} active)").replace("{count}", formatter.format(activeExtras))
      : "";
    for (const heading of headings) {
      const header = heading.closest("th");
      if (heading.value === column) header?.setAttribute("aria-sort", direction);
      else header?.removeAttribute("aria-sort");
    }
    const query = new URLSearchParams();
    if (term) query.set("q", term);
    for (const select of selects) {
      if (select.value && select.value !== "archive") query.set(select.name, select.value);
    }
    if (sort && sort.value !== "name:ascending") query.set("sort", sort.value);
    if (currentPage > 1) query.set("page", String(currentPage));
    writeUrl(query);
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    render(true);
  });
  input?.addEventListener("input", () => render(true));
  for (const select of selects) select.addEventListener("change", () => render(true));
  sort?.addEventListener("change", () => render(true));
  for (const heading of headings) {
    heading.addEventListener("click", () => {
      if (!sort) return;
      const descending = sort.value === `${heading.value}:ascending`;
      selectValue(sort, `${heading.value}:${descending ? "descending" : "ascending"}`);
      render(true);
    });
  }
  for (const button of root.querySelectorAll("[data-clear]")) {
    button.addEventListener("click", () => {
      form?.reset();
      render(true);
      input?.focus();
    });
  }
  render();
  root.dataset.ready = "";
}
