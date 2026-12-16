import marimo

__generated_with = "0.25.2"
app = marimo.App(width="medium")


@app.cell
def _():
    import duckdb

    con = duckdb.connect()
    con.sql("""
    CREATE OR REPLACE TABLE meth AS
    SELECT * FROM read_csv('data/HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz',
      delim='\t', header=false, columns={
        'chrom':'VARCHAR','start':'BIGINT','end':'BIGINT','mod_code':'VARCHAR',
        'score':'INTEGER','strand':'VARCHAR','thick_start':'BIGINT','thick_end':'BIGINT',
        'color':'VARCHAR','valid_cov':'INTEGER','pct_modified':'DOUBLE','n_mod':'INTEGER',
        'n_canonical':'INTEGER','n_othermod':'INTEGER','n_delete':'INTEGER',
        'n_fail':'INTEGER','n_diff':'INTEGER','n_nocall':'INTEGER'})
    """)
    return con, duckdb


@app.cell
def _(con):
    con.sql("SELECT count(*) AS n_rows FROM meth").df()
    return


@app.cell
def _(con):
    con.sql("""
    SELECT mod_code, count(*) AS n_sites,
           round(avg(pct_modified), 1) AS mean_pct,
           median(valid_cov) AS median_cov
    FROM meth GROUP BY mod_code ORDER BY mod_code
    """).df()
    return


@app.cell
def _(con):
    # coverage and 5mC per chromosome; m rows only, since h rows share coverage with m at each CpG
    con.sql("""
    SELECT chrom,
           count(*) AS n_cpgs,
           round(avg(valid_cov), 1) AS mean_cov,
           median(valid_cov) AS median_cov,
           round(100 * avg((valid_cov >= 10)::INT), 1) AS pct_cov_ge_10,
           round(avg(pct_modified), 1) AS mean_pct_5mc
    FROM meth
    WHERE mod_code = 'm'
    GROUP BY chrom
    ORDER BY n_cpgs DESC
    """).df()
    return


@app.cell
def _(con):
    # how many CpGs remain at each coverage threshold (m rows = one per CpG)
    con.sql("""
    SELECT t.min_cov,
           count(*) FILTER (WHERE m.valid_cov >= t.min_cov) AS n_cpgs,
           round(100 * n_cpgs / count(*), 1) AS pct_of_cpgs
    FROM meth AS m
    CROSS JOIN (VALUES (1), (5), (10), (20)) AS t(min_cov)
    WHERE m.mod_code = 'm'
    GROUP BY t.min_cov
    ORDER BY t.min_cov
    """).df()
    return


@app.cell
def _(con, mo):
    import os
    import time

    PARQUET_PATH = "data/HG004.parquet"

    _t = time.perf_counter()
    con.sql(f"COPY meth TO '{PARQUET_PATH}' (FORMAT parquet)")
    _write_s = time.perf_counter() - _t

    _gz_mb = os.path.getsize("data/HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz") / 1e6
    _pq_mb = os.path.getsize(PARQUET_PATH) / 1e6
    mo.md(
        f"Wrote `{PARQUET_PATH}` in **{_write_s:.1f} s**. "
        f"Size: gzip bedMethyl {_gz_mb:.0f} MB, Parquet {_pq_mb:.0f} MB."
    )
    return PARQUET_PATH, time


