export function quarterFor(date: Date): { year: number; quarter: number; marker: string } {
  const year = date.getUTCFullYear();
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return { year, quarter, marker: `${year}-Q${quarter}` };
}

export function quarterIssueBody(year: number, quarter: number, repositoryUrl: string, branch: string): string {
  return `<!-- registry-quarter: ${year}-Q${quarter} -->
## Quarterly Registry Research & Audit - ${year}-Q${quarter}

This issue is a reference tracker, not a deadline for every contribution.

### Monthly research (manual agent assignment, flexible)
- [ ] Month 1 - discovery, evidence-backed updates, PR links
- [ ] Month 2 - discovery, evidence-backed updates, PR links
- [ ] Month 3 - discovery, evidence-backed updates, PR links

### Quarterly audit
- [ ] Review software coverage and duplicate identities
- [ ] Review fork decisions and watchlist candidates
- [ ] Review lifecycle and revival candidates
- [ ] Audit metrics, scoring fairness, and missing-data coverage
- [ ] Review dependency, security, and storage budgets
- [ ] Summarize decisions, unresolved cases, and linked PRs

Read [AGENTS.md](${repositoryUrl}/blob/${branch}/AGENTS.md) and the
[agent playbooks](${repositoryUrl}/tree/${branch}/agents/playbooks/) before starting.
Do not merge changes or invent evidence. There is no minimum addition quota.`;
}
