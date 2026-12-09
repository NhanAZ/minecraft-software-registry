# Scoring methodology

Methodology version 2.1.0. The Basic Score is a deterministic activity and
attention index for projects with a public GitHub primary repository. It is not
a rating of quality, safety, compatibility, performance, or suitability.

For non-negative count `x` and positive cap `c`,
`N(x,c) = min(1, ln(1+x) / ln(1+c))`. For elapsed days `d` and positive
half-life `h`, `R(d,h) = 2^(-d/h)`. Dates are evaluated against the snapshot's
UTC `asOf` date. Future or malformed values do not score.

| Component | Weight | Input and transform | Freshness |
|---|---:|---|---:|
| Human commit recency | 35 | `35 * R(days since latest named non-bot default-branch commit, 90)` | 2 days |
| Latest published release recency | 15 | `15 * R(days since latest GitHub release, 180)` | 14 days |
| GitHub stars | 25 | `25 * N(stars, 50000)` | 3 days |
| GitHub forks | 10 | `10 * N(forks, 10000)` | 3 days |
| Human commits in the last 90 days | 15 | `15 * N(commits, 50)` | 2 days |

Fresh covered weights are summed. At 100% coverage a score is ranked. At 50%
to less than 100%, the observed contributions are reweighted across only the
covered components and labeled provisional. Below 50%, no score is published.
Every component shows its source, observation time, method, and missing reason.
Missing data is excluded, never converted to zero. A confirmed absence of a
GitHub release is not a release date and contributes no weight.

The Basic Score no longer uses repository creation as project age: a moved or
recreated repository can be much younger than its software. Repository age
remains visible as a raw observation. Project start may be recorded only when
an original project source supports it; there is not yet enough consistent,
day-precision evidence to score it across this catalog. An Advanced Score is
not published because health, compatibility, safety, and performance data are
not comparable across the software in scope.

Separate tables publish GitHub popularity (stars and forks), default-branch
development activity (exact scanned human commits and distinct contributors in
90 days), latest-release asset downloads, and observed star growth. Trending
requires at least two actual snapshots at least seven days apart. Forks are
excluded from development activity until project-specific commits can be
separated from inherited history. Closed-source and non-GitHub projects remain
in the catalog and are not assigned fabricated comparable metrics.

Basic Score cohort ranks group by primary category and edition and require at
least three rank-eligible records. The website's overall score table orders
eligible scores for browsing and does not claim one universal category rank.
Ties use competition ranking and stable IDs for display.

Every weight, cap, half-life, TTL, eligibility rule, or metric definition
change requires a methodology version bump, changelog entry, and tests.
