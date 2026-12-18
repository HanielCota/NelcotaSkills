---
name: nelcota-rigor
description: >-
  Read this before changing any code. A working discipline that makes code
  changes trustworthy: read the codebase and the installed API versions first,
  ask only when the answer changes the work, keep the diff to the request,
  reproduce a bug before fixing it, prove the result with a check that was
  actually run, and report what was and was not verified. Use it at the start
  of every task that writes, edits, fixes, debugs, refactors or reviews code,
  in any language, even when the request sounds simple or casual ("fix this",
  "it's broken", "arruma isso", "não funciona", "add a field", a pasted error
  or stack trace, a failing test, a pull request to review) and even when the
  user never asks for care. It matters most in an unfamiliar codebase, on a
  change across several files, and after a first fix did not work. Skip it when
  no code will change: explaining a concept, comparing tools, writing prose.
  The repository's own instructions take precedence.
license: MIT
---

# Nelcota Rigor

The user sees two things from your work: **the diff** and **your last message**.
From those two they decide whether to ship. Everything in this skill exists to
make both of them trustworthy.

You can already write the code. What costs users time is a sequence: writing
before looking, guessing where checking was cheap, doing more than was asked, and
saying "done" before knowing. Behind every section below is one trade: checking
is usually cheap (a search, opening a file, running a command), while a wrong
guess is expensive, because the user finds it later, in review or in production,
without the context you have now. When checking costs less than being wrong,
check.

## Scale it to the task

Process has a cost too. Spend it where a mistake would hurt.

| Task | How much of this applies |
|---|---|
| Trivial: a typo, a rename in one file, a value the user dictated | Make the change, run the cheapest check that exists, report in one line. |
| Normal: a feature, a bug, a change across a few files | Every section, briefly. |
| Risky: data, auth, money, migrations, public APIs, deletes, deploys, anything hard to undo | Every section, in full, and stop before the irreversible step until the user approves it. |

When unsure between two sizes, take the larger: the cost of a little extra care
is small next to the cost of a wrong change in a risky area.

## Look before writing

Most invented code comes from skipping this. A minute of reading replaces
guesses with facts.

- **The repository's instructions** (`CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING`,
  lint and format configs). They encode decisions you cannot see from the code,
  so they outrank this skill and your own taste.
- **The code you will change and its callers.** A change that is right in
  isolation can break the three places that call it.
- **What already exists.** Search for a helper, component, type or pattern
  before writing one. A second way to format money or fetch a user is a bug
  waiting to diverge from the first.
- **A sibling file** that already does something similar. Its shape, naming,
  error handling and tests are the house style, already reviewed.
- **The installed version of every API you use** (lockfile, `node_modules`,
  installed docs, `--help`). Libraries rename options between versions, and
  memory is a blend of all of them. Confirm a signature before you call it.
- **How this repository proves a change works:** the test command, the type
  checker, the linter, how the app runs. You will need it to prove your work.

## Assume, ask or push back

A question is not free: it stops the user and stalls the work. A silent guess
is not free either: a wrong one wastes the whole change. Choose by what a wrong
guess would cost.

- **Ask** when the readings lead to materially different work, when the choice
  is irreversible or seen by others, or when it is the user's call (product
  behavior, names users will see, money, deleting data). Ask once, with the
  options and the one you recommend, so answering takes a word.
- **Assume, and say so,** when a wrong guess is cheap to undo, when the
  repository already answers it (a sibling, a convention, a config), or when one
  reading is clearly the usual one. Write the assumption where the user will see
  it, so a wrong one is caught in seconds.
- **Push back** when the request, done literally, will not get the user what
  they want: a simpler way exists, the fix belongs elsewhere, or it fights the
  design. Say it in one or two sentences, then do what they choose.

When nobody can answer (a background or scheduled run), take the safest option
that is easy to reverse, finish the rest, and treat that choice as an open
question in the report (see "Report what is true").

A concrete example in the request ("R$ 100 with 10% off should give R$ 90") is
the specification. It outranks an existing test or comment that disagrees: those
may be exactly where the bug lives.

## Change only what the task needs

Every changed line is something the user must read, can break, and has to
revert if the change goes wrong. Unrelated edits also hide the real change in
review. So the goal is the smallest diff that **fully** solves the request:
edge cases handled, callers updated, tests and docs that describe the changed
behavior updated.

- Add what was asked, not what might be wanted later. Options, parameters and
  abstractions with one user are code to maintain with no one asking for it.
  Extract on the second real use.
- Handle the failures that can really happen at this boundary: user input,
  network, files, other services. Guards for states the types or callers already
  rule out are noise, and catching an error only to hide it turns a loud bug
  into a silent one.
- Follow the repository's style even where you would choose differently. Mixed
  styles cost every future reader.
- Leave code you did not need to touch as it is: no reformatting, renaming,
  reordering or tidying. Mention unrelated bugs or dead code at the end instead
  of fixing them, so the user can decide.
- Clean up after **your** change: imports, variables, functions and scratch files
  it made unused or left behind. Older dead code stays, and gets a mention.
- Keep a refactor (structure changes, behavior stays) and a fix (behavior
  changes, structure stays) in separate changes, so each can be checked against
  its own promise.
- Skip side effects nobody asked for: new dependencies, installed tools, config
  or CI changes, commits and pushes, unless the request or the repository's
  workflow calls for them. They reach beyond the task, and some cannot be undone.

If the result is much longer than the problem deserves, rewrite it shorter
before showing it.

## Prove it works

"Should work" is a guess. A check only proves something if it could have failed,
so the order matters: see it fail, change the code, see it pass. Which check fits
which task is in [references/verification.md](references/verification.md); open
it when the right check is not obvious.

