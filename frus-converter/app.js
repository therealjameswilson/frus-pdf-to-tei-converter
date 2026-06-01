const fields = [
  "documentNumber",
  "documentId",
  "title",
  "place",
  "dateLabel",
  "dateIso",
  "timezoneOffset",
  "caption",
  "classification",
  "sourceNote",
  "signer",
  "pageBreaks",
  "editorialNotes"
];

const state = {
  metadata: {},
  text: "",
  tei: "",
  previewHtml: "",
  rules: []
};

const elements = {
  sampleButton: document.querySelector("#sampleButton"),
  extractButton: document.querySelector("#extractButton"),
  convertButton: document.querySelector("#convertButton"),
  copyButton: document.querySelector("#copyButton"),
  downloadButton: document.querySelector("#downloadButton"),
  pdfInput: document.querySelector("#pdfInput"),
  fileLabel: document.querySelector("#fileLabel"),
  statusBadge: document.querySelector("#statusBadge"),
  metrics: document.querySelector("#metrics"),
  transcription: document.querySelector("#transcription"),
  teiOutput: document.querySelector("#teiOutput"),
  previewOutput: document.querySelector("#previewOutput"),
  rulesOutput: document.querySelector("#rulesOutput"),
  blockCount: document.querySelector("#blockCount"),
  tabs: {
    xml: document.querySelector("#xmlTab"),
    preview: document.querySelector("#previewTab"),
    rules: document.querySelector("#rulesTab")
  }
};

function setStatus(label, tone = "neutral") {
  elements.statusBadge.textContent = label;
  elements.statusBadge.dataset.tone = tone;
}

function metadataFromForm() {
  return fields.reduce((metadata, id) => {
    const input = document.querySelector(`#${id}`);
    metadata[id] = input ? input.value : "";
    return metadata;
  }, {});
}

function fillMetadata(metadata) {
  state.metadata = {
    ...state.metadata,
    ...metadata
  };

  for (const id of fields) {
    const input = document.querySelector(`#${id}`);
    if (input && Object.prototype.hasOwnProperty.call(state.metadata, id)) {
      input.value = state.metadata[id] || "";
    }
  }
}

function setMetrics(diagnostics = {}) {
  const items = [];
  if (diagnostics.pageCount) items.push(`PDF pages ${diagnostics.pageCount}`);
  if (diagnostics.sourcePageStart && diagnostics.sourcePageEnd > diagnostics.sourcePageStart) {
    items.push(`body ${diagnostics.sourcePageStart}-${diagnostics.sourcePageEnd}`);
  }
  if (diagnostics.paragraphCount) items.push(`paragraphs ${diagnostics.paragraphCount}`);
  if (diagnostics.pageBreakCount) items.push(`pb ${diagnostics.pageBreakCount}`);
  if (diagnostics.editorialNoteCount) items.push(`notes ${diagnostics.editorialNoteCount}`);

  elements.metrics.innerHTML = items.map((item) => `<span>${escapeHtml(item)}</span>`).join("");
}

async function loadRules() {
  const response = await fetch("/api/rules");
  const data = await response.json();
  state.rules = data.rules || [];
  fillMetadata(data.metadata || {});
  renderRules();
}

async function loadSample() {
  setStatus("Reading", "work");
  const response = await fetch("/api/sample");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to load sample.");

  state.text = data.text || "";
  elements.transcription.value = state.text;
  elements.fileLabel.textContent = data.filename || "Sample";
  fillMetadata(data.metadata || {});
  setMetrics(data.diagnostics || {});
  setStatus("Extracted", "ok");
  await generateTei();
}

async function extractPdf() {
  const file = elements.pdfInput.files[0];
  if (!file) {
    setStatus("No PDF", "warn");
    return;
  }

  setStatus("Extracting", "work");
  const formData = new FormData();
  formData.append("pdf", file);
  const response = await fetch("/api/extract", {
    method: "POST",
    body: formData
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to extract PDF.");

  state.text = data.text || "";
  elements.transcription.value = state.text;
  fillMetadata(data.metadata || {});
  setMetrics(data.diagnostics || {});
  setStatus("Extracted", "ok");
}

async function generateTei() {
  setStatus("Generating", "work");
  state.text = elements.transcription.value;
  state.metadata = metadataFromForm();

  const response = await fetch("/api/convert", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text: state.text,
      metadata: state.metadata
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Unable to convert document.");

  state.tei = data.tei || "";
  state.previewHtml = data.previewHtml || "";
  elements.teiOutput.value = state.tei;
  elements.previewOutput.innerHTML = state.previewHtml;
  elements.blockCount.textContent = `${data.diagnostics?.blockCount || 0} blocks`;
  setMetrics(data.diagnostics || {});
  setStatus("Generated", "ok");
}

async function copyXml() {
  if (!state.tei) return;
  await navigator.clipboard.writeText(state.tei);
  setStatus("Copied", "ok");
}

function downloadXml() {
  if (!state.tei) return;
  const id = metadataFromForm().documentId || "frus-document";
  const blob = new Blob([state.tei], {
    type: "application/xml"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${id}.xml`;
  link.click();
  URL.revokeObjectURL(url);
}

function renderRules() {
  elements.rulesOutput.innerHTML = state.rules.map((rule) => `<li>${escapeHtml(rule)}</li>`).join("");
}

function showTab(name) {
  const active = {
    xml: name === "xml",
    preview: name === "preview",
    rules: name === "rules"
  };

  elements.teiOutput.classList.toggle("hidden", !active.xml);
  elements.previewOutput.classList.toggle("hidden", !active.preview);
  elements.rulesOutput.classList.toggle("hidden", !active.rules);

  for (const [tabName, button] of Object.entries(elements.tabs)) {
    button.classList.toggle("active", tabName === name);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function bindEvents() {
  elements.sampleButton.addEventListener("click", () => wrap(loadSample));
  elements.extractButton.addEventListener("click", () => wrap(extractPdf));
  elements.convertButton.addEventListener("click", () => wrap(generateTei));
  elements.copyButton.addEventListener("click", () => wrap(copyXml));
  elements.downloadButton.addEventListener("click", downloadXml);
  elements.pdfInput.addEventListener("change", () => {
    const file = elements.pdfInput.files[0];
    elements.fileLabel.textContent = file ? file.name : "Choose PDF";
  });
  elements.tabs.xml.addEventListener("click", () => showTab("xml"));
  elements.tabs.preview.addEventListener("click", () => showTab("preview"));
  elements.tabs.rules.addEventListener("click", () => showTab("rules"));
}

async function wrap(action) {
  try {
    await action();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

bindEvents();
wrap(loadRules);
