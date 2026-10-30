import marimo

__generated_with = "0.25.2"
app = marimo.App(width="medium")


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    # Loading a bedMethyl file

    bedMethyl (as written by [modkit](https://nanoporetech.github.io/modkit/intro_bedmethyl.html)) is a
    **headerless, tab-separated** text file — usually gzipped — with **18 columns**.
    Each row is one reference position **for one modification code**, so a CpG typically appears twice:
    once for `m` (5mC) and once for `h` (5hmC).

    | # | column | meaning |
    |---|---|---|
    | 1–3 | `chrom`, `start`, `end` | position (0-based, half-open) |
    | 4 | `mod_code` | `m` = 5mC, `h` = 5hmC, `a` = 6mA, … |
    | 5 | `score` | same as `n_valid_cov` |
    | 6 | `strand` | `+`, `-`, or `.` when strands are combined |
    | 7–9 | `thick_start`, `thick_end`, `color` | BED display fields, not useful for analysis |
    | 10 | `n_valid_cov` | reads that gave a valid call here |
    | 11 | `percent_modified` | `n_mod / n_valid_cov × 100` |
    | 12–14 | `n_mod`, `n_canonical`, `n_other_mod` | read counts per call |
    | 15–18 | `n_delete`, `n_fail`, `n_diff`, `n_nocall` | reads that didn't give a valid call |

    Because there's no header, we name the columns ourselves and give polars compact dtypes.
    """)
    return


@app.cell
def _():
    import marimo as mo
    import polars as pl
    import oxbow as ox

    return mo, ox, pl


@app.cell
def load_bedmethyl(pl):
    BEDMETHYL_PATH = "data/HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz"

    BEDMETHYL_SCHEMA = {
        "chrom": pl.Categorical,
        "start": pl.UInt32,
        "end": pl.UInt32,
        "mod_code": pl.Categorical,
        "score": pl.UInt32,
        "strand": pl.Categorical,
        "thick_start": pl.UInt32,
        "thick_end": pl.UInt32,
        "color": pl.String,
        "n_valid_cov": pl.UInt32,
        "percent_modified": pl.Float32,
        "n_mod": pl.UInt32,
        "n_canonical": pl.UInt32,
        "n_other_mod": pl.UInt32,
        "n_delete": pl.UInt32,
        "n_fail": pl.UInt32,
        "n_diff": pl.UInt32,
        "n_nocall": pl.UInt32,
    }

    meth = pl.read_csv(
        BEDMETHYL_PATH,
        separator="\t",
        has_header=False,
        new_columns=list(BEDMETHYL_SCHEMA),
        schema_overrides=BEDMETHYL_SCHEMA,
    ).drop("score", "thick_start", "thick_end", "color")
    meth
    return BEDMETHYL_PATH, meth


@app.cell(hide_code=True)
def _(meth, mo):
    mo.md(f"""
    Loaded **{meth.height:,}** rows, about **{meth.estimated_size("mb"):,.0f} MB** in memory.
    Polars decompresses the `.gz` automatically.
    """)
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ## The same file with oxbow

    [oxbow](https://oxbow.readthedocs.io/) reads genomic formats into Arrow. A bedMethyl file is a
    **BED9+9** file: the 9 standard BED columns (with `name` holding the mod code) followed by 9 custom
    columns. You give oxbow the custom ones as a `(base, {field: type})` schema, and it types the standard
    BED9 fields itself.
    """)
    return


@app.cell
def load_bedmethyl_oxbow(BEDMETHYL_PATH, ox, pl):
    BEDMETHYL_OXBOW_SCHEMA = (
        "bed9",
        {
            "n_valid_cov": "u32",
            "percent_modified": "f32",
            "n_mod": "u32",
            "n_canonical": "u32",
            "n_other_mod": "u32",
            "n_delete": "u32",
            "n_fail": "u32",
            "n_diff": "u32",
            "n_nocall": "u32",
        },
    )

    meth_ds = ox.from_bed(
        BEDMETHYL_PATH,
        bed_schema=BEDMETHYL_OXBOW_SCHEMA,
        fields=["chrom", "start", "end", "name", "n_valid_cov", "percent_modified", "n_mod", "n_canonical"],
    )

    # The first record batch (131,072 rows), without reading the whole file
    pl.from_arrow(next(meth_ds.batches()))
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    Some things to know when using oxbow on this file:

    - **Full reads are slower than `pl.read_csv`.** Reading all 23.5M rows with `meth_ds.pl()` takes about 11 s,
      compared with about 1.5 s for the polars read above. Oxbow is worth it for **region queries**, not full loads.
    - **Region queries need a tabix index.** The file is already BGZF-compressed, but there's no `.tbi` next to it.
      Once `*.bedmethyl.gz.tbi` exists, oxbow picks it up automatically and
      `meth_ds.regions("chr7:27,100,000-27,300,000").pl()` reads only that slice.
    - **`meth_ds.pl(lazy=True)` currently fails** with oxbow 0.8.2 and polars 2.1
      (`expected a polars.DataFrame; got Series`). Use eager `.pl()` or `.batches()` for now.
    - `strand` is `.` in this file (strands combined), which oxbow reads as null.
    """)
    return


if __name__ == "__main__":
    app.run()
