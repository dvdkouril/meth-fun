# methylation

Exploring methylation data from nanopore sequencing.

## main idea
- .bedmethyl files are basically BED -> dataframe loadable by
  [oxbow](https://oxbow.readthedocs.io/en/latest/)
- transform to a dataframe / arrow
- duckdb will provide super fast querying
- my generalization of many ways to select regions on genome
- [mosaic](https://idl.uw.edu/mosaic/) will provide super fast interface to
  specify the queries

## biological motivation

When looking at methylation / modification data, you sometimes need to scope
down which regions of the genome you're analyzing, otherwise you get noise or
other factors that skew your analysis. Currently, it's not easy to specify the
genomic ranges of interest, as well as interactively explore the methylation
data to drive hypotheses about which regions might be worth exploring (loop).

## visualization novelties

- ability to explore very distant regions of the genome on a low level
- interactive visualization of methylation data across whole genome (existing
  tools mostly scoped down and static)
