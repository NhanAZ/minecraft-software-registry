# Storage policy

Policy version 0.1.0. Decimal bytes are used for budgets.

| Rule | Check and examples |
|---|---|
| STO-001 No binary mirror | Pass when records link to official downloads. Fail when JAR, EXE, ZIP, or source archives are committed for hosting. |
| STO-002 Compact evidence | Pass with short factual claims and links. Fail when full API payloads, README copies, or transcripts are stored. |
| STO-003 Published cap | Pass below 250 MB target and 500 MB deployment ceiling. Fail deployment above 500 MB. At 250 MB warn; at 400 MB critical warning. |
| STO-004 Bounded observations | Pass with rolling numeric history and a configured retention policy. Fail with unbounded daily snapshots or metrics in default-branch commits. |
| STO-005 Honest scale | Pass when 10,000 records are treated as a target measured with synthetic test data. Fail when an unmeasured target is claimed as proven. |

Records stay in one canonical dataset. Generated indexes, exports, and pages
contain only fields needed by their readers. Never remove curated history
automatically to meet a size budget.
