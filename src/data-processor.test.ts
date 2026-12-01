import { describe, expect, it } from "vitest";
import { utils, write } from "xlsx";
import { createMailingWorkbook } from "./data-processor";

const BASE_COLUMNS = [
  "Firma / organisation",
  "Vorname / prénom",
  "Name / nom",
  "Sprache / langue",
  "Geschlecht / genre",
  "Anrede / appel (formel)",
  "Anrede / appel (informel)",
  "Titel / titre",
  "Strasse / rue",
  "Adresszusatz / complément d’adresse",
  "PLZ / code postal",
  "Ort / localité",
  "Land / pays",
  "Paar-Kategorie / type de couple",
  "Partnerin-Anrede / appel de la partenaire (formel)",
  "Partnerin-Anrede / appel de la partenaire (informel)",
  "Wohnt mit (Vorname) / habite avec (prénom)",
  "Wohnt mit (Name) / habite avec (nom)",
  "E-Mail / courriel 1",
  "E-Mail / courriel 2",
  "Mitglieder ID / n° de membre",
];

const INVOICE_DE_COLUMNS = [
  "Status",
  "Rechnungsdatum",
  "Titel",
  "Betrag",
  "Restbetrag",
  "Beleg Nr.",
  "Rechnungs ID",
];

const INVOICE_FR_COLUMNS = [
  "Statut",
  "créé le",
  "Titre",
  "montant",
  "solde",
  "pièce comptable n°",
  "n° (ID) de la facture",
];

const QR_IBAN = "CH44 3199 9123 0008 8901 2";

type Row = Record<string, string | number | undefined>;

// Short aliases for the long Webling column names
const F = "Firma / organisation";
const VN = "Vorname / prénom";
const N = "Name / nom";
const L = "Sprache / langue";
const AF = "Anrede / appel (formel)";
const AI = "Anrede / appel (informel)";
const PAF = "Partnerin-Anrede / appel de la partenaire (formel)";
const PAI = "Partnerin-Anrede / appel de la partenaire (informel)";
const PVN = "Wohnt mit (Vorname) / habite avec (prénom)";
const PN = "Wohnt mit (Name) / habite avec (nom)";

const address = {
  "Strasse / rue": "Waisenhausplatz 21",
  "PLZ / code postal": 3011, // numeric cell, as Excel would store it
  "Ort / localité": "Bern",
  "Land / pays": "CH",
};

// One row per record type × language, plus fallbacks for missing data
const memberRows: Row[] = [
  // single_d
  { [VN]: "Anna", [N]: "Muster", [L]: "d", [AF]: "Frau", [AI]: "Liebe", ...address, "Mitglieder ID / n° de membre": 1001 },
  { [VN]: "Beat", [N]: "Beispiel", [L]: "d", ...address },
  { [N]: "Nurname", [L]: "d" },
  { [VN]: "  Trim  ", [N]: " Me ", [L]: " d ", [AF]: "Herr", [AI]: "Lieber" },
  { [VN]: "Unbekannt", [N]: "Sprache", [L]: "i" },
  // single_f
  { [VN]: "Claire", [N]: "Dupont", [L]: "f", [AF]: "Madame", [AI]: "Chère" },
  { [VN]: "Luc", [N]: "Sans", [L]: "f" },
  // language detected from salutation
  { [VN]: "Jean", [N]: "Formel", [AF]: "Monsieur", [AI]: "Cher" },
  { [VN]: "Paul", [N]: "Informel", [AI]: "Cher" },
  { [VN]: "Marie", [N]: "Couple", [AF]: "Madame & Monsieur" },
  // company
  { [F]: "Velo AG", [L]: "d", ...address },
  { [F]: "Vélo SA", [L]: "f" },
  // company_person
  { [F]: "Velo AG", [VN]: "Clara", [N]: "Chef", [L]: "d", [AF]: "Frau", [AI]: "Liebe" },
  { [F]: "Velo AG", [VN]: "Carl", [N]: "Ohne", [L]: "d" },
  { [F]: "Vélo SA", [VN]: "Chloé", [N]: "Patronne", [L]: "f", [AF]: "Madame", [AI]: "Chère" },
  { [F]: "Vélo SA", [VN]: "Cédric", [N]: "Sans", [L]: "f" },
  // partner_identical_name (partner last name empty)
  { [VN]: "Hans", [N]: "Meier", [L]: "d", [AF]: "Herr", [AI]: "Lieber", [PVN]: "Lisa", [PAF]: "Frau", [PAI]: "Liebe" },
  // partner_identical_name (same last name)
  { [VN]: "Max", [N]: "Graf", [L]: "d", [PVN]: "Mia", [PN]: "Graf" },
  { [VN]: "Pierre", [N]: "Martin", [L]: "f", [AF]: "Monsieur", [AI]: "Cher", [PVN]: "Sophie", [PN]: "Martin", [PAF]: "Madame", [PAI]: "Chère" },
  // partner
  { [VN]: "Urs", [N]: "Keller", [L]: "d", [AF]: "Herr", [AI]: "Lieber", [PVN]: "Eva", [PN]: "Huber", [PAF]: "Frau", [PAI]: "Liebe" },
  { [VN]: "Tom", [N]: "Weber", [L]: "d", [PVN]: "Lea", [PN]: "Frei" },
  { [VN]: "Marc", [N]: "Blanc", [L]: "f", [AF]: "Monsieur", [AI]: "Cher", [PVN]: "Julie", [PN]: "Noir", [PAF]: "Madame", [PAI]: "Chère" },
  { [VN]: "Luc", [N]: "Roux", [L]: "f", [PVN]: "Anne", [PN]: "Vert" },
  // extra columns must be dropped from the output
  { [VN]: "Extra", [N]: "Spalte", [L]: "d", "Irrelevant": "drop me" },
];

