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
- Did: set up uv, marimo pair, ran `meth-data-test.py`.
- Did: started `notebooks/duckdb-explore.py`. A test run of the DuckDB queries
  (done by Claude, to check them) gave: 23.5 M rows; 5mC mean 59.6 %, median
  coverage only 3×; 6mA calls present (276 k sites); mean coverage varies by
  chromosome (chr1 9.6×, chr2 5.5×). Load ≈ 20 s from gzip, queries < 2 s.
- Next: run the queries myself, add coverage thresholds, try Parquet, then read
  `research/direction.md`.
- Did: paired with Claude in `notebooks/duckdb-explore.py` and built cells 1–4
  (load, row count, per `mod_code`, per chromosome) plus a coverage-threshold
  query; results match the expected values. CpGs remaining: ≥5× 38.5 % (4.5 M),
  ≥10× 20.2 % (2.3 M), ≥20× 8.4 % (1.0 M). chrY has 12 k CpGs at 21.5 % 5mC
  in a female sample, probably mismapped X/Y-homologous reads.

## 2026-12-16

- Did: saved HG004 as Parquet (`data/HG004.parquet`, via DuckDB `COPY`) and timed
  loads in `notebooks/duckdb-explore.py`. Whole table: gzip 21.9 s vs Parquet 4.7 s.
  A per-`mod_code` query straight on the file, without loading: gzip 8.2 s vs
  Parquet 0.08 s. The Parquet file is bigger, though: 370 MB vs 210 MB gzip
  (DuckDB's default Snappy compression).
- Did: rebuilt one Mosaic idea in `notebooks/duckdb-explore.py`: brushing the
  coverage histogram becomes a SQL `WHERE` clause, and DuckDB recomputes the
  % modified histogram for the selected CpGs.
- Learned / noticed: much of the "peaks at 0 % and 100 %" shape is caused by low
  coverage, not biology. With 1–4 reads, % modified can only be values like 0, 33,
  50 or 100. Share of 5mC CpGs at the extremes (≤ 10 % or ≥ 90 %): < 5× 85 %,
  5–9× 48 %, ≥ 10× 45 %. Above 5× the distribution barely changes, so ≥ 5× may
  be enough as a default filter. Found by brushing, which is the kind of finding
  the tool should support.
