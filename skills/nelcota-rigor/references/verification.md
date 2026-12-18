# Verification

Pick the strongest check the task allows. Stronger checks run the real code on
real input; weaker ones only show that the code is well formed.

## Strength, from strongest

1. **The behavior itself, observed**: the user flow run in the real app, the
   command run on real input, the page looked at in a browser, the API called.
2. **A test that exercises the behavior** and was seen failing before the change.
3. **A test that exercises the behavior**, written after the change.
4. **Type check, build, lint**: proves the code is well formed, not that it is
   right.
5. **Reading the code**: a review, not a verification. Say "not run" when this is
   all you have.

Report the level you reached. Level 4 or 5 alone is never "tested".

## Which check fits which task

| Task | Before the change | After the change |
|---|---|---|
| Bug fix | Reproduce it: failing test, script or command, and keep its output | Same reproduction passes; related tests still pass |
| New feature | Write down the acceptance criteria as checks | Each criterion checked; tests for the logic; the feature used once end to end |
| Refactor | Run the tests and record that they pass; add tests first if the code has none | Same tests pass with no changes to their expectations |
| Performance | Measure with a fixed input and record the number | Same measurement, same input, both numbers reported |
| UI change | Screenshot or recording of the current state | Screenshot or recording of the new state at the same size, plus keyboard and narrow screen if they apply |
| Config, build, CI | Run the affected command and record its output | Same command succeeds; the thing it builds or deploys still runs |
| Dependency update | Tests and build pass on the old version | Tests and build pass on the new one; changelog read for breaking changes |
| Data migration | Count and sample the affected rows | Same counts and samples after, and the rollback path tried on a copy |

## Turning vague requests into checks

| Request | Check |
|---|---|
| "Add validation" | Tests with invalid inputs that fail first, then pass |
| "Make it faster" | A number before and after, on the same input |
| "Fix the crash" | The steps that crashed it, now completing |
| "Clean up this module" | Existing tests unchanged and passing; diff limited to that module |
| "Make it work on mobile" | Screenshots at 375px wide, touch targets at least 44px, no horizontal scroll |

When no check is possible (no test setup, a production-only service, a device
you do not have), say so in the report and describe how the user can check it
in one step.
