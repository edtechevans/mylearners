# CPOMS monthly refresh (restricted deployment only)

Export the **full history** from CPOMS each month, not only the newest month. Replace the previous snapshot; do not append overlapping exports. This export has no reliable unique event ID, so records are counts of rows, not deduplicated events.

1. On a restricted workstation install Python and openpyxl (`python -m pip install openpyxl`).
2. Set a strong private `CPOMS_LEARNER_KEY_SECRET` environment variable (at least 32 characters). Keep it stable across refreshes and never commit it.
3. Run `python scripts/prepare_cpoms_snapshot.py FULL_EXPORT.xlsx PRIVATE_SNAPSHOT.json --as-of YYYY-MM-DD`. Provide `--coverage-start YYYY-MM` only if you have confirmed continuous full-export coverage from that month. Optionally pass `--context PRIVATE_CONTEXT.json` containing verified `enrolment` (school year → grade → headcount) and `instructionalDays` (YYYY-MM → number of days).
4. Load the resulting JSON using the restricted Leaders copy of My Learners. The public site uses only fictional records. The private site must enforce leadership permissions independently; hostname checks are not authorization.

The converter recognizes the CPOMS Full Export fields Student Name, Linked Student Names, Categories, Date Time, Created By, Student Class and Incident Status. It excludes every record explicitly tagged with a Child Protection category, discards narratives and student names, and retains only Behaviour/SEL tags. Staff names are retained in private output. Names are converted to stable keyed pseudonyms locally, pending SIS ID integration. Grade refers to the primary record; cross-grade linked learners cannot be attributed to their own grades without a verified roster. Private cohort reach percentages are withheld until that mapping exists. Enrolment and instructional-day denominators are never inferred from incident data. Data availability and comparison windows are explicitly labelled; exact rolling instructional-day windows require a daily school calendar and dated records.

Do not commit raw or prepared exports or private context files. Store them only in the approved restricted location. A full monthly export should replace the previous snapshot to incorporate edits and removals.
