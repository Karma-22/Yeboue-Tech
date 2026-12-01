import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { TableDhoteMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** Le fleuron des cartes de restaurant : deux filets, deux volutes, un losange. */
function Ornament() {
  return (
    <svg viewBox="0 0 220 20" fill="none" aria-hidden="true" className="tdh-orn">
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M94 10H4" />
        <path d="M126 10h90" />
        <path d="M86 10c2.5-6 9-6 11 0M134 10c-2.5 6-9 6-11 0" />
      </g>
      <path d="M110 3.5 116.5 10 110 16.5 103.5 10z" fill="currentColor" />
    </svg>
  );
}

/**
 * Table d'hôte : la carte reliée. La couverture s'ouvre comme un livret ; sur
 * le papier, tout est centré, et chaque plat a son médaillon.
 */
export const TableDhote: Template = ({ data }) => (
  <div data-template="table-dhote" data-theme="light" className="tdh">
    <TemplateStyle css={STYLE} fonts={FONTS} preload="fraunces-400-italic.woff2" />
    <TableDhoteMotion />
    <div className="tdh-cloth" aria-hidden="true" />

    <div className="tdh-book">
      <span className="tdh-ribbon" aria-hidden="true" />
      <div className="tdh-cover" aria-hidden="true">
        <p className="tdh-serif">{data.name}</p>
        <Ornament />
        <p>{data.labels.menu}</p>
      </div>

      <div className="tdh-paper">
        <header className="tdh-head">
          <div className="tdh-top">
            {data.tableLabel && <p>{data.tableLabel}</p>}
            <LanguageLink data={data} className="tdh-lang" />
          </div>
          {data.logoUrl && <Photo src={data.logoUrl} alt="" className="tdh-logo" />}
          <h1 className="tdh-serif tdh-name" style={fit(data.name)}>{data.name}</h1>
          <Ornament />
          <p className="tdh-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
          {data.description && <p className="tdh-serif tdh-about">{data.description}</p>}
          {data.coverUrl && (
            <div className="tdh-portrait">
              <Photo eager src={data.coverUrl} />
            </div>
          )}
        </header>

        <div className="tdh-bar">
          <CategoryNav categories={navOf(data)} offset={56} className="tdh-nav" linkClassName="tdh-nav-link" activeClassName="tdh-nav-on" idleClassName="tdh-nav-off" />
        </div>

        <main>
          {data.categories.map((category) => (
            <section key={category.id} id={sectionId(category)} className="tdh-cat">
              <h2 className="tdh-serif tdh-cat-name">{category.name}</h2>
              <ul className="tdh-list">
                {category.items.map((item) => (
                  <li key={item.id} className="tdh-item">
                    <ItemTrigger item={item} className="tdh-open">
                      {item.photo && (
                        <span className="tdh-oval">
                          <Photo src={item.photo.thumb} />
                        </span>
                      )}
                      <span className="tdh-dish">{item.name}</span>
                      {item.description && <span className="tdh-desc">{item.description}</span>}
                      <span className="tdh-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                    </ItemTrigger>
                    <QuickAdd item={item} className="tdh-add" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </main>

        <footer className="tdh-foot">
          <p className="tdh-serif tdh-thanks">{data.labels.thanks}</p>
          <div className="tdh-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="tdh-contact" />
          <PoweredBy data={data} className="tdh-by" />
        </footer>
      </div>
    </div>
  </div>
);
