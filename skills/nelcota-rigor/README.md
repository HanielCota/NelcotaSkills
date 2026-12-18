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

Once installed, the agent loads it on its own when a task will change code: its
description tells the agent to read it first, including for casual requests
and pasted errors. To call it on purpose, ask in plain words ("fix this bug with
rigor", "review this change for scope creep") or, in Claude Code, type
`/nelcota-rigor`.

## Always on

Agents choose skills by their description, and no agent offers a switch to keep
one skill loaded all the time. To make sure it is used on every coding task, add
one line to the file your agent reads at the start of every session:

```md
Before any task that changes code, read and follow the nelcota-rigor skill.
```

| Agent | File |
|---|---|
| Claude Code | `CLAUDE.md` in the project, or `~/.claude/CLAUDE.md` for every project |
| Codex, Cursor, GitHub Copilot coding agent and others listed at [agents.md](https://agents.md) | `AGENTS.md` in the project |
| Gemini CLI | `AGENTS.md`, after setting `{ "context": { "fileName": "AGENTS.md" } }` in `.gemini/settings.json` |

The line costs one sentence of context per session; the skill itself still loads
only when a task needs it.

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