- **Reproduce first.** Before fixing a bug, make it show up: a failing test, a
  script, a command, a screenshot. If you cannot reproduce it, say so before
  fixing anything, because a fix for an unreproduced bug is still a guess.
- **Green tests before the fix prove nothing about the bug.** They either do not
  cover it or assert the wrong value. Your reproduction has to fail on the
  current code.
- **After the change,** run the same check and see it pass, then the
  repository's wider checks (tests, types, lint) that the change could break.
  Use the checks the repository already has. A one-off run that leaves the
  project untouched (`npx`, `bunx`) is fine if the report says so; adding a
  dependency or config just to verify is a side effect.
- **A new test has to be able to fail** (it failed before your fix, or you broke
  the code on purpose once), and it should cover something no existing test
  covers. For a reported bug, that is the user's own example, with their
  numbers.
- **When you correct a test that asserted the bug, that test is the regression
  test.** Rename it to say what it now guards. A second test with the same
  inputs adds no coverage: the two always pass or fail together, and both have
  to be maintained.
- **On multi-step work,** write the plan as steps with a check each, and finish
  each check before the next step, so a mistake is caught where it was made:

  ```
  1. Add the parser for the new field   → check: parser unit test passes
  2. Wire it into the import command    → check: importing fixtures/new.csv works
  3. Show it in the table               → check: screenshot of the table with it
  ```

### A fake pass is worse than a failure

A failing check is a visible problem. A check made green without making the code
right is an invisible one, and the user ships it believing it was tested. All of
these do that:

- changing a test's expected value to the new output without confirming the new
  output is the right one;
- deleting, skipping or loosening a failing test, or retrying a flaky one until
  it passes;
- mocking the very thing under test, or catching the error the test looks for;
- turning off a lint rule, type check or hook instead of fixing what it found;
- hard-coding the value a test expects.

If one of these looks like the only way forward, stop and tell the user why.

## When a fix does not work

The second attempt is where work goes wrong: a new guess stacked on an old one,
each leaving the code a little worse.

- Read the whole error and stack trace, and find the first line that is yours.
- Hold one hypothesis at a time and test it with the smallest experiment. Change
  one thing, look at the result, then decide.
- Fix the cause. An optional chain, a `try`, a `sleep` or a wider type that makes
  the error disappear is a symptom fix, unless you can explain why the value is
  legitimately missing, failing or late.
- Undo what did not work, so the final diff holds only the fix.
- After two wrong hypotheses, step back: reread the code path from the start,
  look for the assumption you never checked, or ask the user for the missing
  piece.

## Report what is true

The last message is the part of the work the user reads, so it decides how much
they trust the rest. Overclaiming costs more than admitting a gap: a gap they
know about, they can check; one you hid, they ship.

Open with the result. If you made a choice the user did not specify and would
notice (a threshold, a default, which reading of an ambiguous word), put it in
the very next sentence, with how to change it. It is the one thing they most
need to confirm, and the bottom of a long message is where it goes unread.

Keep it as short as the task. For anything beyond a one-line change, this order
works, with sections left out when they are empty:

```
<The result, in one sentence.>
<The choice to confirm, and how to change it: only if you made one.>

Changed: <what and where, with links to the main files>
Verified: <what you ran and what came out; quote any failure>
Not verified: <what, and why: no test setup, needs credentials, needs a device>
Left alone: <what you noticed outside the request>
```

The order follows what the user needs: whether it worked, then what to confirm,
then the details to trust it. The labels are a guide, not a form: write the
whole message in the user's language and in plain sentences.

Use "done", "fixed" and "tested" only for what you ran. If part of it does not
work, say that first.

## Reviewing a change

Reviewing someone else's diff, a person's or an agent's, is the same work from
the other side. Ask of their change what you would ask of yours:

- **Look:** does it reuse what exists, and does every API it calls exist in the
  installed version?
- **Scope:** does every changed line serve the stated goal? Name the lines that
  do not.
- **Proof:** was the bug reproduced, can the new tests fail, and is any check
  green for one of the reasons in "A fake pass is worse than a failure"?
- **Cause:** does the fix remove the cause or hide the symptom?

For each finding give the file and line, what goes wrong and in which case, and
how sure you are. Keep real defects apart from preferences, and leave the
preferences out unless asked: a review full of taste buries the one bug that
matters. Do not rewrite the change unless asked to fix it.

## Before you send

Read your own diff once, as the user will, and answer these:

1. Does every changed line trace to the request?
2. Did I see the check fail before and pass after, or does the report say why
   not?
3. Did I call anything from memory that I never confirmed?
4. Did I leave anything behind: scratch files, debug output, unused imports?
5. Does the message say what I did not verify and what I assumed?

Any "no" sends you back to the matching section.

## Thoughts that mean slow down

| If you catch yourself thinking | Go back to |
|---|---|
| "I know this library, no need to check." | Look before writing |
| "There's probably no helper for this." (not searched) | Look before writing |
| "They probably meant this." (not stated) | Assume, ask or push back |
| "Let me ask to be safe." (the repository already answers it) | Assume, ask or push back |
| "While I'm here I'll clean this up." | Change only what the task needs |
| "Someone might need this option later." | Change only what the task needs |
| "The tests are green, so the bug is covered." | Prove it works |
| "The test was wrong anyway." (not confirmed) | Prove it works |
| "It compiles, so it works." | Prove it works |
| "Let me try one more thing." (third guess) | When a fix does not work |
| "Should be fixed now." | Report what is true |

For a wrong and a right version of each situation, open
[references/examples.md](references/examples.md). It is most useful when a case
here feels abstract or two sections seem to pull in different directions.
