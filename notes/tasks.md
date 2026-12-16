# Tasks

Phase 1 (weeks 1–3): understand the problem.
Tick a box when done and add a line to `journal.md`.

## Week 1: Background reading and the existing code

- [ ] **1. Set up the reading log**: use `reading-log.md` (already created).
- [ ] **2. Read the Mosaic paper**: Heer & Moritz, *Mosaic: An Architecture for
      Scalable & Interoperable Data Views* (IEEE VIS 2023 / TVCG 2024).
  - [ ] Note how linked selections work and which queries Mosaic handles well.
  - [ ] Try 3–4 Mosaic examples online, including Embedding Atlas.
- [ ] **3. Skim the DuckDB paper**: Raasveldt & Mühleisen, 2019. Why does an
      in-process analytical database suit dataframe-shaped data?
- [ ] **4. Explore the meth-fun repo**
  - [x] Clone it and create the branch `lucka_dev`.
  - [x] Download the public HG004 (NA24143) bedMethyl into `data/` (ONT Open Data,
        giab_2025.01, wf-human-variation, sup, flow cell PAY87778).
  - [x] `uv sync` and check `uv run marimo --version` (marimo pair needs ≥ 0.26).
  - [x] Install marimo pair for Claude Code (see `CLAUDE.md`).
  - [x] Run `meth-data-test.py` with `/marimo-pair with me on meth-data-test.py`
        and play with the coverage slider.
  - [ ] Read `research/README.md`, `research/tools.md` and `research/plots.md` (David merged `direction.md` into `README.md`).
  - [ ] Write a half-page summary in `journal.md`: what the code does and what's missing.
  - [ ] Write 3–5 questions you'd like to ask of the data that the current plots can't answer.
- [ ] **5. Look at the data**
  - [x] What data exists: 3 DLBCL + 1 control, bedMethyl ready (private).
  - [ ] Load the public HG004 bedMethyl into DuckDB and run a few queries (row count,
        call distribution, coverage per chromosome).
        Notebook: `notebooks/duckdb-explore.py` (`uv add duckdb` first).
    - [ ] Cell 1: load with `read_csv(..., delim='\t', header=false, columns={...})`,
          naming the 18 bedMethyl columns (chrom, start, end, mod_code, score, strand,
          thick_start, thick_end, color, valid_cov, pct_modified, n_mod, n_canonical,
          n_othermod, n_delete, n_fail, n_diff, n_nocall).
    - [x] Cell 2: row count. Expected: 23,545,513.
    - [x] Cell 3: per `mod_code`: number of sites, mean % modified, median coverage.
          Expected: m 11.6 M sites / 59.6 % / 3×; h 11.6 M / 0.9 % / 3×; a 276 k / 4.6 % / 1×.
    - [x] Cell 4: per chromosome (5mC only): number of CpGs, mean coverage, mean 5mC.
          Expected: chr1 9.6×, chr2 5.5×, chrX 8.7× mean coverage.
    - [x] Optional: save as Parquet (`COPY meth TO 'data/HG004.parquet' (FORMAT parquet)`)
          and compare load times.
    - [ ] Add a coverage-threshold query: how many CpGs remain at ≥ 5×, ≥ 10×, ≥ 20×?
    - [ ] Write what you notice in `journal.md` (see the questions in `questions.md`).
  - [ ] Run the same queries locally on the private samples (outside this repo) and
        note in general terms how they differ from HG004 (size, coverage, noise).

## Week 2: Visualization and the related tools

- [ ] **6. Read Gosling**: L'Yi, Wang & Gehlenborg, *Gosling: A Grammar-based
      Toolkit for Scalable and Interactive Genomics Data Visualization* (VIS 2021).
      Focus on how multiple regions are handled. Note questions for Sehi.
- [ ] **7. Read about design study methodology**
  - [ ] Sedlmair, Meyer & Munzner, *Design Study Methodology: Reflections from
        the Trenches and the Stacks* (2012).
  - [ ] Brehmer & Munzner, *A Multi-Level Typology of Abstract Visualization Tasks* (2013).
- [ ] **8. Read 2 example design studies from genomics**, for example MizBee
      (Meyer et al., 2009) and Chromoscope (L'Yi et al., 2023). Note their structure.
- [ ] **9. Try the existing tools hands-on**: IGV (methylation coloring),
      methylartist or modbamtools, and optionally NanoMethViz.
  - [ ] For each, note what it can and can't do, and how fast it is.
  - [ ] Try one multi-region task (for example, methylation across 50 promoters)
        and record where each tool fails.

## Week 3: Interview and task abstraction

- [ ] **10. Prepare the interview with Veronika**: 10–15 questions about her
      current workflow, how she chooses regions, filtering, trust in calls,
      and what she would ask if queries were instant. Ask her to show real
      scripts and figures. Agree on recording.
- [ ] **11. Run the interview**: watch her work if possible; write up notes the same day.
      Keep notes with patient details **outside this repo**.
- [ ] **12. Extract 10–20 concrete tasks** in her own language.
- [ ] **13. Abstract the tasks** with the Brehmer & Munzner typology; group them;
      mark which ones existing tools can't support.
- [ ] **14. Review with supervisors**: a 1–2 page summary (data overview, tool gaps,
      abstract task list). Then check the task list with Veronika.

## Deliverables at the end of phase 1

- [ ] Reading log with about 8–10 papers
- [ ] Data summary
- [ ] Comparison of existing tools
- [ ] Interview notes (stored privately)
- [ ] Abstract task list, checked with Veronika
