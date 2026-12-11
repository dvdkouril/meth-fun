# Direction

## Gap

Methylation data has a value at every base. That's too fine to read directly,
so analysis depends on filtering it down to the regions that matter.

Existing tools do one of two things:

- **Show it on the genome, without querying it**: IGV, methplotlib,
  methylartist, modbamtools. They give static or browsing views, one locus at a
  time.
- **Query it, away from the genome**: modkit, bedtools, Bioconductor. They
  produce tables and summaries, and each change means rerunning a script.

What's missing is doing both together: filtering interactively and seeing the
result on the reference genome right away.

The main gap = ability to specify potentially many regions of interest, in a
flexible manner.

## Existing tools

- **IGV**: genome browser that colors modBAM reads by modification.
  Browses but doesn't query; one locus at a time.
- **methplotlib**: Python; plots methylation over a given region.
  Region fixed up front; static output.
- **methylartist**: Python CLI; locus plots and composite plots over many
  regions. Batch CLI; regions come from a prepared BED.
- **modbamtools**: Python CLI; per-region plots, can cluster reads by
  haplotype. One region per run; no genome-wide view.
- **NanoMethViz**: R/Bioconductor; plots around genes, aggregate profiles.
  R scripting; static plots.
- **modkit**: ONT CLI; makes bedMethyl, region summaries, DMRs.
  No visualization; one command per question.
- **bedtools, methylKit, bsseq, DSS**: region operations and statistics.
  Scripts and tables; nothing shown on the genome.

## Idea

- **Region selection model**: composable selections that compile to SQL.
  - annotation: promoters, CpG islands, gene bodies, repeats
  - coordinates: loci, uploaded BED
  - values: coverage, % modified, variance across samples
  - derived: flanks, windows, DMRs
  - set operations over all of the above
- **Genome view**: a new Mosaic view, linked to the other views by
  cross-filtering.
- **Stack**: bedMethyl → Parquet → DuckDB → Mosaic.

## Open questions

- Multiple samples from the start (long table with a `sample` column)?
- Is aggregated data enough, or will users need per-read detail from modBAM?
- Which 2–3 real biological questions does this need to answer?
