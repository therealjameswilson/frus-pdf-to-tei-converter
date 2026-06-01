const MONTHS = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12"
};

const SAMPLE_SOURCE_NOTE =
  "Source: Reagan Library, Matlock Files, NSDDs [32, 54, 75, 130, 133]. Secret; Sensitive. Clark sent the NSDD to Bush, Shultz, Regan, Weinberger, Block, Baldrige, Stockman, Casey, Kirkpatrick, Vessey, and Wick under cover of a January 17 memorandum stating: \"The President has approved National Security Decision Directive on 'U.S. Relations with the USSR'. A copy is attached for your information. This is a sensitive document; distribution should be made only on a need-to-know basis.\" (Ibid.)";

const SAMPLE_PAGE_BREAKS = [
  "862|0893|graphical regions of priority",
  "863|0894|must be strong and flexible",
  "864|0895|the benefits that real restraint",
  "865|0896|assistance programs and private sector",
  "866|0897|difficulties in paying its foreign debts",
  "867|0898|A summit would not necessarily",
  "868|0899|the Soviet Union; and (2)",
  "869|0900|Blocking the expansion of Soviet influence"
].join("\n");

const SAMPLE_EDITORIAL_NOTES = [
  "November 13, 1982 (see NSDD 66).|2|d260fn2|#d246|Document 246",
  "initiative to support democratic forces;|3|d260fn3|#d177|Document 177"
].join("\n");

const LEARNED_RULES = [
  "Use the HistoryAtState TEI XML as the target artifact; the public page is a rendering of a TEI document div.",
  "Create one div with type document, subtype historical-document, n, xml:id, and frus date bounds.",
  "Put the public title in head and attach the source note as note n=1 type=source.",
  "Omit cover memoranda, classification stamps, copy counts, declassification stamps, scanner trailers, and withdrawal sheets from the body.",
  "Convert the document date and place to opener/dateline with a normalized ISO date.",
  "Convert the visible document caption to a centered paragraph; preserve classification markings such as (S) as text.",
  "Normalize OCR line breaks, hyphenation, punctuation, and obvious scan artifacts before paragraph encoding.",
  "Encode major internal headings as p rend=sectiontitleital.",
  "Encode numbered or lettered topic labels before colons as hi rend=italic.",
  "Encode grouped dash/objective lists as quote/p blocks when they function as inset lists.",
  "Insert editorial cross-reference notes from explicit editor-supplied anchors, not from raw OCR alone.",
  "Insert printed FRUS page breaks with pb facs, n, and xml:id at editor-supplied text anchors.",
  "Annotate known glossary terms and persons with gloss and persName when IDs are available.",
  "Encode a final signature as closer/signed, with the signer in hi rend=strong."
];

const ENTITY_RULES = [
  { kind: "gloss", label: "COCOM", attr: "target", id: "#t_COCOM_1", aliases: ["COCOM"] },
  { kind: "gloss", label: "NATO", attr: "target", id: "#t_NATO_1", aliases: ["NATO"] },
  { kind: "gloss", label: "NSDD", attr: "target", id: "#t_NSDD_1", aliases: ["NSDD", "NSDDs"] },
  { kind: "gloss", label: "OECD", attr: "target", id: "#t_OECD_1", aliases: ["OECD"] },
  { kind: "gloss", label: "USG", attr: "target", id: "#t_USG_1", aliases: ["USG"] },
  { kind: "gloss", label: "USSR", attr: "target", id: "#t_USSR_1", aliases: ["USSR"] },
  { kind: "persName", label: "Baldrige", attr: "corresp", id: "#p_BMH_1", aliases: ["Baldrige"] },
  { kind: "persName", label: "Block", attr: "corresp", id: "#p_BJR_1", aliases: ["Block"] },
  { kind: "persName", label: "Brezhnev", attr: "corresp", id: "#p_BL_1", aliases: ["Brezhnev"] },
  { kind: "persName", label: "Bush", attr: "corresp", id: "#p_BGHW_1", aliases: ["Bush"] },
  { kind: "persName", label: "Casey", attr: "corresp", id: "#p_CWJ_1", aliases: ["Casey"] },
  { kind: "persName", label: "Clark", attr: "corresp", id: "#p_CWP_1", aliases: ["Clark", "William P. Clark"] },
  { kind: "persName", label: "Kirkpatrick", attr: "corresp", id: "#p_KJJ_1", aliases: ["Kirkpatrick"] },
  { kind: "persName", label: "Matlock", attr: "corresp", id: "#p_MJF_1", aliases: ["Matlock"] },
  { kind: "persName", label: "Reagan", attr: "corresp", id: "#p_RRW_1", aliases: ["Ronald Reagan", "President Reagan", "Reagan"] },
  { kind: "persName", label: "Regan", attr: "corresp", id: "#p_RD_1", aliases: ["Regan"] },
  { kind: "persName", label: "Shultz", attr: "corresp", id: "#p_SGP_1", aliases: ["Shultz"] },
  { kind: "persName", label: "Stockman", attr: "corresp", id: "#p_SD_1", aliases: ["Stockman"] },
  { kind: "persName", label: "Vessey", attr: "corresp", id: "#p_VJW_1", aliases: ["Vessey"] },
  { kind: "persName", label: "Weinberger", attr: "corresp", id: "#p_WCW_1", aliases: ["Weinberger"] },
  { kind: "persName", label: "Wick", attr: "corresp", id: "#p_WCZ_1", aliases: ["Wick"] }
];

