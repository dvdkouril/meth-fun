import { createModBamViewer, type ViewerStatus } from "../src";

const HG004_MODBAM =
  "s3://ont-open-data/giab_2025.01/basecalling/sup/HG004/PAY87778/calls.sorted.bam";
const PEG3 = "chr19:56,826,000-56,846,000";

const params = new URLSearchParams(location.search);
const url = params.get("url") ?? HG004_MODBAM;
const region = params.get("region") ?? PEG3;

const status = document.getElementById("status")!;
const regionInput = document.getElementById("region") as HTMLInputElement;

const format = (n: number) => Math.round(n).toLocaleString();

function describe(s: ViewerStatus): string {
  switch (s.state) {
    case "loading":
      return `loading ${s.chrom}:${format(s.start)}-${format(s.end)}…`;
    case "ready":
      return `${format(s.readCount)} reads, ${format(s.callCount)} CpG calls in ${format(s.end - s.start)} bp`;
    case "zoomed-out":
      return `zoomed out beyond ${format(s.maxSpan)} bp, not loading reads`;
    case "error":
      return `error: ${s.error}`;
  }
}

async function main() {
  regionInput.value = region;
  const viewer = await createModBamViewer(document.getElementById("view")!, { url, region });
  document.getElementById("chromosomes")!.append(
    ...viewer.chromosomes.map((c) => Object.assign(document.createElement("option"), { value: c.name })),
  );
  viewer.onStatus((s) => {
    status.textContent = describe(s);
    if (s.state === "error") console.error(s.error);
  });
  document.getElementById("nav")!.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      viewer.goTo(regionInput.value);
    } catch (error) {
      status.textContent = String(error);
    }
  });
}

main().catch((error) => {
  status.textContent = String(error);
  console.error(error);
});
