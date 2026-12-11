# methylation data research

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

## visualization tools

- methplotlib
    - [github](https://github.com/wdecoster/methplotlib)
    - [De Coster 2020 (Bioinformatics)](https://doi.org/10.1093/bioinformatics/btaa093)
- methylartist
    - [github](https://github.com/adamewing/methylartist)
    - [Cheetham 2022 (Bioinformatics)](https://academic.oup.com/bioinformatics/article/38/11/3109/6575433)
- nanomethviz
    - R
- modbamtools
    - [github](https://github.com/rrazaghi/modbamtools)
    - [Razaghi 2022 (bioRxiv)](https://doi.org/10.1101/2022.07.07.499188)
- igv

Kinda cool write up of the whole protocol:
<https://nanoporetech.com/document/reduced-representation-methylation-multiplex-sequencing-v14>

This should be a prominent source of sample data: <https://epi2me.nanoporetech.com/dataindex/>

## notes

- [Direction](direction.md)
- [Plot types](plots.md)