const ENTITY_ALIASES = ENTITY_RULES.flatMap((rule) =>
  rule.aliases.map((alias) => ({
    ...rule,
    alias,
    lower: alias.toLowerCase()
  }))
).sort((a, b) => b.alias.length - a.alias.length);

function defaultMetadata(overrides = {}) {
  return {
    volumeId: "frus1981-88v03",
    documentNumber: "260",
    documentId: "d260",
    title: "National Security Decision Directive 75",
    place: "Washington",
    dateLabel: "January 17, 1983",
    dateIso: "1983-01-17",
    timezoneOffset: "-05:00",
    caption: "U.S. RELATIONS WITH THE USSR",
    classification: "S",
    sourceNote: SAMPLE_SOURCE_NOTE,
    signer: "Ronald Reagan",
    pageBreaks: SAMPLE_PAGE_BREAKS,
    editorialNotes: SAMPLE_EDITORIAL_NOTES,
    ...overrides
  };
}

function splitPdfPages(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split(/\f/g);
}

function findDocumentPageRange(pages) {
  const start = pages.findIndex((page) => {
    const lines = String(page || "")
      .split(/\n/)
      .map((line) => repairLine(line).trim())
      .filter(Boolean);
    return lines.some((line) =>
      /^U\.?\s*S\.?\s+RELATIONS\s+W(?:!|I)?TH\s+THE\s+USSR$/i.test(line) ||
      /National\s+Security\s+Decision\s+Directive\s+Number\s+75/i.test(line) ||
      /V-Ute\.?e,?tlve\s+Nwnbe\.?Jt\s+15/i.test(line)
    );
  });
  const first = start >= 0 ? start : 0;
  const trailer = pages.findIndex((page, index) => {
    if (index <= first) return false;
    return /Ronald Reagan Presidential Library|Digital Library Collections|WITHDRAWAL SHEET|Freedom of Information Act/i.test(
      page
    );
  });

  return {
    start: first,
    end: trailer >= 0 ? trailer : pages.length
  };
}

function extractRelevantText(rawText, options = {}) {
  const pages = splitPdfPages(rawText);
  const range = findDocumentPageRange(pages);
  const start = Number.isInteger(options.startPage) ? Math.max(0, options.startPage - 1) : range.start;
  const end = Number.isInteger(options.endPage) ? Math.min(pages.length, options.endPage) : range.end;
  const selectedPages = pages.slice(start, end);
  const cleanedPages = selectedPages.map((page, index) => stripNoise(page, start + index + 1));
  return {
    pages,
    startPage: start + 1,
    endPage: end,
    text: cleanedPages.join("\n\n")
  };
}

function stripNoise(pageText, sourcePageNumber) {
  const lines = String(pageText || "").split("\n");
  const kept = [];

  for (const rawLine of lines) {
    const repaired = repairLine(rawLine);
    const line = repaired.trim();

    if (!line) {
      kept.push("");
      continue;
    }

    if (isNoiseLine(line, sourcePageNumber)) {
      continue;
    }

    kept.push(repaired.replace(/[ \t]+$/g, ""));
  }

  return collapseBlankLines(kept.join("\n"));
}

function repairLine(line) {
  return String(line || "")
    .replace(/\u00a0/g, " ")
    .replace(/[·•]/g, " ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’‛]/g, "'")
    .replace(/W!TH/g, "WITH")
    .replace(/\bUSS\s+R\b/g, "USSR")
    .replace(/\bu\.s\./gi, "U.S.")
    .replace(/\bu\.s\.-soviet/gi, "U.S.-Soviet")
    .replace(/\bU\.~\./g, "U.S.")
    .replace(/\bEast~we\?t\b/gi, "East-West")
    .replace(/\bplura-\s*listic\b/gi, "pluralistic")
    .replace(/\bgeo\s*political\b/gi, "geopolitical")
    .replace(/\bmo9ernize\b/gi, "modernize")
    .replace(/\bPreyent\b/g, "Prevent")
    .replace(/\bco~~ot,\s*hpwever\b/gi, "could not, however")
    .replace(/\bBilaterial\b/g, "Bilateral")
    .replace(/\bdeterioriation\b/g, "deterioration")
    .replace(/\bsigificant\b/g, "significant")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/[ \t]+/g, " ");
}

