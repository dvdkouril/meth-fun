# Existing tools

## Visualization

- **IGV**: genome browser that colors modBAM reads by modification.
  Browses but doesn't query; one locus at a time.
  - reads only below a visibility window (30 kb default), fetched by index;
    coverage is computed from loaded reads and disappears with them
  - zoomed out: separately prepared tracks (bigWig, TDF from `igvtools count`)
  - `colorBy: basemod2` colors every call (blue/red), `basemod` only modified
    ones; `groupBy: strand` splits reads into groups
  - [igv.js example](https://igv.org/web/release/3.5.0/examples/base-modifications.html):
    pre-cut 26 kb PacBio HG002 BAM with 5mC and 6mA
- **methplotlib**: Python; plots methylation over a given region.
  Region fixed up front; static output.
  - [github](https://github.com/wdecoster/methplotlib),
    [De Coster 2020 (Bioinformatics)](https://doi.org/10.1093/bioinformatics/btaa093)
- **methylartist**: Python CLI; locus plots and composite plots over many
  regions. Batch CLI; regions come from a prepared BED.
  - [github](https://github.com/adamewing/methylartist),
    [Cheetham 2022 (Bioinformatics)](https://academic.oup.com/bioinformatics/article/38/11/3109/6575433)
- **modbamtools**: Python CLI; per-region plots, can cluster reads by
  haplotype. One region per run; no genome-wide view.
  - [github](https://github.com/rrazaghi/modbamtools),
    [Razaghi 2022 (bioRxiv)](https://doi.org/10.1101/2022.07.07.499188)
- **NanoMethViz**: R/Bioconductor; plots around genes, aggregate profiles.
  R scripting; static plots.
  - [github](https://github.com/shians/NanoMethViz)

## Querying and statistics

- **modkit**: ONT CLI; makes bedMethyl, region summaries, DMRs.
  No visualization; one command per question.
  - [github](https://github.com/nanoporetech/modkit)
- **bedtools, methylKit, bsseq, DSS**: region operations and statistics.
  Scripts and tables; nothing shown on the genome.
