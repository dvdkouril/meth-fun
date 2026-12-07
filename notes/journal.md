# Journal

A dated log of what I did, decided and learned. A few lines per session is enough.
This becomes the record of how the design evolved, which a design study paper needs.

Format:

```
## YYYY-MM-DD
- Did: ...
- Learned / noticed: ...
- Decided: ...
- Next: ...
```

---

## 2026-12-07
- Did: wrote the project pitch and a plan for phase 1 (weeks 1–3).
  Cloned meth-fun in WSL and created the branch `lucka_dev`.
  Set up the `notes/` folder and `CLAUDE.md`.
- Decided: study data (3 DLBCL + 1 control, bedMethyl ready) stays private.
  Development and the demo use public HG004 (NA24143) data from ONT Open Data / GIAB.
- Did: downloaded the public HG004 bedMethyl (ONT Open Data, giab_2025.01,
  PAY87778, 200 MB) into `data/`.
- Decided: work on the marimo notebooks with Claude Code via marimo pair.
- Next: `uv sync`, update marimo to ≥ 0.26, install marimo pair, run
  `meth-data-test.py` with it.
