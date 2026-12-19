# nelcota-rigor

A working discipline for coding agents. It puts every coding task through the
same order, **look, decide, change, prove, report**, scaled to the size and risk
of the task, so the agent reads the codebase before writing, checks APIs instead
of guessing, asks only when the answer changes the work, keeps the diff inside
the request, proves the result with a check it actually ran, and reports what it
did not verify.

It is an [Agent Skill](https://agentskills.io): plain instructions, no scripts
and nothing to install.

## Install as a skill

```sh
npx skills add Nelcota/NelcotaSkills --skill nelcota-rigor
```

Once installed, the agent loads it on its own for the tasks where it pays off:
fixing a bug or a failing test, a pasted error, a change across several files,
an unfamiliar codebase, a second attempt after a fix that did not work, risky
areas such as data, auth or money, and reviews. It stays out of one-line edits
and conversations with no code change. To call it on purpose, ask in plain words
("fix this bug with rigor", "review this change for scope creep") or type
`/nelcota-rigor` in Claude Code or `$nelcota-rigor` in Codex.

## On every task

To have it on every coding task anyway, add one line to the file your agent
reads at the start of each session. It then loads its instructions (about 180
lines) on every task that changes code, trivial ones included.

```md
Before any task that changes code, read and follow the nelcota-rigor skill.
```

| Agent | File |
|---|---|
| Claude Code | `CLAUDE.md` in the project, or `~/.claude/CLAUDE.md` for every project |
| Codex, Cursor, GitHub Copilot coding agent and others listed at [agents.md](https://agents.md) | `AGENTS.md` in the project |
| Gemini CLI | `AGENTS.md`, after setting `{ "context": { "fileName": "AGENTS.md" } }` in `.gemini/settings.json` |

## What it covers

- **Sizing**: trivial, normal and risky tasks get different amounts of process.
- **Look**: repository rules, callers, existing helpers, the nearest sibling
  file, and the installed version of every API used.
- **Assume or ask**: one test for when to ask, when to assume and say so, and
  when to push back.
- **Smallest complete change**: no speculative options or abstractions, error
  handling only at real boundaries, and a diff where every line traces to the
  request.
- **Proof**: reproduce first, checks that can fail, and a list of the ways a test
  is made green without the code being right.
- **Failed fixes**: one hypothesis at a time, root cause over symptom, undo dead
  ends, step back after two misses.
- **Report**: what changed, what was run, what was not verified, assumptions and
  what was left alone.
- **Review**: the same questions asked of someone else's diff, with findings by
  file and line, kept apart from preferences.
- **Before you send**: five questions to answer about your own diff.

Every rule comes with its reason, so the agent can apply the idea to cases the
skill never lists instead of following a checklist blindly.

## References

- [references/verification.md](references/verification.md) — How strong each kind of check is, and which check fits which task
- [references/examples.md](references/examples.md) — A wrong and a right case for every section
