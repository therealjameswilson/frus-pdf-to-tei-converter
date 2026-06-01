const childProcess = require("child_process");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const util = require("util");

const {
  LEARNED_RULES,
  convert,
  defaultMetadata,
  deriveMetadata,
  extractRelevantText
} = require("./frus-converter-core");

const execFile = util.promisify(childProcess.execFile);
const ROOT = path.resolve(__dirname, "..");
const APP_ROOT = path.join(ROOT, "frus-converter");
const SAMPLE_PDF = process.env.FRUS_SAMPLE_PDF || "/Users/jameswilson/Documents/NSDD-75 from Matlock files_compressed.pdf";
const SAMPLE_TEXT = path.join(ROOT, "examples", "nsdd75-pdftotext.txt");
const PORT = Number(process.env.PORT || 4183);
const HOST = process.env.HOST || "127.0.0.1";
const MAX_BODY_BYTES = 30 * 1024 * 1024;

const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8"
};

function send(response, statusCode, body, contentType = "application/json; charset=utf-8") {
  response.writeHead(statusCode, {
    "Content-Type": contentType,
    "Cache-Control": "no-store"
  });
  response.end(body);
}

function sendJson(response, statusCode, payload) {
  send(response, statusCode, JSON.stringify(payload), "application/json; charset=utf-8");
}

function safeResolve(urlPath) {
  const stripped = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
  const target = stripped ? path.join(APP_ROOT, stripped) : path.join(APP_ROOT, "index.html");
  if (!target.startsWith(APP_ROOT)) {
    return null;
  }
  return target;
}

async function readRequestBody(request) {
  const chunks = [];
  let total = 0;

  for await (const chunk of request) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw new Error("Request body is too large.");
    }
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

async function extractPdfText(pdfBuffer) {
  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "frus-pdf-"));
  const inputPath = path.join(tempDir, "input.pdf");
  const outputPath = path.join(tempDir, "output.txt");

  try {
    await fs.promises.writeFile(inputPath, pdfBuffer);
    await execFile("pdftotext", ["-layout", inputPath, outputPath], {
      timeout: 30000,
      maxBuffer: 4 * 1024 * 1024
    });
    return await fs.promises.readFile(outputPath, "utf8");
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  }
}

async function readSampleText() {
  if (SAMPLE_PDF && fs.existsSync(SAMPLE_PDF)) {
    return {
      filename: path.basename(SAMPLE_PDF),
      text: await extractPdfText(await fs.promises.readFile(SAMPLE_PDF))
    };
  }

  return {
    filename: path.basename(SAMPLE_TEXT),
    text: await fs.promises.readFile(SAMPLE_TEXT, "utf8")
  };
}

function parseMultipart(buffer, contentType) {
  const boundaryMatch = String(contentType || "").match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch) {
    throw new Error("Missing multipart boundary.");
  }

  const boundary = Buffer.from(`--${boundaryMatch[1] || boundaryMatch[2]}`);
  const fields = {};
  const files = {};
  let cursor = buffer.indexOf(boundary);

  while (cursor >= 0) {
    const partStart = cursor + boundary.length;
    const nextBoundary = buffer.indexOf(boundary, partStart);
    if (nextBoundary < 0) break;

    let part = buffer.subarray(partStart, nextBoundary);
    if (part.slice(0, 2).toString() === "\r\n") {
      part = part.subarray(2);
    }
    if (part.slice(-2).toString() === "\r\n") {
      part = part.subarray(0, -2);
    }

    const headerEnd = part.indexOf(Buffer.from("\r\n\r\n"));
    if (headerEnd > -1) {
      const headerText = part.subarray(0, headerEnd).toString("utf8");
      const body = part.subarray(headerEnd + 4);
      const disposition = headerText.match(/content-disposition:[^\n]+/i)?.[0] || "";
      const name = disposition.match(/name="([^"]+)"/)?.[1];
      const filename = disposition.match(/filename="([^"]*)"/)?.[1];

      if (name && filename) {
        files[name] = {
          filename,
          buffer: body
        };
      } else if (name) {
        fields[name] = body.toString("utf8");
      }
    }

    cursor = nextBoundary;
  }

  return { fields, files };
}

async function handleApi(request, response, requestUrl) {
  if (request.method === "GET" && requestUrl.pathname === "/api/rules") {
    sendJson(response, 200, {
      rules: LEARNED_RULES,
      metadata: defaultMetadata()
    });
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/api/sample") {
    const sample = await readSampleText();
    const text = sample.text;
    const relevant = extractRelevantText(text);
    sendJson(response, 200, {
      filename: sample.filename,
      text: relevant.text,
      metadata: deriveMetadata(text),
      diagnostics: {
        sourcePageStart: relevant.startPage,
        sourcePageEnd: relevant.endPage,
        pageCount: relevant.pages.length
      }
    });
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/api/extract") {
    const body = await readRequestBody(request);
    const parsed = parseMultipart(body, request.headers["content-type"]);
    const upload = parsed.files.pdf;
    if (!upload || upload.buffer.length === 0) {
      sendJson(response, 400, { error: "Attach a PDF file." });
      return;
    }

    const text = await extractPdfText(upload.buffer);
    const relevant = extractRelevantText(text);
    sendJson(response, 200, {
      filename: upload.filename,
      text: relevant.text,
      metadata: deriveMetadata(text),
      diagnostics: {
        sourcePageStart: relevant.startPage,
        sourcePageEnd: relevant.endPage,
        pageCount: relevant.pages.length
      }
    });
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/api/convert") {
    const body = await readRequestBody(request);
    const payload = JSON.parse(body.toString("utf8") || "{}");
    const result = convert(payload.text || "", payload.metadata || {});
    sendJson(response, 200, result);
    return;
  }

  sendJson(response, 404, { error: "Unknown API route." });
}

function serveStatic(request, response, requestUrl) {
  const filePath = safeResolve(requestUrl.pathname === "/" ? "" : requestUrl.pathname);
  if (!filePath) {
    send(response, 403, "Forbidden", "text/plain; charset=utf-8");
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    if (statError) {
      send(response, 404, "Not found", "text/plain; charset=utf-8");
      return;
    }

    const finalPath = stats.isDirectory() ? path.join(filePath, "index.html") : filePath;
    fs.readFile(finalPath, (readError, fileBuffer) => {
      if (readError) {
        send(response, 500, "Unable to read file", "text/plain; charset=utf-8");
        return;
      }

      const extension = path.extname(finalPath).toLowerCase();
      send(response, 200, fileBuffer, CONTENT_TYPES[extension] || "application/octet-stream");
    });
  });
}

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (requestUrl.pathname.startsWith("/api/")) {
    handleApi(request, response, requestUrl).catch((error) => {
      sendJson(response, 500, {
        error: error.message
      });
    });
    return;
  }

  serveStatic(request, response, requestUrl);
});

server.listen(PORT, HOST, () => {
  console.log(`FRUS PDF converter available at http://${HOST}:${PORT}`);
});
