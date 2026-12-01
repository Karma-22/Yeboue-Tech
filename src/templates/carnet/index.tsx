import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { formatPhone } from "@/lib/utils/phone";
import { mono } from "../fonts";
import { TemplateStyle } from "../kit/style";
import { byPhoto, fit } from "../kit/text";
import { bareAmount, ContactLinks, LanguageLink, navOf, Photo, PoweredBy, sectionId } from "../parts";
import type { Template, TemplateData, TemplateItem } from "../types";
import { CarnetMotion } from "./motion";
import { STYLE } from "./style";

/** Une ligne du ticket : le nom, les pointillés, le montant. `big` : sa photo occupe toute la largeur. */
function Row({ item, data, big = false }: { item: TemplateItem; data: TemplateData; big?: boolean }) {
  return (
    <li className={big ? "crn-row crn-big" : "crn-row"}>
      <ItemTrigger item={item} className="crn-open">
        {item.photo && <Photo src={big ? item.photo.large : item.photo.thumb} className="crn-shot" />}
        <span className="crn-text">
          <span className="crn-line">
            <span className="crn-item">{item.name}</span>
            <span className="crn-dots" aria-hidden="true" />
            <span className="crn-sum">{item.available ? bareAmount(item) : data.labels.soldOut}</span>
          </span>
          {item.description && <span className="crn-desc">{item.description}</span>}
        </span>
      </ItemTrigger>
      <QuickAdd item={item} className="crn-add" />
    </li>
  );
}

/**
 * Carnet : le ticket de caisse. Il sort de l'imprimante à l'ouverture de la
 * page, puis chaque rubrique s'imprime ligne après ligne quand on y arrive ;
 * les photos passent du noir de l'impression à leurs couleurs.
 */
export const Carnet: Template = ({ data }) => (
  <div data-template="carnet" data-theme="light" className={`crn ${mono.variable}`}>
    <TemplateStyle css={STYLE} />
    <CarnetMotion />
    <div className="crn-ground" aria-hidden="true" />

    <div className="crn-shop">
      <div className="crn-machine" aria-hidden="true">
        <span className="crn-brand">{data.typeLabel}</span>
        <span className="crn-keys">
          <span className="crn-key" />
          <span className="crn-key" />
        </span>
      </div>

      <div className="crn-feed">
        <div className="crn-print">
          <div className="crn-paper">
            <header>
              <div className="crn-head">
                <div>
                  {data.logoUrl && <Photo src={data.logoUrl} alt="" className="crn-logo" />}
                  <h1 className="crn-title crn-name" style={fit(data.name)}>{data.name}</h1>
                  <div className="crn-lines">
                    <p>{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
                    {data.address && <p>{data.address}</p>}
                    {data.hours && <p>{data.hours}</p>}
                    {data.phone && <p>Tél {formatPhone(data.phone)}</p>}
                  </div>
                  {data.description && <p className="crn-about">{data.description}</p>}
                </div>
                {data.coverUrl && <Photo eager src={data.coverUrl} className="crn-shot crn-cover" />}
              </div>
              {data.tableLabel && (
                <>
                  <div className="crn-rule" aria-hidden="true" />
                  <p className="crn-table">
                    <span>N°</span>
                    <span>{data.tableLabel}</span>
                  </p>
                </>
              )}
              <p className="crn-stamp" aria-hidden="true">
                {data.labels.welcome}
              </p>
            </header>

            <div className="crn-bar">
              <CategoryNav categories={navOf(data)} offset={56} className="crn-nav" linkClassName="crn-nav-link" activeClassName="crn-nav-on" />
              <LanguageLink data={data} className="crn-lang" />
            </div>

            <main>
              {data.categories.map((category) => {
                const { withPhoto, plain } = byPhoto(category);
                const lead = withPhoto.find((item) => item.available) ?? withPhoto[0];
                return (
                  <section key={category.id} id={sectionId(category)} className="crn-cat">
                    <div className="crn-cat-head">
                      <h2 className="crn-title crn-cat-name">{category.name}</h2>
                    </div>
                    <ul className="crn-list">
                      {lead && <Row item={lead} data={data} big />}
                      {[...withPhoto.filter((item) => item !== lead), ...plain].map((item) => (
                        <Row key={item.id} item={item} data={data} />
                      ))}
                    </ul>
                  </section>
                );
              })}
            </main>

            <footer className="crn-end">
              <p className="crn-title crn-thanks">{data.labels.thanks}</p>
              <div className="crn-code" aria-hidden="true">
                <span className="crn-scan" />
              </div>
              <ContactLinks data={data} className="crn-contact" />
              <PoweredBy data={data} className="crn-by" />
            </footer>
          </div>
          <div className="crn-torn" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
);