function isNoiseLine(line, sourcePageNumber) {
  const compact = line.replace(/\s+/g, " ").trim();
  const letters = compact.replace(/[^A-Za-z]/g, "");
  const lettersUpper = letters.toUpperCase();

  if (/^SYSTEM\s+II\b/i.test(compact)) return true;
  if (/^-?\d{4,6}$/.test(compact)) return true;
  if (/S~T|S\(\)RET|SE\(\)RET/i.test(compact)) return true;
  if (/^(THEWHITEHOUSE|WASHINGTON)$/.test(lettersUpper)) return true;
  if (/^Decla\s*ssify|^Declassify|^OECLASS|^DECLASS|NARA, Date|Guidelines/i.test(compact)) return true;
  if (/^Attachment$|^NSDD-75$/i.test(compact)) return true;
  if (/^cy\s+.*copies$/i.test(compact) || /\bcopies\b/i.test(compact)) return true;
  if (/^cy\b/i.test(compact) || /^(WSU|NSC|N5C)$/i.test(compact)) return true;
  if (/Na\.:tlona\.l|V-Ute\.?e,?tlve|Sec\.wu:ty/i.test(compact)) return true;
  if (/^(Ronald Reagan Presidential Library|Digital Library Collections)$/i.test(compact)) return true;
  if (/^This is a PDF of a folder/i.test(compact)) return true;
  if (/^Collection:|^Folder Title:|^Box:|^To see |^Contact a reference|^Citation Guidelines|^National Archives/i.test(compact)) {
    return true;
  }
  if (/^Freedom of Information Act/i.test(compact)) return true;
  if (/^B-\d\b|^C\. Closed/i.test(compact)) return true;
  if (/^WITHDRAWAL SHEET$/i.test(compact)) return true;

  if (!letters && compact.length < 5) return true;
  if (lettersUpper.length <= 2 && /[0-9]/.test(compact) && compact.length < 16) return true;

  if (
    letters &&
    (/^(SECRET|SENSITIVE|SECRETSENSITIVE|SENSITIVESECRET|SECRETSENSITIVEE)$/.test(lettersUpper) ||
      (lettersUpper.length < 34 &&
        (lettersUpper.includes("SECRET") ||
          lettersUpper.includes("SENSITIVE") ||
          lettersUpper.includes("NSITIVE") ||
          lettersUpper.includes("SFCRET") ||
          lettersUpper.includes("SFFIRET") ||
          lettersUpper.includes("SRET"))))
  ) {
    return true;
  }

  if (/^page\s+\d+$/i.test(compact)) return true;
  if (sourcePageNumber > 1 && /^\d{1,2}$/.test(compact)) return true;

  return false;
}

function collapseBlankLines(text) {
  return String(text || "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function deriveMetadata(rawText, overrides = {}) {
  const relevant = extractRelevantText(rawText);
  const dateLabel = findDateLabel(relevant.text) || "January 17, 1983";
  const dateIso = dateToIso(dateLabel) || "1983-01-17";
  const caption = findCaption(relevant.text) || "U.S. RELATIONS WITH THE USSR";
  return defaultMetadata({
    dateLabel,
    dateIso,
    caption,
    ...overrides
  });
}

function findDateLabel(text) {
  const match = String(text || "").match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/i
  );
  return match ? toTitleCaseDate(match[0]) : "";
}

function dateToIso(label) {
  const match = String(label || "").match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})\b/i
  );
  if (!match) return "";
  const month = MONTHS[match[1].toLowerCase()];
  const day = match[2].padStart(2, "0");
  return `${match[3]}-${month}-${day}`;
}

function toTitleCaseDate(label) {
  return String(label || "").replace(/^([a-z])| ([a-z])/gi, (value) => value.toUpperCase());
}

function findCaption(text) {
  const lines = String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const caption = lines.find((line) => /RELATIONS\s+WITH\s+THE\s+USSR/i.test(line));
  return caption ? caption.replace(/W!TH/g, "WITH").toUpperCase() : "";
}

function paragraphize(rawText) {
  const relevant = extractRelevantText(rawText);
  const lines = relevant.text.split("\n");
  const paragraphs = [];
  let current = "";
  let previousWasBlank = true;

  for (const rawLine of lines) {
    const indent = (rawLine.match(/^\s*/) || [""])[0].length;
    let line = normalizeSecurityMarking(repairLine(rawLine).trim());

    if (!line) {
      flush();
      previousWasBlank = true;
      continue;
    }

    if (isHeadingLine(line) || startsNewParagraph(line, indent, previousWasBlank, current)) {
      flush();
    }

    current = appendLine(current, line);
    previousWasBlank = false;
  }

  flush();

  return paragraphs
    .map(cleanParagraph)
    .filter(Boolean)
    .reduce((merged, paragraph) => {
      const previous = merged[merged.length - 1];
      if (previous && !/[.!?:;)]$/.test(previous) && /^[a-z]/.test(paragraph)) {
        merged[merged.length - 1] = `${previous} ${paragraph}`;
      } else {
        merged.push(paragraph);
      }
      return merged;
    }, [])
    .filter((paragraph) => !isSuppressedParagraph(paragraph));

  function flush() {
    if (current.trim()) {
      paragraphs.push(current.trim());
    }
    current = "";
  }
}

