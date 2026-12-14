# methylation data research

## gap

Methylation data has a value at every base. That's too fine to read directly,
so analysis depends on filtering it down to the regions that matter.

Existing tools either show the data on the genome without querying it, or
query it away from the genome (see [tools](#tools)). What's missing is doing
both together: filtering interactively and seeing the result on the reference
genome right away.

The main gap = ability to specify potentially many regions of interest, in a
flexible manner.

## idea

- **Region selection model**: composable selections that compile to SQL.
  - annotation: promoters, CpG islands, gene bodies, repeats
  - coordinates: loci, uploaded BED
  - values: coverage, % modified, variance across samples
  - derived: flanks, windows, DMRs
  - set operations over all of the above
- **Genome view**: a new Mosaic view, linked to the other views by
  cross-filtering.
- **Stack**: bedMethyl → Parquet → DuckDB → Mosaic.

## open questions

- Multiple samples from the start (long table with a `sample` column)?
- Is aggregated data enough, or will users need per-read detail from modBAM?
- Which 2–3 real biological questions does this need to answer?

## file formats

Two important file formats:
- modBAM
    - plain BAM (aligned reads) plus per-read tags: `MM` (which bases carry a
      modification call) and `ML` (probability of each call)
    - keeps single molecules: which calls co-occur on the same read
    - shown as a pileup with CpGs colored by call, like IGV's "color by base
      modification": read-level and haplotype plots in [plots](plots.md)
- bedMethyl
    - the modBAM pileup collapsed per position (`modkit pileup`)
    - modBAM : bedMethyl is like BAM : coverage track
    - loses which calls sit on the same molecule: 50% can mean every read is
      half methylated, or half the reads fully methylated (cell mix, imprinting)
    - shown as per-CpG tracks, smoothed lines, and all region aggregates
    - BED9 + 9 count columns (modkit, tab-separated):
        - `name` is the mod code (`m` = 5mC, `h` = 5hmC), `score` is valid
          coverage, `strand` is `.` when strands are combined
        - 10–18: `Nvalid_cov`, `percent_modified` (`Nmod / Nvalid_cov`),
          `Nmod`, `Ncanonical`, `Nother_mod`, `Ndelete`, `Nfail`, `Ndiff`,
          `Nnocall`
    - one row per CpG per mod code: `m` and `h` rows share coordinates and
      coverage, so filter or pivot on `name`
    - older modkit versions used spaces for columns 10–18; our file is all tabs

## tools

Details and links in [tools](tools.md).

- **Show it on the genome, without querying it**: IGV, methplotlib,
  methylartist, modbamtools, NanoMethViz. Static or browsing views, one locus
  at a time.
- **Query it, away from the genome**: modkit, bedtools, methylKit, bsseq, DSS.
  Tables and summaries; each change means rerunning a script.

## plots

Catalog with examples in [plots](plots.md).

- QC and distributions: % modified, coverage, call probability histograms.
- Genome views: per-CpG, smoothed, read-level, per-haplotype tracks at a
  locus; binned views of whole chromosomes.
- Aggregates over regions: metaplots, region × bin heatmaps, violins per
  annotation class.
- Sample comparison (scatter, volcano, PCA), integrative.
- Most aggregates are "select regions, then summarize": a direct fit for the
  region selection model.
- Existing tools make these static and locus-scoped; whole-genome views and
  metaplots linked by cross-filtering are the new part.

## sources

- Write up of the whole protocol:
  <https://nanoporetech.com/document/reduced-representation-methylation-multiplex-sequencing-v14>
- Sample data: <https://epi2me.nanoporetech.com/dataindex/>