@app.cell
def _(PARQUET_PATH, duckdb, mo, time):
    # load times: gzip bedMethyl vs Parquet, each into a fresh in-memory DuckDB
    GZ_SOURCE = """read_csv('data/HG004_sup_PAY87778.wf_mods.ungrouped.bedmethyl.gz',
      delim='\t', header=false, columns={
        'chrom':'VARCHAR','start':'BIGINT','end':'BIGINT','mod_code':'VARCHAR',
        'score':'INTEGER','strand':'VARCHAR','thick_start':'BIGINT','thick_end':'BIGINT',
        'color':'VARCHAR','valid_cov':'INTEGER','pct_modified':'DOUBLE','n_mod':'INTEGER',
        'n_canonical':'INTEGER','n_othermod':'INTEGER','n_delete':'INTEGER',
        'n_fail':'INTEGER','n_diff':'INTEGER','n_nocall':'INTEGER'})"""

    def _time_sql(sql):
        _c = duckdb.connect()
        _t = time.perf_counter()
        _c.sql(sql)
        _elapsed = time.perf_counter() - _t
        _c.close()
        return round(_elapsed, 2)

    _mod_query = "SELECT mod_code, count(*), avg(pct_modified) FROM {} GROUP BY mod_code"

    load_times = [
        {"step": "load whole table", "source": "gzip bedMethyl",
         "seconds": _time_sql(f"CREATE TABLE meth AS SELECT * FROM {GZ_SOURCE}")},
        {"step": "load whole table", "source": "Parquet",
         "seconds": _time_sql(f"CREATE TABLE meth AS SELECT * FROM '{PARQUET_PATH}'")},
        {"step": "per mod_code query, no loading", "source": "gzip bedMethyl",
         "seconds": _time_sql(f"CREATE TABLE r AS {_mod_query.format(GZ_SOURCE)}")},
        {"step": "per mod_code query, no loading", "source": "Parquet",
         "seconds": _time_sql(f"CREATE TABLE r AS {_mod_query.format(repr(PARQUET_PATH))}")},
    ]
    mo.ui.table(load_times, selection=None)
    return


@app.cell(hide_code=True)
def _(mo):
    mo.md(r"""
    ## A Mosaic idea in marimo: a brush that filters another chart

    Brush a coverage range in the first chart. The brush becomes a SQL `WHERE`
    clause, and DuckDB recomputes the % modified histogram for only those CpGs.
    In Mosaic, the coordinator does this for every linked view.
    """)
    return


@app.cell
def _(alt, con, mo):
    coverage_bins = con.sql("""
    SELECT least(valid_cov, 60) AS coverage, count(*) AS cpgs
    FROM meth
    WHERE mod_code = 'm'
    GROUP BY coverage
    ORDER BY coverage
    """).df()

    _brush = alt.selection_interval(encodings=["x"], name="coverage_brush")

    coverage_chart = mo.ui.altair_chart(
        alt.Chart(coverage_bins, title="CpGs by valid coverage (60 = 60 or more)")
        .mark_bar()
        .encode(
            x=alt.X("coverage:Q", title="valid coverage"),
            y=alt.Y("cpgs:Q", title="CpGs"),
        )
        .add_params(_brush)
        .properties(width=500, height=180)
    )
    coverage_chart
    return (coverage_chart,)


@app.cell
def _(coverage_chart):
    import math

    _range = coverage_chart.selections.get("coverage_brush", {}).get("coverage")
    if not _range:
        coverage_filter = "TRUE"
    else:
        _low, _high = math.ceil(_range[0]), math.floor(_range[1])
        coverage_filter = (
            f"valid_cov >= {_low}" if _high >= 60 else f"valid_cov BETWEEN {_low} AND {_high}"
        )
    return (coverage_filter,)


@app.cell
def _(alt, con, coverage_filter, mo):
    pct_sql = f"""
    SELECT least(floor(pct_modified / 5) * 5, 95) AS pct_bin, count(*) AS cpgs
    FROM meth
    WHERE mod_code = 'm' AND {coverage_filter}
    GROUP BY pct_bin
    ORDER BY pct_bin
    """
    pct_bins = con.sql(pct_sql).df()

    _chart = (
        alt.Chart(pct_bins, title=f"% modified (5mC), {int(pct_bins.cpgs.sum()):,} CpGs")
        .mark_bar()
        .encode(
            x=alt.X("pct_bin:Q", bin=alt.Bin(binned=True, step=5), title="% modified"),
            x2="pct_bin_end:Q",
            y=alt.Y("cpgs:Q", title="CpGs"),
        )
        .transform_calculate(pct_bin_end="datum.pct_bin + 5")
        .properties(width=500, height=180)
    )
    mo.vstack([mo.md(f"```sql\n{pct_sql.strip()}\n```"), _chart])
    return


@app.cell
def _():
    import altair as alt
    import marimo as mo

    return alt, mo


if __name__ == "__main__":
    app.run()
