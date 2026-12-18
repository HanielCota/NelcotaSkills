# Output

`audit` writes `<out>/report.json` and prints the same report: compact JSON by
default, or text with `--format text`.

```json
{
  "v": 1,
  "tool": "nelcota-focus",
  "target": "examples/broken.html",
  "total": { "issue": 18, "warn": 6, "errors": 0 },
  "runs": [
    {
      "run": "desktop",
      "vp": "1280x800",
      "stops": 19,
      "ending": "complete",
      "sum": { "issue": 9, "warn": 3 },
      "findings": [
        {
          "id": "F1",
          "rule": "no-ring",
          "sev": "issue",
          "wcag": "2.4.7",
          "n": 10,
          "els": ["body > header.topbar > a", "…"],
          "cause": ":focus { outline: none } in inline <style>",
          "fix": "Draw the ring on :focus-visible …"
        }
      ],
      "shot": ".focus/desktop.png"
    }
  ]
}
```

| Field | |
|---|---|
| `run` | the viewport name: `desktop`, `narrow`, or `WxH` for `--viewport` |
| `stops` | how many tab stops the walk followed |
| `ending` | `complete`, `trap`, `stuck`, `cap` (reached `--max-stops`) or `error` |
| `sum` | findings per severity in this run |
| `findings[].id` | `F1`, `F2`… in order: issues first, then by rule, then by size |
| `findings[].rule` | the check; see [checks.md](checks.md) |
| `findings[].sev` | `issue` breaks keyboard use; `warn` should be fixed |
| `findings[].n` | how many elements share this cause; `els` lists up to five |
| `findings[].cause` | what to change, when one was found; absent otherwise |
| `findings[].fix` | the native fix for the rule |
| `shot` | the page with the tab order drawn: numbered stops, pink where flagged |
| `error` | the run failed and measured nothing: fix this first |

Findings with the same rule and the same cause are one finding. Without a
cause, each element is its own finding.

`compare <before> <after>` prints, per run:

```
desktop: issue 9 → 0 · warn 3 → 0
  new issue no-ring: #save
```

Exit codes: 0 pass, 1 findings over `--fail-on` (or, for `compare`, a finding
the fix created), 2 usage error, 3 browser or page error.
