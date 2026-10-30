import marimo

__generated_with = "0.25.2"
app = marimo.App(width="medium")


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    # bedMethyl exploration

    `HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz` — EPI2ME `wf-human-variation` (modkit) output for HG004,
    one row per reference CpG **per modification code** (`m` = 5mC, `h` = 5hmC).

    Column spec: [modkit bedMethyl](https://nanoporetech.github.io/modkit/intro_bedmethyl.html).
    Dropped on load: `score` (= `n_valid_cov`), `thickStart`/`thickEnd`, `color`.
    """)
    return


@app.cell
def _():
    import marimo as mo
    import polars as pl
    import altair as alt

    return alt, mo, pl


@app.cell
def load_bedmethyl(pl):
    BEDMETHYL_PATH = "data/HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz"

    BEDMETHYL_COLUMNS = {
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
        new_columns=list(BEDMETHYL_COLUMNS),
        schema_overrides=BEDMETHYL_COLUMNS,
    ).drop("score", "thick_start", "thick_end", "color")
    meth
    return (meth,)


@app.cell
def constants(meth, pl):
    MOD_LABELS = {"m": "5mC", "h": "5hmC", "a": "6mA"}
    MOD_COLORS = {"5mC": "#2a78d6", "5hmC": "#eb6834"}
    CHROM_ORDER = [f"chr{i}" for i in range(1, 23)] + ["chrX", "chrY", "chrM"]

    # h and m rows share coverage at each CpG, so per-site stats come from the m rows
    cpg_5mc = meth.filter(pl.col("mod_code") == "m")
    return CHROM_ORDER, MOD_COLORS, MOD_LABELS, cpg_5mc


@app.cell
def mod_summary(MOD_LABELS, meth, pl):
    mod_summary = (
        meth.group_by("mod_code")
        .agg(
            pl.len().alias("sites"),
            pl.col("n_valid_cov").median().alias("median_coverage"),
            (pl.col("n_valid_cov") >= 10).sum().alias("sites_cov_ge_10"),
            pl.col("percent_modified").mean().round(2).alias("mean_pct_modified"),
        )
        .with_columns(pl.col("mod_code").cast(pl.String).replace(MOD_LABELS).alias("modification"))
        .select("modification", pl.exclude("modification"))
        .sort("sites", descending=True)
    )
    mod_summary
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ## Coverage

    Valid coverage per CpG (`n_valid_cov`). The run is shallow — most CpGs are covered by only a handful of reads,
    which matters for how much to trust any single site's `percent_modified`.
    """)
    return


@app.cell
def coverage_hist(MOD_COLORS, alt, cpg_5mc, pl):
    COV_CAP = 60

    coverage_hist = (
        cpg_5mc.select(pl.col("n_valid_cov").clip(upper_bound=COV_CAP).alias("coverage"))
        .group_by("coverage")
        .len("cpgs")
        .with_columns(
            (pl.col("coverage") - 0.5).alias("bin_start"),
            (pl.col("coverage") + 0.5).alias("bin_end"),
            pl.when(pl.col("coverage") == COV_CAP)
            .then(pl.lit(f"≥{COV_CAP}×"))
            .otherwise(pl.col("coverage").cast(pl.String) + "×")
            .alias("coverage_label"),
        )
    )

    alt.Chart(coverage_hist, title="CpGs by valid coverage").mark_bar(
        color=MOD_COLORS["5mC"], cornerRadiusTopLeft=2, cornerRadiusTopRight=2
    ).encode(
        x=alt.X("bin_start:Q", title=f"Valid coverage (reads, capped at {COV_CAP})", scale=alt.Scale(domain=[0.5, COV_CAP + 0.5])),
        x2="bin_end:Q",
        y=alt.Y("cpgs:Q", title="CpGs"),
        tooltip=[
            alt.Tooltip("coverage_label:N", title="Coverage"),
            alt.Tooltip("cpgs:Q", title="CpGs", format=","),
        ],
    ).properties(width="container", height=260)
    return


