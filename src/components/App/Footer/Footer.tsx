import { Trans, useTranslation } from "react-i18next";
import "./Footer.css";

export default function Footer() {
  const { t, i18n } = useTranslation();

  const orgLink =
    i18n.language === "fr" ? "https://verts.ch" : "https://gruene.ch";
  const email = i18n.language === "fr" ? "verts@verts.ch" : "gruene@gruene.ch";

  return (
    <footer className="footer">
      <p className="footer__privacy">{t("privacy")}</p>
      <div className="footer__imprint">
        <a href={orgLink} target="_blank">
          <img
            className="footer_logo"
            src="/gruene-les-vert-e-s_vector-green.svg"
            alt="Logo"
          />
        </a>
        <p>
          <strong>
            <a href={orgLink} target="_blank">
              {t("org-name")}
            </a>
          </strong>
          <br />
          Waisenhausplatz 21
          <br />
          3011 Bern
          <br />
          <a className="footer_mail" href={`mailto:${email}`} target="_blank">
            {email}
          </a>
        </p>
      </div>
      <p className="footer__credits">
        <Trans
          i18nKey="imprint"
          values={{ orgName: t("org-name") }}
          components={{ org: <a href={orgLink} target="_blank" /> }}
        />
        <br />
        <Trans
          i18nKey="license"
          components={{
            github: (
              <a
                href="https://github.com/grueneschweiz/mailing.gruenetools.ch"
                target="_blank"
              />
            ),
          }}
        />
      </p>
    </footer>
  );
}
