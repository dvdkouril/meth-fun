# Plot types for methylation data

Common plots for ONT methylation data (bedMethyl / modBAM).
Examples are figures from existing tools, in `img/`.
Items without an image have no example yet.

## QC and distributions

- **% modified histogram**: per CpG, peaks near 0% and 100%; filtered by coverage.
- **Coverage histogram**: and coverage vs. % modified, to pick a min coverage.
- **Mod-type breakdown**: 5mC / 5hmC / unmodified / filtered counts.
- **Modification probability histogram**: per read call, to pick a threshold
  (`modkit sample-probs`). Needs modBAM.

  - ![](img/methylartist-scoredist.png) [methylartist](https://github.com/adamewing/methylartist), per-call LLR density with thresholds

## Genome tracks

- **Per-CpG track**: % modified as bars or points, with a coverage track.

  - ![](img/modbamtools-haplotypes.png) [modbamtools](https://github.com/rrazaghi/modbamtools), dots + smoothed line, with gene and ChIP tracks
- **Smoothed track**: rolling mean or LOESS over a locus.

  - ![](img/nanomethviz-gene.png) [NanoMethViz](https://github.com/shians/NanoMethViz), smoothed per group, with read heatmap
- **Read-level plot**: one row per read, CpGs colored by modification
  (methylartist, modbamtools, IGV). Needs modBAM.

  - ![](img/methylartist-locus.png) [methylartist](https://github.com/adamewing/methylartist), reads, CpG mapping, LLR, smoothed
- **Haplotype tracks**: HP1 vs. HP2; imprinting, X-inactivation. Needs phased data.

  - ![](img/methylartist-phased.png) [methylartist](https://github.com/adamewing/methylartist), PEG3 by haplotype
  - ![](img/modbamtools-haplotypes.png) [modbamtools](https://github.com/rrazaghi/modbamtools), reads split by haplotype

## Aggregates over regions

- **Metaplot**: mean methylation in bins around TSSs, scaled gene bodies,
  CpG islands with shores and shelves, repeats.

  - ![](img/nanomethviz-agg-genes.png) [NanoMethViz](https://github.com/shians/NanoMethViz), scaled gene bodies ±2 kb
  - ![](img/modkit-localise-ctcf.png) [modkit](https://github.com/nanoporetech/modkit), around CTCF sites
  - ![](img/methylartist-composite-l1.png) [methylartist](https://github.com/adamewing/methylartist), across L1 elements, one line per element
- **Region × bin heatmap**: e.g. one row per promoter, sorted or clustered.
- **Violin / box per annotation class**: promoter, gene body, intergenic,
  LINE/SINE/Alu, CpG density.

  - ![](img/methylartist-segplot-violin.png) [methylartist](https://github.com/adamewing/methylartist), violin per class
  - ![](img/methylartist-segplot-strip.png) [methylartist](https://github.com/adamewing/methylartist), strip per class

## Whole genome

- **Binned chromosome view**: ideogram heatmap or Manhattan-style; shows
  PMDs, centromeres, imprinted clusters.

  - ![](img/methylartist-region-chr22.png) [methylartist](https://github.com/adamewing/methylartist), whole chr22, smoothed, not an ideogram
- **Methylation vs. CpG density**: 2D density.

## Comparing samples

- **Sample A vs. B scatter**: per CpG or per region, as 2D density.
- **Volcano plot and DMR track**: DSS, `modkit dmr`.

  - ![](img/modkit-volcano.png) [modkit](https://github.com/nanoporetech/modkit), RNA mod sites between two cell lines
- **PCA / MDS, correlation heatmap**: across samples.

  - ![](img/nanomethviz-mds.png) [NanoMethViz](https://github.com/shians/NanoMethViz), MDS
- **Clustered heatmap**: most variable regions.

## Integrative

- **Methylation vs. expression**: e.g. promoter methylation vs. RNA-seq.
- **Methylation with SVs or allele-specific signal**: possible with long reads.

## Notes for this project

- Most aggregate plots are "select regions, then summarize": a direct fit for
  the region selection model.
- Existing tools make these static and locus-scoped; whole-genome views and
  metaplots linked by cross-filtering are the new part.
- Read-level and haplotype plots need modBAM; the rest work from bedMethyl. See [README](README.md#file-formats).