@app.cell(hide_code=True)
def min_cov_slider(mo):
    min_cov = mo.ui.slider(1, 50, value=10, step=1, label="Minimum valid coverage", show_value=True)
    mo.md(
        f"""
        ## Modification levels

        Restrict to CpGs with at least this many valid reads: {min_cov}
        """
    )
    return (min_cov,)


@app.cell
def sites_filtered(MOD_LABELS, meth, min_cov, mo, pl):
    sites_filtered = meth.filter(
        pl.col("mod_code").is_in(["m", "h"]) & (pl.col("n_valid_cov") >= min_cov.value)
    ).with_columns(pl.col("mod_code").cast(pl.String).replace(MOD_LABELS).alias("modification"))

    mo.md(f"**{sites_filtered.height // 2:,}** CpGs pass ≥{min_cov.value}× coverage.")
    return (sites_filtered,)


@app.cell
def pct_hist(MOD_COLORS, alt, pl, sites_filtered):
    PCT_BIN = 5

    pct_hist = (
        sites_filtered.with_columns(
            (pl.col("percent_modified") // PCT_BIN).clip(upper_bound=100 // PCT_BIN - 1).cast(pl.Int32).mul(PCT_BIN).alias("bin_start")
        )
        .group_by("modification", "bin_start")
        .len("cpgs")
        .with_columns(
            (pl.col("bin_start") + PCT_BIN).alias("bin_end"),
            (pl.col("cpgs") / pl.col("cpgs").sum().over("modification")).alias("fraction"),
        )
    )

    def _pct_chart(modification):
        return (
            alt.Chart(pct_hist.filter(pl.col("modification") == modification), title=f"{modification} level per CpG")
            .mark_bar(color=MOD_COLORS[modification], cornerRadiusTopLeft=2, cornerRadiusTopRight=2)
            .encode(
                x=alt.X("bin_start:Q", title="% of reads modified", scale=alt.Scale(domain=[0, 100])),
                x2="bin_end:Q",
                y=alt.Y("fraction:Q", title="Fraction of CpGs", axis=alt.Axis(format="%")),
                tooltip=[
                    alt.Tooltip("bin_start:Q", title="From %"),
                    alt.Tooltip("bin_end:Q", title="To %"),
                    alt.Tooltip("cpgs:Q", title="CpGs", format=","),
                    alt.Tooltip("fraction:Q", title="Fraction", format=".1%"),
                ],
            )
            .properties(width=320, height=220)
        )

    _pct_chart("5mC") | _pct_chart("5hmC")
    return


@app.cell
def chrom_levels(CHROM_ORDER, MOD_COLORS, alt, pl, sites_filtered):
    chrom_levels = (
        sites_filtered.group_by("chrom", "modification")
        .agg(
            pl.col("percent_modified").mean().alias("mean_pct"),
            pl.len().alias("cpgs"),
        )
        .with_columns(pl.col("chrom").cast(pl.String))
    )

    alt.Chart(chrom_levels.filter(pl.col("modification") == "5mC"), title="Mean 5mC level per chromosome").mark_bar(
        color=MOD_COLORS["5mC"], cornerRadiusTopLeft=4, cornerRadiusTopRight=4
    ).encode(
        x=alt.X("chrom:N", sort=CHROM_ORDER, title=None),
        y=alt.Y("mean_pct:Q", title="Mean % modified", scale=alt.Scale(domain=[0, 100])),
        tooltip=[
            alt.Tooltip("chrom:N", title="Chromosome"),
            alt.Tooltip("mean_pct:Q", title="Mean 5mC %", format=".1f"),
            alt.Tooltip("cpgs:Q", title="CpGs", format=","),
        ],
    ).properties(width="container", height=240)
    return


if __name__ == "__main__":
    app.run()
