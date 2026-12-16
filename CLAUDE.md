@AGENTS.md

# CLAUDE.md

Context for Claude Code sessions in this repository.

## Project

An interactive, very fast visualization tool for exploring nanopore methylation data.
It is Lucka's main research project and the basis for her first-author paper.
Possible venues: IEEE VIS (design study) or Bioinformatics (Application Note).

**Main contribution (to be sharpened):** flexible selections across many genomic
locations, such as promoters, CpG islands, gene bodies, uploaded BED files,
coverage and methylation thresholds, and set operations between them. The
selections compile to SQL and drive linked views. See `research/README.md`.

**Biological motivation:** with a medical genomics group, we ask whether methylation
data can help predict remission in lymphoma (DLBCL) patients. There are few
samples, so the tool supports close inspection and generating hypotheses rather
than statistical testing. Nanopore methylation data is noisy, so knowing where
to look and what to filter out is a central task.

**Planned stack:** bedMethyl (modkit output) → Parquet → DuckDB → Mosaic (linked views).
Later: a public demo with public data, and a Jupyter widget.

## People

- Lucka: first author; strong in biology, comfortable with Python, newer to
  visualization research and web development.
- David Kouřil: development help (web) and supervision; owns this repo.
- Vojta: supervisor, last author.
- Sehi L'Yi: external advisor on genomics visualization (Gosling).
- Veronika Navrkalová: domain collaborator (medical genomics).

## Current state of the code

- `meth-data-test.py`, `load-bedmethyl.py`: marimo notebooks (polars, Altair)
  exploring one bedMethyl file (HG004). No DuckDB or Mosaic code yet.
- Python ≥ 3.14, managed with `uv` (`uv sync`, `uv run marimo edit <file>`).
- Data lives in `data/`, which is git-ignored.

## Working in notebooks: marimo pair

We work on the marimo notebooks together with Claude Code through **marimo pair**
(https://docs.marimo.io/guides/generate_with_ai/marimo_pair/). Claude connects
to the running notebook, can inspect variables and the loaded data, tries code
in a scratchpad first, and then edits the notebook while Lucka watches and edits too.

- Requires marimo ≥ 0.26 (`pyproject.toml` currently says `>=0.25.2`; check
  `uv run marimo --version`).
- Install once (in WSL):
  `claude plugin marketplace add marimo-team/marimo-pair` and
  `claude plugin install marimo-pair@marimo-pair`
- Start a session: `/marimo-pair with me on meth-data-test.py`
- Connect to an already-running notebook: in marimo, Actions → "Pair an agent"
  → copy the command and run it in the terminal.
- Prefer working through marimo pair over editing notebook `.py` files blindly,
  so changes are run and checked against the loaded data.

## Data

- **Development and the public demo:** public ONT data only. HG004 (NA24143)
  bedMethyl and modBAM files from the Oxford Nanopore Open Data AWS S3 bucket
  and the Genome in a Bottle repositories.
- **Real study data:** 3 DLBCL patients + 1 control, nanopore, already processed
  (basecalling, methylation calling, bedMethyl). These are secure data: never
  copy them into this repo, never reference their paths or IDs in code or notes
  here, and never use them in the public demo.
- Code should work for any bedMethyl file, so the same tool runs on the private
  data locally.

## Working conventions

- Lucka works on her own branch (`lucka_dev`), not on `main`.
- Development happens in WSL (Linux), in `~/nanopore_visualisation_tool/meth-fun`.
- Task list: `notes/tasks.md`. Journal: `notes/journal.md`. Reading log:
  `notes/reading-log.md`. Open questions: `notes/questions.md`.
- When a task is finished, tick it in `notes/tasks.md` and add a dated line
  to `notes/journal.md`.
- **Never commit data or patient information.** This repo is public. No clinical
  data, patient or sample identifiers, or interview content about patients.
  Keep those outside the repo.

## Current phase

Weeks 1–3: understand the problem. This means reading (Mosaic, DuckDB, Gosling,
design study methodology), comparing existing tools, interviewing the domain
collaborator, and producing an abstract task list.
