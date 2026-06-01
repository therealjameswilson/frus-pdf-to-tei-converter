# PDF to history.state.gov FRUS TEI Rules

Sources compared:

- Published page: https://history.state.gov/historicaldocuments/frus1981-88v03/d260
- TEI source: https://github.com/HistoryAtState/frus/blob/master/volumes/frus1981-88v03.xml
- Input PDF: `/Users/jameswilson/Documents/NSDD-75 from Matlock files_compressed.pdf`

## Core Mapping

1. The target is the TEI document `div`, not rendered HTML. The public page is generated from `volumes/frus1981-88v03.xml`, document `xml:id="d260"`.
2. The TEI wrapper carries document identity and date bounds:
   `<div frus:doc-dateTime-max="..." frus:doc-dateTime-min="..." n="260" subtype="historical-document" type="document" xml:id="d260">`.
3. The public title is encoded in `<head>`. The first note in the head is the source note:
   `<note n="1" type="source" xml:id="d260fn1">...</note>`.
4. The cover memorandum is not body text. Its provenance, classification, distribution list, and need-to-know sentence are summarized in the source note.
5. Scanner and archival artifacts are removed from the body: classification stamps, copy counts, declassification stamps, page-control marks, Reagan Library trailer pages, and withdrawal sheets.
6. The opener is normalized as a dateline:
   `<opener><dateline rendition="#right"><placeName>Washington</placeName>, <date calendar="gregorian" when="1983-01-17">January 17, 1983</date></dateline></opener>`.
7. The directive caption becomes a centered paragraph:
   `<p rend="center"><hi rend="italic">U.S. RELATIONS WITH THE USSR</hi> (S)</p>`.
8. Body paragraphs are editorially normalized from OCR: line breaks are joined, hyphenated line endings repaired, obvious OCR substitutions corrected, and classification markings such as `(S)` retained as text.
9. Major section headings become `<p rend="sectiontitleital">...`.
10. Numbered and lettered topic labels keep their number/letter as text, with the topic phrase italicized:
    `1. <hi rend="italic">Military Strategy:</hi> ...`.
11. Inset objective lists become `<quote>` groups containing `<p>` items beginning with an em dash.
12. Later priority-list items remain normal paragraphs, with the initial dash and italic lead phrase encoded inline.
13. Editorial cross-references are not inferred solely from the PDF. They are inserted from editor-supplied anchors, for example `NSDD 66` becomes a note linking to `Document 246`.
14. Printed FRUS page breaks are inserted with `<pb facs="0893" n="862" xml:id="pg_862"/>` at editor-supplied text anchors. These are printed-volume page breaks, not original PDF page boundaries.
15. Known persons and glossary terms are wrapped when volume IDs are available, for example `<persName corresp="#p_BL_1">Brezhnev</persName>` and `<gloss target="#t_USSR_1">USSR</gloss>`.
16. The final signature is encoded as a closer:
    `<closer><signed><persName corresp="#p_RRW_1"><hi rend="strong">Ronald Reagan</hi></persName></signed></closer>`.

## NSDD-75 Specific Page-Break Anchors

```text
862|0893|graphical regions of priority
863|0894|must be strong and flexible
864|0895|the benefits that real restraint
865|0896|assistance programs and private sector
866|0897|difficulties in paying its foreign debts
867|0898|A summit would not necessarily
868|0899|the Soviet Union; and (2)
869|0900|Blocking the expansion of Soviet influence
```

## App Implication

The converter should produce a draft, not pretend that raw OCR is final. The reliable workflow is:

1. Extract PDF text.
2. Remove non-document matter.
3. Apply FRUS structural rules.
4. Let the editor correct OCR, source note, page-break anchors, notes, and entity IDs.
5. Emit TEI XML and a state.gov-style preview for review.
