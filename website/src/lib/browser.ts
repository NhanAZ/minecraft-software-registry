export function writeUrl(params: URLSearchParams) {
  const query = params.size ? `?${params}` : "";
  if (query !== location.search) history.replaceState(history.state, "", `${location.pathname}${query}${location.hash}`);
}

export function selectValue(select: HTMLSelectElement, requested: string | null) {
  if (requested !== null && Array.from(select.options).some((option) => option.value === requested)) {
    select.value = requested;
    select.dispatchEvent(new Event("registry-select-sync"));
  }
}

export function mountPagination(root: ParentNode, onPage: (change: number) => void) {
  const nav = root.querySelector<HTMLElement>("[data-pagination]");
  const previous = nav?.querySelector<HTMLButtonElement>("[data-page-previous]");
  const next = nav?.querySelector<HTMLButtonElement>("[data-page-next]");
  const status = nav?.querySelector<HTMLElement>("[data-page-status]");
  previous?.addEventListener("click", () => onPage(-1));
  next?.addEventListener("click", () => onPage(1));

  return (page: number, pageCount: number) => {
    if (nav) nav.hidden = pageCount <= 1;
    if (previous) previous.disabled = page <= 1;
    if (next) next.disabled = page >= pageCount;
    if (status && nav?.dataset.statusTemplate) {
      status.textContent = nav.dataset.statusTemplate.replace("{page}", String(page)).replace("{pages}", String(pageCount));
    }
  };
}

export function pageSlice<T>(rows: T[], requested: number, size: number) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.max(1, Math.min(requested, pages));
  return { page, pages, current: rows.slice((page - 1) * size, page * size) };
}

export function pageNumber(params: URLSearchParams): number {
  const value = Number(params.get("page"));
  return Number.isSafeInteger(value) && value > 0 ? value : 1;
}
