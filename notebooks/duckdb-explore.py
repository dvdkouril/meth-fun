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
    return (con,)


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
def _():
    import marimo as mo

    return


if __name__ == "__main__":
    app.run()
