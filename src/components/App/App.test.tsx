import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import i18n from "../../i18n";
import App from "./App";

// Node has no localStorage; the app only reads/writes two settings
const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => store.set(k, v),
});

describe("App", () => {
  it.each([
    ["de", "GRÜNE Schweiz", "https://gruene.ch"],
    ["en", "GREENS Switzerland", "https://gruene.ch"],
    ["fr", "les VERT-E-S suisses", "https://verts.ch"],
  ])("renders in %s with working links", async (lang, orgName, orgUrl) => {
    await i18n.changeLanguage(lang);
    const html = renderToStaticMarkup(<App />);

    // step 1: link to Webling
    expect(html).toMatch(
      /<a href="https:\/\/gps\.webling\.ch\/admin#\/members\/find" target="_blank">Webling<\/a>/
    );
    // step 1.1: <strong> kept from translation
    expect(html).toMatch(/<li>[^<]*<strong>[^<]+<\/strong>/);
    // footer credits: org and GitHub links with their text
    expect(html).toContain(
      `<a href="${orgUrl}" target="_blank">${orgName}</a>.`
    );
    expect(html).toContain(
      '<a href="https://github.com/grueneschweiz/mailing.gruenetools.ch" target="_blank">GitHub</a>'
    );
    // no unreplaced placeholders or tags
    expect(html).not.toMatch(/\{\{|&lt;|<(webling|org|github)/);
  });
});
