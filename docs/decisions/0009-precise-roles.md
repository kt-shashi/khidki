# 9. Sort jobs by role, not only by field

**Decided:** 31 December 2026

"Engineering" put a backend developer's search next to gearbox designers. Jobs now have one of 43 roles, in 13 fields.

- **The title decides.** Skills are asked only when a title says no more than "Software Engineer". Rules are in
  [`role.ts`](../../packages/core/src/extract/role.ts).
- **The role is worked out when the site is built,** and not stored, so better rules apply at once to every job.
- **Searching knows roles too:** "backend developer" finds an "SDE II" who writes Java services.

## How well it works

Titles were labelled by hand before the rules saw them. On two sets of 150 unseen titles, 88% were right each time. The mistakes were
then fixed by cause, so later figures on the same titles (99%) say nothing about new ones. Of the jobs filed as Backend in the unseen
sets, 28 of 31 were right.

A job that fits nothing goes to "Other" or "Software, unspecified", because a wrong role hides a job from the person it suits.
