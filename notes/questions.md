# Open questions

Collect questions as they come up and go through them in meetings.
Move answered ones to the bottom with the answer and date.

## For David

- [ ] Is the HG004 file from ONT Open Data giab_2025.01 / PAY87778 the same one you used?
- [ ] OK to raise the marimo minimum to `>=0.26` in `pyproject.toml` (needed for marimo pair)?
- [ ] Collaborator access or a fork?
- [ ] Python notebooks first, or start with Mosaic/JS early?

## For Veronika

- [ ] What should the interview cover now that the data questions are answered?
      (workflow, region choice, filtering, trust in calls)

## For Sehi

-

## For Vojta

- [ ] Which venue and timeline are we aiming for (VIS 2027 short paper or workshop,
      Bioinformatics, or VIS 2028)?

## From the code / data

- (from `research/direction.md`) Multiple samples from the start?
- (from `research/direction.md`) Is aggregated data (bedMethyl) enough, or do we
  need per-read detail (modBAM)?
- (from `research/direction.md`) Which 2–3 biological questions must the tool answer?
- (HG004 DuckDB) Median coverage is only 3×. Which coverage threshold is sensible
  as a default filter, and how much of the genome remains above it?
- (HG004 DuckDB) Why does mean coverage differ so much between chromosomes
  (chr1 9.6× vs chr2 5.5×)? Run effect, mapping, or something in the data?
- (HG004 DuckDB) 6mA calls appear in human DNA (276 k sites). Filter them out by default?
- (HG004 DuckDB) How does the coverage of my own samples compare?

---

## Answered

- **What data do we have?** (2026-12-07) 3 DLBCL patients + 1 control, sequenced
  with nanopore. Already processed through my own pipeline (basecalling,
  methylation calling); bedMethyl files exist.
- **Where can the data be stored and processed?** (2026-12-07) The patient data is
  secure and stays out of this repo and any public demo. Development and testing
  use public ONT data: HG004 (NA24143) bedMethyl and modBAM files from the
  Oxford Nanopore Open Data AWS S3 bucket and the Genome in a Bottle repositories.
