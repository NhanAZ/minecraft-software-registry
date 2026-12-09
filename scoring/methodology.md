# Scoring methodology

Methodology version 1.0.0. The weights below are design defaults, not weights
calibrated on this small seed dataset. Maintainer review is required before a
public release treats rankings as established.

For a non-negative value `x` and positive cap `c`,
`N(x,c) = min(1, ln(1+x) / ln(1+c))`. For elapsed days `d` and positive
half-life `h`, `R(d,h) = 2^(-max(0,d)/h)`. Future dates are invalid. Values are
computed using the explicit UTC `asOf` date and rounded only for display.

| Component | Weight | Input and transform |
|---|---:|---|
| Project-specific activity recency | 45 | `45 * R(days, 90)` from qualifying activity. GitHub push time alone does not qualify. |
| Official release recency | 20 | `20 * R(days, 180)` from the latest verified release. |
| GitHub stars | 15 | `15 * N(stars, 10000)`. |
| GitHub forks | 10 | `10 * N(forks, 2000)`. |
| Verified project age | 10 | `10 * N(ageDays, 1826)` from an editorially verified project start. |

All five weights must be fresh and valid for an official score. Coverage is
the sum of valid fresh weights divided by 100. At 80 percent or above, show a
provisional observed contribution and possible range. Below 80 percent, show
insufficient data. Never reweight around missing inputs.

The basic profile is intended for an independent project with a verified
GitHub primary repository and an official release channel. A source-only,
closed-source, legacy, or non-GitHub project may qualify for a separate profile
but is never silently compared against this one.

Current rank eligibility additionally requires independent listing,
active or maintained canonical lifecycle, a compatible profile, 100 percent
coverage, no blocking integrity flag, and a cohort large enough to compare.
The default cohort is primary category, edition, and profile. A small cohort
may show score without a rank. Exact ties use competition ranking and stable ID
ordering for display.

Every weight, cap, half-life, TTL, eligibility rule, or definition change
requires a methodology version bump, changelog entry, and tests.
