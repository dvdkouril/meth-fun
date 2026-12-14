# Plot types for methylation data

Common plots for ONT methylation data (bedMethyl / modBAM).
Read-level and haplotype plots need modBAM; the rest work from bedMethyl
(see [file formats](README.md#file-formats)).
Examples are figures from existing tools, in `img/`, shown below each section
in the order they are listed.

Tools: [methylartist](https://github.com/adamewing/methylartist),
[modbamtools](https://github.com/rrazaghi/modbamtools),
[NanoMethViz](https://github.com/shians/NanoMethViz),
[modkit](https://github.com/nanoporetech/modkit).

## QC and distributions

- **% modified histogram**: per CpG, peaks near 0% and 100%; filtered by coverage.
- **Coverage histogram**: and coverage vs. % modified, to pick a min coverage.
- **Mod-type breakdown**: 5mC / 5hmC / unmodified / filtered counts.
- **Modification probability histogram**: per read call, to pick a threshold
  (`modkit sample-probs`). Needs modBAM.
  - methylartist: per-call LLR density with thresholds

<p>
  <img src="img/methylartist-scoredist.png" height="180" title="methylartist: per-call LLR density">
</p>

## Genome views

Locus scale:

- **Per-CpG track**: % modified as bars or points, with a coverage track.
  - modbamtools: dots + smoothed line, with gene and ChIP tracks
- **Smoothed track**: rolling mean or LOESS over a locus.
  - NanoMethViz: smoothed per group, with read heatmap
- **Read-level plot**: one row per read, CpGs colored by modification
  (methylartist, modbamtools, IGV). Needs modBAM.
  - methylartist: reads, CpG mapping, LLR, smoothed
- **Haplotype tracks**: HP1 vs. HP2; imprinting, X-inactivation. Needs phased data.
  - methylartist: PEG3 by haplotype
  - modbamtools: reads split by haplotype (same figure as per-CpG track)

<p>
  <img src="img/modbamtools-haplotypes.png" height="180" title="modbamtools: per-CpG and haplotype tracks">
  <img src="img/nanomethviz-gene.png" height="180" title="NanoMethViz: smoothed track">
  <img src="img/methylartist-locus.png" height="180" title="methylartist: read-level plot">
  <img src="img/methylartist-phased.png" height="180" title="methylartist: PEG3 by haplotype">
</p>

Chromosome / genome scale:

- **Binned chromosome view**: ideogram heatmap or Manhattan-style; shows
  PMDs, centromeres, imprinted clusters.
  - methylartist: whole chr22, smoothed, not an ideogram
- **Methylation vs. CpG density**: 2D density.

<p>
  <img src="img/methylartist-region-chr22.png" height="180" title="methylartist: whole chr22">
</p>

## Aggregates over regions

- **Metaplot**: mean methylation in bins around TSSs, scaled gene bodies,
  CpG islands with shores and shelves, repeats.
  - NanoMethViz: scaled gene bodies ±2 kb
  - modkit: around CTCF sites
  - methylartist: across L1 elements, one line per element
- **Region × bin heatmap**: e.g. one row per promoter, sorted or clustered.
- **Violin / box per annotation class**: promoter, gene body, intergenic,
  LINE/SINE/Alu, CpG density.
  - methylartist: violin per class
  - methylartist: strip per class

<p>
  <img src="img/nanomethviz-agg-genes.png" height="180" title="NanoMethViz: scaled gene bodies">
  <img src="img/modkit-localise-ctcf.png" height="180" title="modkit: around CTCF sites">
  <img src="img/methylartist-composite-l1.png" height="180" title="methylartist: L1 composite">
  <img src="img/methylartist-segplot-violin.png" height="180" title="methylartist: violin per class">
  <img src="img/methylartist-segplot-strip.png" height="180" title="methylartist: strip per class">
</p>

## Comparing samples

- **Sample A vs. B scatter**: per CpG or per region, as 2D density.
- **Volcano plot and DMR track**: DSS, `modkit dmr`.
  - modkit: RNA mod sites between two cell lines
- **PCA / MDS, correlation heatmap**: across samples.
  - NanoMethViz: MDS
- **Clustered heatmap**: most variable regions.

<p>
  <img src="img/modkit-volcano.png" height="180" title="modkit: volcano">
  <img src="img/nanomethviz-mds.png" height="180" title="NanoMethViz: MDS">
</p>

## Integrative

- **Methylation vs. expression**: e.g. promoter methylation vs. RNA-seq.
- **Methylation with SVs or allele-specific signal**: possible with long reads.
