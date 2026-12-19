"""Extract read-level CpG methylation calls for one region of a modBAM into an Arrow file.

One row per CpG call, with the read's packed row and extent repeated on each call.
"""

import argparse
import urllib.request
from pathlib import Path

import pyarrow as pa
import pysam

HG004_MODBAM = (
    "https://ont-open-data.s3.amazonaws.com/giab_2025.01/"
    "basecalling/sup/HG004/PAY87778/calls.sorted.bam"
)
PEG3_REGION = "chr19:56,790,000-56,860,000"
MIN_MAPQ = 10
ROW_GAP_BP = 100

SCHEMA = pa.schema(
    [
        ("read_id", pa.uint32()),
        ("row", pa.uint16()),
        ("read_start", pa.uint32()),
        ("read_end", pa.uint32()),
        ("strand", pa.int8()),
        ("pos", pa.uint32()),
        ("p_m", pa.float32()),
        ("p_h", pa.float32()),
    ]
)


def parse_region(text: str) -> tuple[str, int, int]:
    chrom, span = text.replace(",", "").split(":")
    start, end = span.split("-")
    return chrom, int(start), int(end)


def open_modbam(source: str, index_dir: Path) -> pysam.AlignmentFile:
    if not source.startswith(("http://", "https://", "s3://")):
        return pysam.AlignmentFile(source, "rb")
    # htslib would otherwise download the remote index into the working directory
    index = index_dir / (source.rsplit("/", 1)[-1] + ".bai")
    if not index.exists():
        urllib.request.urlretrieve(source + ".bai", index)
    return pysam.AlignmentFile(source, "rb", index_filename=str(index))


def ml_to_probability(ml: int) -> float:
    return (ml + 0.5) / 256


def cpg_calls(read: pysam.AlignedSegment):
    """Yield (cpg_position, p_5mC, p_5hmC) for each CpG call on the read.

    CpG context is taken from the read sequence, not the reference. Minus-strand
    calls sit on the G of the CpG and are shifted to the C, so both strands share
    one coordinate per CpG.
    """
    seq = read.query_sequence
    strand_code = 1 if read.is_reverse else 0
    mods = read.modified_bases
    methyl = dict(mods.get(("C", strand_code, "m"), []))
    hydroxy = dict(mods.get(("C", strand_code, "h"), []))

    for qpos, rpos in read.get_aligned_pairs(matches_only=True):
        if qpos not in methyl:
            continue
        if read.is_reverse:
            if qpos == 0 or seq[qpos - 1] != "C":
                continue
            cpg = rpos - 1
        else:
            if qpos + 1 >= len(seq) or seq[qpos + 1] != "G":
                continue
            cpg = rpos
        yield cpg, ml_to_probability(methyl[qpos]), ml_to_probability(hydroxy.get(qpos, 0))


def pack_rows(extents: list[tuple[int, int]]) -> list[int]:
    """Greedy interval packing; extents must be sorted by start."""
    row_ends: list[int] = []
    rows = []
    for start, end in extents:
        for row, row_end in enumerate(row_ends):
            if row_end + ROW_GAP_BP <= start:
                row_ends[row] = end
                rows.append(row)
                break
        else:
            rows.append(len(row_ends))
            row_ends.append(end)
    return rows


def extract(bam: pysam.AlignmentFile, chrom: str, start: int, end: int) -> pa.Table:
    reads = [
        read
        for read in bam.fetch(chrom, start, end)
        if not (read.is_secondary or read.is_supplementary or read.is_unmapped)
        and read.mapping_quality >= MIN_MAPQ
    ]
    reads.sort(key=lambda read: read.reference_start)
    extents = [(max(read.reference_start, start), min(read.reference_end, end)) for read in reads]
    rows = pack_rows(extents)

    columns = {name: [] for name in SCHEMA.names}
    for read_id, (read, row, (read_start, read_end)) in enumerate(zip(reads, rows, extents)):
        for pos, p_m, p_h in cpg_calls(read):
            if not start <= pos < end:
                continue
            columns["read_id"].append(read_id)
            columns["row"].append(row)
            columns["read_start"].append(read_start)
            columns["read_end"].append(read_end)
            columns["strand"].append(-1 if read.is_reverse else 1)
            columns["pos"].append(pos)
            columns["p_m"].append(p_m)
            columns["p_h"].append(p_h)

    metadata = {
        "chrom": chrom,
        "start": str(start),
        "end": str(end),
        "chrom_length": str(bam.get_reference_length(chrom)),
    }
    return pa.table(columns, schema=SCHEMA.with_metadata(metadata))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", default=HG004_MODBAM, help="modBAM path or URL")
    parser.add_argument("--region", default=PEG3_REGION, help="chrom:start-end")
    parser.add_argument("--out", type=Path, default=Path("data/peg3.arrow"))
    args = parser.parse_args()

    chrom, start, end = parse_region(args.region)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    bam = open_modbam(args.source, index_dir=args.out.parent)
    table = extract(bam, chrom, start, end)

    with pa.ipc.new_file(args.out, table.schema) as writer:
        writer.write_table(table)
    n_reads = len(set(table["read_id"].to_pylist()))
    print(f"{args.out}: {table.num_rows} calls on {n_reads} reads, {chrom}:{start}-{end}")


if __name__ == "__main__":
    main()
