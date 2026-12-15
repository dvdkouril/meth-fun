import { tableFromIPC } from "apache-arrow";
import { createReadView } from "../src";

const DATA_URL = "/peg3.arrow";

const status = document.getElementById("status")!;

async function main() {
  const table = tableFromIPC(await (await fetch(DATA_URL)).arrayBuffer());
  const meta = table.schema.metadata;
  const loaded: [number, number] = [Number(meta.get("start")), Number(meta.get("end"))];

  const view = await createReadView(document.getElementById("view")!, {
    table,
    chrom: meta.get("chrom")!,
    chromLength: Number(meta.get("chrom_length")),
    region: loaded,
    loaded,
  });

  const showRegion = (start: number, end: number) => {
    const span = Math.round(end - start).toLocaleString();
    status.textContent = `${table.numRows.toLocaleString()} calls · showing ${span} bp`;
  };
  showRegion(...loaded);
  view.onRegionChange(showRegion);
}

main().catch((error) => {
  status.textContent = String(error);
  console.error(error);
});