function appendLine(current, line) {
  if (!current) return line;
  if (/-$/.test(current) && /^[a-z]/.test(line)) {
    return current.slice(0, -1) + line;
  }
  return `${current} ${line}`;
}

function startsNewParagraph(line, indent, previousWasBlank, current) {
  if (!current) return false;
  if (previousWasBlank) return true;
  if (isHeadingLine(current) && !/^(over Soviet|Engagement|Congressional Support)\b/i.test(line)) return true;
  if (/^(?:-\s*){3,}To\b/.test(line)) return true;
  if (/^(?:\d+\.|\([a-z]\))\s+/.test(line)) return true;
  if (/^[A-C]\.\s+[A-Z]/.test(line)) return true;
  if (/^(Above all|To avoid|To seek|To permit|Sustaining|Creating|Maintenance|Building|Effective|Blocking|Neutralization)\b/.test(line)) {
    return true;
  }
  if (indent <= 2 && /^[A-Z][A-Za-z]/.test(line) && /[.!?)]$/.test(current) && current.length > 160) {
    return true;
  }
  return false;
}

function isHeadingLine(line) {
  if (/^[A-C]\.\s+[A-Z]/.test(line)) return true;
  if (/^(Shaping|Priorities|Articulating)\b/.test(line)) return true;
  if (/^Geopolitical$/.test(line)) return true;
  return false;
}

