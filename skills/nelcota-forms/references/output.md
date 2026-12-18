# Output

`audit` writes `<out>/report.json` and prints the same report: compact JSON by
default, or text with `--format text`.

```json
{
  "v": 1,
  "tool": "nelcota-forms",
  "target": "examples/broken.html",
  "total": { "issue": 28, "warn": 7, "errors": 0 },
  "runs": [
    {
      "run": "desktop",
      "vp": "1280x800",
      "forms": 1,
      "fields": 10,
      "sum": { "issue": 14, "warn": 3 },
      "findings": [
        {
          "id": "F1",
          "rule": "autofill-miss",
          "sev": "issue",
          "ref": "WCAG 1.3.5",
          "n": 1,
          "els": ["#celular"],
          "cause": "Chrome did not recognize \"Celular\": autocomplete=\"tel-national\"",
          "fix": "Give the field the autocomplete token …"
        }
      ],
      "notes": [],
      "shot": "/home/me/shop/.forms/desktop.png"
    }
  ]
}
```

| Field | |
|---|---|
| `run` | the viewport name: `desktop`, `phone`, or `WxH` for `--viewport` |
| `forms`, `fields` | forms found, and the fields shown in them |
| `sum` | findings per severity in this run |
| `findings[].id` | `F1`, `F2`… in order: issues first, then by rule, then by size |
| `findings[].rule` | the check; see [checks.md](checks.md) |
| `findings[].sev` | `issue` stops or misleads people; `warn` should be fixed |
| `findings[].ref` | the WCAG criterion, or `HTML`, `iOS`, `UX` |
| `findings[].n` | how many elements share this cause; `els` lists up to eight |
| `findings[].els` | selectors; for `autofill-guess`, each with the token to write |
| `findings[].cause` | what to change |
| `findings[].fix` | the fix for the rule |
| `notes` | checks that could not run here, and why: not a pass |
| `shot` | absolute path of the form as autofill left it: each field outlined, pink for issues, amber for warnings, with its worst finding's id on a badge |
| `error` | the run failed and measured nothing: fix this first |

Findings with the same rule and the same cause are one finding. `compare` takes a
finding as the same when it has the same rule on the same elements, so a fix
that only changes what the cause quotes is not a new finding.

`compare <before> <after>` prints, per run:

```
desktop: issue 14 → 0 · warn 3 → 0
  new issue wrong-keyboard: #cep
```

Exit codes: 0 pass, 1 findings over `--fail-on` (or, for `compare`, a finding
the fix created), 2 usage error, 3 browser or page error.