function toXlsx(rows: Row[], columns: string[]): ArrayBuffer {
  const ws = utils.json_to_sheet(rows, { header: columns });
  const wb = utils.book_new();
  utils.book_append_sheet(wb, ws, "Export");
  return write(wb, { type: "array", bookType: "xlsx" });
}

/** Run the pipeline and return the output sheet as rows of cells (incl. header row) */
function run(rows: Row[], columns: string[], iban = "") {
  const wb = createMailingWorkbook(toXlsx(rows, columns), iban);
  expect(wb.SheetNames).toEqual(["Data"]);
  return utils.sheet_to_json<unknown[]>(wb.Sheets["Data"], {
    header: 1,
    defval: null,
  });
}

/** Like run(), but as objects keyed by output column */
function runObjects(rows: Row[], columns: string[], iban = "") {
  const [header, ...data] = run(rows, columns, iban) as unknown[][];
  return data.map((r) =>
    Object.fromEntries(header.map((h, i) => [h as string, r[i]]))
  );
}

describe("createMailingWorkbook", () => {
  it("generates address lines and greetings for all record types", () => {
    expect(
      run(memberRows, [...BASE_COLUMNS, "Irrelevant"])
    ).toMatchSnapshot();
  });

  it("generates the expected greetings for key cases", () => {
    const out = runObjects(memberRows, [...BASE_COLUMNS, "Irrelevant"]);
    const pick = (i: number) => [
      out[i]["Adressline 1"],
      out[i]["Adressline 2"],
      out[i]["Greeting informal"],
      out[i]["Greeting formal"],
    ];

    expect(pick(0)).toEqual(["Frau", "Anna Muster", "Liebe Anna", "Liebe Frau Muster"]);
    expect(pick(3)).toEqual(["Herr", "Trim Me", "Lieber Trim", "Lieber Herr Me"]);
    expect(pick(5)).toEqual(["Madame", "Claire Dupont", "Chère Claire,", "Chère Madame Dupont,"]);
    expect(pick(10)).toEqual([null, "Velo AG", "Hallo Velo AG", "Sehr geehrte Damen und Herren"]);
    expect(pick(16)).toEqual(["Herr & Frau", "Hans & Lisa Meier", "Lieber Hans, liebe Lisa", "Guten Tag"]);
    expect(pick(19)).toEqual(["Herr & Frau", "Urs Keller & Eva Huber", "Lieber Urs, liebe Eva", "Lieber Herr Keller, liebe Frau Huber"]);
    expect(out[23]).not.toHaveProperty("Irrelevant");
  });

  it("adds account and QR reference for German invoice exports", () => {
    const rows: Row[] = [
      { ...memberRows[0], "Rechnungs ID": "21000000000313947143000901", Betrag: 50 },
      { ...memberRows[5], "Rechnungs ID": 1234, Betrag: 80 },
    ];
    const out = runObjects(rows, [...BASE_COLUMNS, ...INVOICE_DE_COLUMNS], QR_IBAN);

    // reference example from the Swiss QR-bill implementation guidelines
    expect(out[0].Reference).toBe("21 00000 00003 13947 14300 09017");
    expect(out[0].Account).toBe(QR_IBAN);
    expect(out[1].Reference).toBe("00 00000 00000 00000 00000 12347");
    expect(
      run(rows, [...BASE_COLUMNS, ...INVOICE_DE_COLUMNS], QR_IBAN)
    ).toMatchSnapshot();
  });

  it("adds account and QR reference for French invoice exports", () => {
    const rows: Row[] = [{ ...memberRows[5], "n° (ID) de la facture": 1234, montant: 80 }];
    const out = runObjects(rows, [...BASE_COLUMNS, ...INVOICE_FR_COLUMNS], QR_IBAN);

    expect(out[0].Reference).toBe("00 00000 00000 00000 00000 12347");
    expect(
      run(rows, [...BASE_COLUMNS, ...INVOICE_FR_COLUMNS], QR_IBAN)
    ).toMatchSnapshot();
  });

  it("keeps invoice columns but adds no reference without IBAN", () => {
    const rows: Row[] = [{ ...memberRows[0], "Rechnungs ID": 1234 }];
    const out = runObjects(rows, [...BASE_COLUMNS, ...INVOICE_DE_COLUMNS]);

    expect(out[0].Account).toBeNull();
    expect(out[0].Reference).toBeNull();
    expect(out[0]["Rechnungs ID"]).toBe("1234");
  });

  it("rejects files without data", () => {
    expect(() => run([], BASE_COLUMNS)).toThrowErrorMatchingSnapshot();
  });

  it("rejects files with missing member columns", () => {
    const columns = BASE_COLUMNS.filter((c) => c !== N && c !== L);
    expect(() => run([{ [VN]: "Anna" }], columns)).toThrowErrorMatchingSnapshot();
  });

  it("rejects invoice runs without invoice columns", () => {
    expect(() => run([memberRows[0]], BASE_COLUMNS, QR_IBAN)).toThrowErrorMatchingSnapshot();
  });

  it("rejects invoice runs with incomplete invoice columns", () => {
    const columns = [...BASE_COLUMNS, ...INVOICE_DE_COLUMNS.filter((c) => c !== "Betrag")];
    expect(() => run([memberRows[0]], columns, QR_IBAN)).toThrowErrorMatchingSnapshot();
  });
});