function normalizeSecurityMarking(text) {
  let cleaned = String(text || "");
  const tail = cleaned.slice(-14);
  if (/[~✓]/.test(tail) || /(?:\(\s*[Ss]\s*\)|\b[Ss]\))/.test(tail)) {
    cleaned = cleaned
      .replace(/\s*[\(\[]?\s*[~✓\/\\|',.;:jyzZ0-9]*\s*[sS5]?\s*[\)\]]?[\s'.-]*$/g, "")
      .trim();
    if (!/\(S\)$/.test(cleaned)) {
      cleaned += " (S)";
    }
  }
  return cleaned;
}

function cleanParagraph(paragraph) {
  return String(paragraph || "")
    .replace(/\s+/g, " ")
    .replace(/--\s*/g, "\u2014")
    .replace(/\u2014\.\s*/g, "\u2014")
    .replace(/\s+\u2014\s+/g, "\u2014")
    .replace(/\s+\u2014/g, "\u2014")
    .replace(/\b5-10\b/g, "5\u201310")
    .replace(/external resistance to soviet imperialism/gi, "external resistance to Soviet imperialism")
    .replace(
      /internal,\s*pressure on the USSR to weak e n ~h0-wS\s*1\s*im erialism/gi,
      "internal pressure on the USSR to weaken the sources of Soviet imperialism"
    )
    .replace(/6utstand i n disa reements/gi, "outstanding disagreements")
    .replace(/\btask s\b/g, "tasks")
    .replace(/must\.have/gi, "must have")
    .replace(/Behavi or/g, "Behavior")
    .replace(/r\.e versiref\./gi, "reversing")
    .replace(/Soviet - UniGn/gi, "Soviet Union")
    .replace(/qui\.ckly/gi, "quickly")
    .replace(/The\.coming/gi, "The coming")
    .replace(/~oviets ~ay/gi, "Soviets may")
    .replace(/contin~ing/gi, "continuing")
    .replace(/aggre_j,Sive/gi, "aggressive")
    .replace(/1\.nternat1\.onal/gi, "international")
    .replace(/wh1\.ch/gi, "which")
    .replace(/f1\.nds/gi, "finds")
    .replace(/res~lve/gi, "resolve")
    .replace(/behav1\.or/gi, "behavior")
    .replace(/U\.S~/g, "U.S.")
    .replace(/positive and\. negative/gi, "positive and negative")
    .replace(/Moscow\.\. yhe/gi, "Moscow. The")
    .replace(/j6in/gi, "join")
    .replace(/Soviet\. power/gi, "Soviet power")
    .replace(/aga_inst/gi, "against")
    .replace(/clear- "?to l ne\. Soviets/gi, "clear to the Soviets")
    .replace(/in\.their/gi, "in their")
    .replace(/restraint\. in/gi, "restraint in")
    .replace(/negotiations\. to/gi, "negotiations to")
    .replace(/East-West - relationship/gi, "East-West relationship")
    .replace(/~~~litical/gi, "geopolitical")
    .replace(/\br over transfer\b/gi, "over transfer")
    .replace(/\bsoviet calculations\b/gi, "Soviet calculations")
    .replace(/\bfo~/g, "for")
    .replace(/It is\. - particularly/gi, "It is particularly")
    .replace(/convey~d/gi, "conveyed")
    .replace(/\bpe'ace\b/g, "peace")
    .replace(/\bOEfic ial\b/g, "Official")
    .replace(/conce rns/gi, "concerns")
    .replace(/-:In t n is connection/gi, "In this connection")
    .replace(/m'Cist rnake a "?'\.s\.e rious/gi, "must make a serious")
    .replace(/contrql ag\+eements/gi, "control agreements")
    .replace(/This must- be/gi, "This must be")
    .replace(/Soviet- Cuban/gi, "Soviet-Cuban")
    .replace(/\bSino-soviet\b/g, "Sino-Soviet")
    .replace(/\brelati\s*o\s*nship\b/g, "relationship")
    .replace(/\bof\.the\b/g, "of the")
    .replace(/\bseman tic\b/g, "semantic")
    .replace(/_idea_s\s*~t:.prough/gi, "ideas through")
    .replace(/\bsupply,\.and\b/g, "supply, and")
    .replace(/-reve~se -leverage/gi, "reverse leverage")
    .replace(/financial relationships[.\s-]*4'?;_:-::/gi, "financial relationships.")
    .replace(/^(?:-\s*){3,}To\.?\s*/i, "To ")
    .replace(/^-+[\s-]*To\s*\./, "To ")
    .replace(/^[\-\u2014]+To\.?/i, "To ")
    .replace(/To \.permit/gi, "To permit")
    .replace(/_Western/g, "Western")
    .replace(/trade\.\u2014without/gi, "trade\u2014without")
    .replace(/_understanding of\./gi, "understanding of")
    .replace(/signals, - including/gi, "signals, including")
    .replace(/through the \(S\) appropriation/gi, "through the appropriation")
    .replace(/terms as "peace\. ~ \(S\)/gi, 'terms as "peace." (S)')
    .replace(/grains\.,\.\.\.481/gi, "grains. (S)")
    .replace(/\btl:lat\b/g, "that")
    .replace(/\bSov\.fet\b/g, "Soviet")
    .replace(/\byhat\b/g, "that")
    .replace(/\s+\./g, ".")
    .replace(/\s+,/g, ",")
    .trim();
}

function isSuppressedParagraph(paragraph) {
  if (/^National Security Decision Directive Number 15$/i.test(paragraph)) return true;
  if (/^SENSITIVE$/i.test(paragraph)) return true;
  if (/^FOR THE PRESIDENT/i.test(paragraph)) return true;
  if (/^MEMORANDUM FOR/i.test(paragraph)) return true;
  return false;
}

function structureBlocks(rawText, metadata = defaultMetadata()) {
  const paragraphs = paragraphize(rawText);
  const caption = normalizeComparable(metadata.caption);
  const blocks = [];

  for (const paragraph of paragraphs) {
    if (normalizeComparable(paragraph).includes(caption) || /U\.S\. RELATIONS WITH THE USSR/i.test(paragraph)) {
      blocks.push({
        type: "caption",
        text: metadata.caption,
        classification: metadata.classification
      });
      continue;
    }

    if (isDateOnlyParagraph(paragraph) || /^r?\s*January 17, 1983$/i.test(paragraph)) {
      continue;
    }

    if (isSectionTitle(paragraph)) {
      blocks.push({
        type: "section",
        text: normalizeSectionTitle(paragraph)
      });
      continue;
    }

    if (isInsetQuote(paragraph)) {
      blocks.push({
        type: "quote",
        text: ensureEmDash(paragraph)
      });
      continue;
    }

    const priorityLead = priorityLeadPhrase(paragraph);
    if (priorityLead) {
      blocks.push({
        type: "priority",
        text: ensureEmDash(paragraph),
        lead: priorityLead
      });
      continue;
    }

    const heading = splitTopicHeading(paragraph);
    if (heading) {
      blocks.push({
        type: "topic",
        ...heading
      });
      continue;
    }

    blocks.push({
      type: "p",
      text: paragraph
    });
  }

  if (!blocks.some((block) => block.type === "caption")) {
    blocks.unshift({
      type: "caption",
      text: metadata.caption,
      classification: metadata.classification
    });
  }

  return groupQuotes(blocks);
}

function normalizeComparable(text) {
  return String(text || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

function isDateOnlyParagraph(paragraph) {
  return Boolean(dateToIso(paragraph)) && paragraph.length < 30;
}

function isSectionTitle(paragraph) {
  if (/^(Shaping|Priorities|Articulating)\b/.test(paragraph)) return true;
  if (/^[A-C]\.\s+[A-Z][A-Za-z ]+$/.test(paragraph)) return true;
  if (/^Geopolitical$/.test(paragraph)) return true;
  return false;
}

function normalizeSectionTitle(paragraph) {
  if (paragraph === "Geopolitical") return "B. Geopolitical";
  return paragraph.replace(/^c\./i, "C.");
}

function isInsetQuote(paragraph) {
  return /^(?:\u2014|-)?(?:Above all|To avoid|To seek|To permit|Expose|Prevent)\b/.test(paragraph);
}

function ensureEmDash(paragraph) {
  const trimmed = String(paragraph || "").trim().replace(/^-+/, "");
  return trimmed.startsWith("\u2014") ? trimmed : `\u2014${trimmed}`;
}

function priorityLeadPhrase(paragraph) {
  const cleaned = String(paragraph || "").replace(/^\u2014/, "");
  const leads = [
    "Sustaining steady, long-term growth in U.S. defense spending and capabilities\u2014both nuclear and conventional",
    "Creating a long-term Western consensus for dealing with the Soviet Union",
    "Maintenance of a strategic relationship with China, and efforts to minimize opportunities for a Sino-Soviet rapprochement",
    "Building and sustaining a major ideological/political offensive which, together with other efforts, will be designed to bring about evolutionary change of the Soviet system",
    "Effective opposition to Moscow's efforts to consolidate its position in Afghanistan",
    "Blocking the expansion of Soviet influence in the critical Middle East and Southwest Asia regions",
    "Maintenance of international pressure on Moscow to permit a relaxation of the current repression in Poland and a longer-term increase in diversity and independence throughout Eastern Europe",
    "Neutralization and reduction of the threat to U.S. national security interests posed by the Soviet-Cuban relationship"
  ];
  return leads.find((lead) => cleaned.startsWith(lead)) || "";
}

function splitTopicHeading(paragraph) {
  const match = String(paragraph || "").match(/^((?:\d+\.|\([a-d]\))\s+)([^:]{2,90}:)(\s+[\s\S]*)$/);
  if (!match) return null;
  return {
    prefix: match[1],
    heading: match[2],
    rest: match[3].trim()
  };
}

function groupQuotes(blocks) {
  const grouped = [];
  let quoteItems = [];

  function flushQuote() {
    if (quoteItems.length) {
      grouped.push({ type: "quoteGroup", items: quoteItems });
      quoteItems = [];
    }
  }

  for (const block of blocks) {
    if (block.type === "quote") {
      quoteItems.push(block.text);
      continue;
    }
    flushQuote();
    grouped.push(block);
  }

  flushQuote();
  return grouped;
}

function parsePageBreaks(pageBreaksText) {
  return String(pageBreaksText || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [n, facs, ...rest] = line.split("|");
      return {
        n: (n || "").trim(),
        facs: (facs || "").trim(),
        snippet: rest.join("|").trim()
      };
    })
    .filter((entry) => entry.n && entry.snippet);
}

function parseEditorialNotes(notesText) {
  return String(notesText || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [anchor, n, xmlId, target, label] = line.split("|");
      return {
        anchor: (anchor || "").trim(),
        n: (n || "").trim(),
        xmlId: (xmlId || "").trim(),
        target: (target || "").trim(),
        label: (label || "").trim()
      };
    })
    .filter((note) => note.anchor && note.n && note.xmlId);
}

function injectTokens(text, pageBreaks, editorialNotes) {
  let output = String(text || "");
  for (const pageBreak of pageBreaks) {
    if (!pageBreak.snippet) continue;
    const marker = `[[PB:${pageBreak.n}:${pageBreak.facs || ""}]]`;
    if (output.includes(marker)) continue;
    const index = output.indexOf(pageBreak.snippet);
    if (index >= 0) {
      output = output.slice(0, index) + marker + output.slice(index);
    }
  }

  for (const note of editorialNotes) {
    const marker = `[[NOTE:${note.n}:${note.xmlId}:${note.target}:${note.label}]]`;
    if (output.includes(marker)) continue;
    const index = output.indexOf(note.anchor);
    if (index >= 0) {
      const insertion = index + note.anchor.length;
      output = output.slice(0, insertion) + marker + output.slice(insertion);
    }
  }

  return output;
}

function renderInline(text, context) {
  const tokens = String(text || "").split(/(\[\[(?:PB|NOTE):[^\]]+\]\])/g);
  return tokens
    .map((token) => {
      if (token.startsWith("[[PB:")) {
        const [, n, facs] = token.match(/^\[\[PB:([^:]+):([^\]]*)\]\]$/) || [];
        if (!n) return "";
        const facsAttr = facs ? ` facs="${escapeXml(facs)}"` : "";
        return `<pb${facsAttr} n="${escapeXml(n)}" xml:id="pg_${escapeXml(n)}"/>`;
      }
      if (token.startsWith("[[NOTE:")) {
        const [, n, xmlId, target, label] =
          token.match(/^\[\[NOTE:([^:]+):([^:]+):([^:]*):([^\]]*)\]\]$/) || [];
        if (!n || !xmlId) return "";
        if (target && label) {
          return `<note n="${escapeXml(n)}" xml:id="${escapeXml(xmlId)}">See <ref target="${escapeXml(
            target
          )}">${escapeXml(label)}</ref>.</note>`;
        }
        return `<note n="${escapeXml(n)}" xml:id="${escapeXml(xmlId)}"/>`;
      }
      return annotateEntities(token, context);
    })
    .join("");
}

function annotateEntities(text, context = {}) {
  if (context.annotate === false) {
    return escapeXml(text);
  }

  let output = "";
  let index = 0;
  const source = String(text || "");

  while (index < source.length) {
    const entity = findEntityAt(source, index);
    if (entity) {
      const literal = source.slice(index, index + entity.alias.length);
      output += `<${entity.kind} ${entity.attr}="${entity.id}">${escapeXml(literal)}</${entity.kind}>`;
      index += entity.alias.length;
    } else {
      output += escapeXml(source[index]);
      index += 1;
    }
  }

  return output;
}

function findEntityAt(source, index) {
  for (const entity of ENTITY_ALIASES) {
    if (source.slice(index, index + entity.alias.length).toLowerCase() !== entity.lower) {
      continue;
    }
    if (entity.kind === "persName" && entity.alias === "Reagan" && source.slice(index + entity.alias.length, index + entity.alias.length + 8) === " Library") {
      continue;
    }

    const before = index === 0 ? "" : source[index - 1];
    const after = source[index + entity.alias.length] || "";
    if (isWordBoundary(before, true) && isWordBoundary(after, false)) {
      return entity;
    }
  }
  return null;
}

function isWordBoundary(char, isBefore) {
  if (!char) return true;
  if (/[A-Za-z0-9]/.test(char)) return false;
  return true;
}

function buildTei(rawText, metadataInput = {}) {
  const metadata = defaultMetadata(metadataInput);
  const blocks = structureBlocks(rawText, metadata);
  const pageBreaks = parsePageBreaks(metadata.pageBreaks);
  const editorialNotes = parseEditorialNotes(metadata.editorialNotes);
  const bodyXml = blocks
    .map((block) => renderBlock(block, {
      pageBreaks,
      editorialNotes,
      metadata
    }))
    .filter(Boolean)
    .join("\n");

  const docId = metadata.documentId || `d${metadata.documentNumber}`;
  const dateIso = metadata.dateIso || dateToIso(metadata.dateLabel) || "";
  const timeZone = metadata.timezoneOffset || "-05:00";
  const minDate = dateIso ? `${dateIso}T00:00:00${timeZone}` : "";
  const maxDate = dateIso ? `${dateIso}T23:59:59${timeZone}` : "";
  const attrs = [
    minDate ? `frus:doc-dateTime-max="${escapeXml(maxDate)}"` : "",
    minDate ? `frus:doc-dateTime-min="${escapeXml(minDate)}"` : "",
    `n="${escapeXml(metadata.documentNumber)}"`,
    'subtype="historical-document"',
    'type="document"',
    `xml:id="${escapeXml(docId)}"`
  ].filter(Boolean);

  const sourceNote = renderInline(metadata.sourceNote || "", {
    metadata
  });
  const head = `${escapeXml(metadata.documentNumber)}. ${renderInline(metadata.title || "", {
    metadata
  })}<note n="1" type="source" xml:id="${escapeXml(docId)}fn1">${sourceNote}</note>`;
  const dateline = renderDateline(metadata, dateIso);
  const closer = renderCloser(metadata.signer);

  return [
    `<div ${attrs.join(" ")}>`,
    `  <head>${head}</head>`,
    dateline,
    indentXml(bodyXml, 2),
    closer ? indentXml(closer, 2) : "",
    `</div>`
  ]
    .filter(Boolean)
    .join("\n");
}

function renderDateline(metadata, dateIso) {
  const place = metadata.place ? `<placeName>${escapeXml(metadata.place)}</placeName>, ` : "";
  const dateAttr = dateIso ? ` calendar="gregorian" when="${escapeXml(dateIso)}"` : "";
  const date = `<date${dateAttr}>${escapeXml(metadata.dateLabel || "")}</date>`;
  return [
    "  <opener>",
    '    <dateline rendition="#right">',
    `      ${place}${date}`,
    "    </dateline>",
    "  </opener>"
  ].join("\n");
}

function renderBlock(block, context) {
  if (block.type === "caption") {
    const title = renderInline(block.text, context);
    const classification = block.classification ? ` (${escapeXml(block.classification)})` : "";
    return `<p rend="center"><hi rend="italic">${title}</hi>${classification}</p>`;
  }

  if (block.type === "section") {
    return `<p rend="sectiontitleital">${renderInline(block.text, context)}</p>`;
  }

  if (block.type === "quoteGroup") {
    const items = block.items
      .map((item) => `  <p>${renderInline(injectTokens(item, context.pageBreaks, context.editorialNotes), context)}</p>`)
      .join("\n");
    return `<quote>\n${items}\n</quote>`;
  }

  if (block.type === "topic") {
    const rest = injectTokens(block.rest, context.pageBreaks, context.editorialNotes);
    return `<p>${escapeXml(block.prefix)}<hi rend="italic">${renderInline(block.heading, context)}</hi> ${renderInline(
      rest,
      context
    )}</p>`;
  }

  if (block.type === "priority") {
    const text = injectTokens(block.text, context.pageBreaks, context.editorialNotes);
    const cleanLead = block.lead.replace(/^\u2014/, "");
    if (text.includes(cleanLead)) {
      const rendered = renderInline(text.replace(cleanLead, `[[LEAD:${cleanLead}]]`), context).replace(
        escapeXml(`[[LEAD:${cleanLead}]]`),
        `<hi rend="italic">${renderInline(cleanLead, context)}</hi>`
      );
      return `<p>${rendered}</p>`;
    }
    return `<p>${renderInline(text, context)}</p>`;
  }

  const text = injectTokens(block.text, context.pageBreaks, context.editorialNotes);
  return `<p>${renderInline(text, context)}</p>`;
}

function renderCloser(signer) {
  if (!signer) return "";
  return [
    "<closer>",
    "  <signed>",
    `    <persName corresp="#p_RRW_1"><hi rend="strong">${escapeXml(signer)}</hi></persName>`,
    "  </signed>",
    "</closer>"
  ].join("\n");
}

function indentXml(xml, spaces) {
  const pad = " ".repeat(spaces);
  return String(xml || "")
    .split("\n")
    .map((line) => (line ? pad + line : line))
    .join("\n");
}

function renderPreview(rawText, metadataInput = {}) {
  const metadata = defaultMetadata(metadataInput);
  const blocks = structureBlocks(rawText, metadata);
  const html = [];

  html.push(`<article class="frus-preview-doc">`);
  html.push(`<h2>${escapeHtml(metadata.documentNumber)}. ${escapeHtml(metadata.title)}</h2>`);
  html.push(`<p class="dateline">${escapeHtml([metadata.place, metadata.dateLabel].filter(Boolean).join(", "))}</p>`);

  for (const block of blocks) {
    if (block.type === "caption") {
      html.push(`<p class="center"><em>${escapeHtml(block.text)}</em>${block.classification ? ` (${escapeHtml(block.classification)})` : ""}</p>`);
    } else if (block.type === "section") {
      html.push(`<p class="section-title">${escapeHtml(block.text)}</p>`);
    } else if (block.type === "quoteGroup") {
      html.push("<blockquote>");
      for (const item of block.items) {
        html.push(`<p>${escapeHtml(item)}</p>`);
      }
      html.push("</blockquote>");
    } else if (block.type === "topic") {
      html.push(`<p>${escapeHtml(block.prefix)}<em>${escapeHtml(block.heading)}</em> ${escapeHtml(block.rest)}</p>`);
    } else if (block.type === "priority") {
      const text = escapeHtml(block.text);
      html.push(`<p>${text}</p>`);
    } else {
      html.push(`<p>${escapeHtml(block.text)}</p>`);
    }
  }

  if (metadata.signer) {
    html.push(`<p class="signed"><strong>${escapeHtml(metadata.signer)}</strong></p>`);
  }

  html.push("</article>");
  return html.join("\n");
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeHtml(value) {
  return escapeXml(value).replace(/'/g, "&#39;");
}

function convert(rawText, metadataInput = {}) {
  const metadata = defaultMetadata(metadataInput);
  const relevant = extractRelevantText(rawText);
  const blocks = structureBlocks(rawText, metadata);
  const tei = buildTei(rawText, metadata);
  const previewHtml = renderPreview(rawText, metadata);
  const diagnostics = {
    sourcePageStart: relevant.startPage,
    sourcePageEnd: relevant.endPage,
    paragraphCount: paragraphize(rawText).length,
    blockCount: blocks.length,
    pageBreakCount: parsePageBreaks(metadata.pageBreaks).length,
    editorialNoteCount: parseEditorialNotes(metadata.editorialNotes).length,
    rules: LEARNED_RULES
  };

  return {
    metadata,
    tei,
    previewHtml,
    diagnostics,
    blocks
  };
}

module.exports = {
  LEARNED_RULES,
  defaultMetadata,
  deriveMetadata,
  extractRelevantText,
  paragraphize,
  structureBlocks,
  buildTei,
  renderPreview,
  convert,
  parsePageBreaks,
  parseEditorialNotes
};
