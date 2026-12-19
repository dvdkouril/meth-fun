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

Second gap: read-level data across zoom levels.
- Fetching one region of a huge file is solved for every format (`.bai`,
  `.crai`, tabix, bigWig/bigBed R-trees), also over HTTP range requests.
- Multiscale summaries are solved only for data that reduces per bin: signal
  (bigWig, TDF), intervals (bigBed), Hi-C matrices (`.mcool`).
- Reads aren't: IGV and JBrowse show them only below a visibility window
  (~30 kb); zoomed out you get a separately prepared average track.
- Averages lose how molecules differ (PEG3: ~50% average, but reads are
  either mostly methylated or mostly not).
- Open part is the representation: what summary of many reads keeps that
  difference visible when zoomed out (per-bin histograms of read
  methylation, or count/sum/sum of squares over reads like bigWig zoom
  levels).

## idea

- **Region selection model**: composable selections that compile to SQL.
  - annotation: promoters, CpG islands, gene bodies, repeats
  - coordinates: loci, uploaded BED
  - values: coverage, % modified, variance across samples
  - derived: flanks, windows, DMRs
  - set operations over all of the above
- **Genome view**: a new Mosaic view, linked to the other views by
  cross-filtering.
- **Read-level view**: modBAM reads as rows, CpG calls colored, navigable
  from a locus toward the whole genome. First version in `read-view/`.
- **Stack**: separate components, combined in marimo notebooks before any app.
  - extraction: pysam per region, modkit for full passes
  - query: DuckDB over Parquet (local or S3)
  - linking views: Mosaic; Selections are SQL predicates
  - genome view rendering: TypeScript + WebGPU, later wrapped in anywidget

## open questions

- Multiple samples from the start (long table with a `sample` column)?
- Is aggregated data enough, or will users need per-read detail from modBAM?
- Which 2–3 real biological questions does this need to answer?
- What should zoomed-out read data look like (see [gap](#gap))?
- Read order: packed by position now; by haplotype or methylation instead?

## file formats

Two important file formats:
- modBAM
    - plain BAM (aligned reads) plus per-read tags: `MM` (which bases carry a
      modification call) and `ML` (probability of each call)
    - a convention, not a format: plain `.bam` (or `.cram`) files, recognized
      only by the tags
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

Example data: GIAB HG004 (human, Ashkenazi trio mother), ONT R10.4.1 sup,
flowcell PAY87778, from the public `ont-open-data` S3 bucket
(`giab_2025.01`, no credentials; `aws s3 ls --no-sign-request`):
- modBAM: [calls.sorted.bam](https://ont-open-data.s3.amazonaws.com/giab_2025.01/basecalling/sup/HG004/PAY87778/calls.sorted.bam)
  (+ `.bai`)
    - 95 GB, aligned to GRCh38; `MM`/`ML` carry 5mC, 5hmC, 6mA
    - indexed, so fetch only a region over HTTPS (htslib/pysam/oxbow) instead
      of downloading it all
    - the haplotagged CRAM in `analysis/wf-human-variation/` adds `HP` tags,
      but streaming it from S3 failed with CRC errors
- bedMethyl: [SAMPLE.wf_mods.ungrouped.bedmethyl.gz](https://ont-open-data.s3.amazonaws.com/giab_2025.01/analysis/wf-human-variation/sup/HG004/PAY87778/output/SAMPLE.wf_mods.ungrouped.bedmethyl.gz)
    - 200 MB, `wf-human-variation` output from the same reads; this is
      `data/HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz`
    - `ungrouped` = only reads not assigned to a haplotype, not the full
      pileup: coverage 1–2 at the PEG3 DMR vs. ~26 reads in the BAM
    - `.1` / `.2` files next to it (~570 MB each) are the per-haplotype
      pileups and hold most of the signal

Summary formats with built-in zoom levels (UCSC "BBI" layout):
- bigBed: binary, indexed, compressed BED (`bedToBigBed`)
- bigWig: a numeric value along the genome, e.g. % methylation
  (`bedGraphToBigWig`); each zoom level stores count, min, max, sum and sum
  of squares per bin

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
