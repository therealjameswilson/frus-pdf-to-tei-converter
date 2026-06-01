# FRUS PDF to TEI Converter

A local app for turning a PDF source document into draft TEI XML shaped like the documents published on `history.state.gov`.

The first target case is NSDD-75, comparing the source PDF from the Matlock files with the published FRUS document at:

https://history.state.gov/historicaldocuments/frus1981-88v03/d260

The app emits a historian-reviewable TEI draft, not a final publication package. It extracts text, removes obvious scanner/archive noise, applies FRUS structure rules, inserts editor-supplied page breaks and notes, and renders a state.gov-style preview.

![FRUS converter preview](reports/frus-converter-preview.png)

## Run

```bash
npm start
```

Open:

```text
http://127.0.0.1:4183
```

The bundled sample uses `examples/nsdd75-pdftotext.txt`, so the sample button works immediately. Uploading new PDFs requires `pdftotext` from Poppler.

On macOS:

```bash
brew install poppler
```

## Test

```bash
npm test
```

## What The Converter Produces

- A TEI `<div>` with `type="document"`, `subtype="historical-document"`, document number, `xml:id`, and FRUS date bounds.
- A `<head>` title with source note `n="1" type="source"`.
- A normalized opener/dateline.
- Body paragraphs with FRUS section headings, inset quote blocks, topic-heading italics, glossary/person tagging, page-break anchors, editorial notes, and a closer/signature.

The detailed mapping rules are in:

```text
reports/frus-pdf-to-history-state-rules.md
```

## Workflow

1. Extract or paste the PDF text.
2. Correct OCR in the transcription panel.
3. Edit metadata, source note, page-break anchors, and editorial notes.
4. Generate TEI.
5. Review the XML and preview panes before using the result in a volume source file.
