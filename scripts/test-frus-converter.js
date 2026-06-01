const assert = require("assert");
const fs = require("fs");

const {
  buildTei,
  convert,
  defaultMetadata,
  extractRelevantText,
  paragraphize
} = require("./frus-converter-core");

const SAMPLE_PDF_TEXT = "/tmp/nsdd75-layout.txt";

function readSampleText() {
  if (fs.existsSync(SAMPLE_PDF_TEXT)) {
    return fs.readFileSync(SAMPLE_PDF_TEXT, "utf8");
  }

  return [
    "SYSTEM II",
    "WASHINGTON",
    "January 17, 1983",
    "U.S. RELATIONS WITH THE USSR",
    "",
    "U.S. policy toward the Soviet Union will consist of three elements: external resistance to Soviet imperialism; internal pressure on the USSR to weaken the sources of Soviet imperialism; and negotiations to eliminate, on the basis of strict reciprocity, outstanding disagreements. Specifically, U.S. tasks are:",
    "",
    "1. To contain and over time reverse Soviet expansionism by competing effectively on a sustained basis with the Soviet Union in all international arenas--particularly in the overall military balance and in geographical regions of priority concern to the United States.",
    "",
    "A. Functional",
    "1. Military Strategy: The U.S. must modernize its military forces -- both nuclear and conventional -- so that Soviet leaders perceive that the U.S. is determined never to accept a second place.",
    "",
    "Above all, to ensure that East-West economic relations do not facilitate the Soviet military buildup.",
    "To avoid subsidizing the Soviet economy.",
    "",
    "Ronald Reagan"
  ].join("\n");
}

const sampleText = readSampleText();
const metadata = defaultMetadata();
const relevant = extractRelevantText(sampleText);
const paragraphs = paragraphize(sampleText);
const result = convert(sampleText, metadata);
const tei = buildTei(sampleText, metadata);

assert.ok(relevant.startPage >= 1, "detects document start");
assert.ok(paragraphs.length > 5, "builds paragraph candidates");
assert.ok(tei.includes('type="document"'), "emits a document div");
assert.ok(tei.includes('xml:id="d260"'), "uses the configured xml:id");
assert.ok(tei.includes("<opener>"), "emits opener/dateline");
assert.ok(tei.includes('rend="center"'), "emits centered caption");
assert.ok(tei.includes('rend="sectiontitleital"'), "emits FRUS section headings");
assert.ok(tei.includes("<quote>"), "emits grouped quote blocks");
assert.ok(tei.includes('<pb facs="0893" n="862" xml:id="pg_862"/>'), "injects configured page breaks");
assert.ok(tei.includes('xml:id="d260fn2"'), "injects editorial notes");
assert.ok(tei.includes("<closer>"), "emits closer/signature");
assert.ok(!tei.includes("Ronald Reagan Presidential Library"), "removes scanner trailer pages");
assert.ok(result.previewHtml.includes("frus-preview-doc"), "renders a preview payload");

console.log("FRUS converter checks passed.");
