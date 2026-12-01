import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { EpureMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/**
 * Épure : le plan d'architecte. Le nom et la façade, cotés ; un cartouche avec
 * l'adresse et les horaires ; chaque plat est une pièce repérée, son prix est
 * sa cote ; ce qui n'a pas de photo est dans la nomenclature.
 */
export const Epure: Template = ({ data }) => {
  const cells = [
    [data.typeLabel, data.district || data.city],
    [data.labels.hours, data.hours],
    [data.labels.address, data.address || placeOf(data)],
  ].filter(([, value]) => value);
  return (
    <div data-template="epure" data-theme="light" className="epu">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="ibm-plex-mono-600.woff2" />
      <EpureMotion />
      <div className="epu-sheet" aria-hidden="true" />

      <header className="epu-hero epu-in">
        {(data.tableLabel || data.languageSwitch) && (
          <div className="epu-top">
            {data.tableLabel && <p className="epu-table">{data.tableLabel}</p>}
            <LanguageLink data={data} className="epu-lang" />
          </div>
        )}
        <div className={data.coverUrl ? "epu-scene" : undefined}>
          <div>
            {data.logoUrl && <Photo src={data.logoUrl} alt="" className="mt-5 size-14" />}
            <h1 className="epu-title epu-name" style={fit(data.name)}>{data.name}</h1>
            {data.description && <p className="epu-about">{data.description}</p>}
          </div>
          {data.coverUrl && (
            <div className="epu-figure">
              <span className="epu-dim" aria-hidden="true">
                {data.district || data.city}
              </span>
              <div className="epu-frame">
                <Photo eager src={data.coverUrl} />
              </div>
            </div>
          )}
        </div>
        <dl className="epu-cartouche">
          {cells.map(([label, value], index) => (
            <div key={label} className={index === cells.length - 1 && cells.length % 2 === 1 ? "epu-cell epu-wide" : "epu-cell"}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="epu-bar">
        <CategoryNav categories={navOf(data)} offset={56} className="epu-nav" linkClassName="epu-nav-link" activeClassName="epu-nav-on" idleClassName="epu-nav-off" />
      </div>

      <main className="epu-in">
        {data.categories.map((category, index) => {
          const { withPhoto, plain } = byPhoto(category);
          const ref = (id: string) => `${index + 1}.${category.items.findIndex((item) => item.id === id) + 1}`;
          return (
            <section key={category.id} id={sectionId(category)} className="epu-cat">
              <div className="epu-cat-head">
                <span className="epu-no" aria-hidden="true">
                  {index + 1}
                </span>
                <h2 className="epu-title epu-cat-name">{category.name}</h2>
                <span className="epu-cat-rule" aria-hidden="true" />
              </div>
              {withPhoto.length > 0 && (
                <ul className="epu-grid">
                  {withPhoto.map((item) => (
                    <li key={item.id} className="epu-piece">
                      <ItemTrigger item={item} className="epu-open">
                        <span className="epu-dim">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                        <span className="epu-shot">
                          <Photo src={item.photo!.large} />
                        </span>
                        <span className="epu-text">
                          <span className="epu-ref">{ref(item.id)}</span>
                          <span className="epu-item">{item.name}</span>
                          {item.description && <span className="epu-desc">{item.description}</span>}
                        </span>
                      </ItemTrigger>
                      <QuickAdd item={item} className="epu-add" />
                    </li>
                  ))}
                </ul>
              )}
              {plain.length > 0 && (
                <ul className="epu-parts" data-long={plain.length >= 2 ? "" : undefined}>
                  {plain.map((item) => (
                    <li key={item.id} className="epu-row">
                      <ItemTrigger item={item} className="epu-row-open">
                        <span className="epu-ref">{ref(item.id)}</span>
                        <span className="epu-item">{item.name}</span>
                        <span className="epu-cost">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                        {item.description && <span className="epu-desc">{item.description}</span>}
                      </ItemTrigger>
                      <QuickAdd item={item} className="epu-add" />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </main>

      <footer className="epu-foot">
        <div className="epu-in">
          <p className="epu-title epu-foot-name">{data.name}</p>
          <div className="epu-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="epu-contact" />
          <PoweredBy data={data} className="epu-by" />
        </div>
      </footer>
    </div>
  );
};
