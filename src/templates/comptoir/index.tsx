import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, firstPhotos, fit } from "../kit/text";
import { bareAmount, ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, sectionId } from "../parts";
import type { Template, TemplateData, TemplateItem } from "../types";
import { Glass, Hanging } from "./glasses";
import { ComptoirMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** Un article, posé sur l'étagère : sa photo ou son verre dessiné, et son prix sur un sous-verre. */
function Served({ item, data, index }: { item: TemplateItem; data: TemplateData; index: number }) {
  const amount = bareAmount(item);
  return (
    <li className="cmp-card">
      <ItemTrigger item={item} className="cmp-open">
        <span className="cmp-shot" data-tile={item.photo ? undefined : ""}>
          {item.photo ? <Photo src={item.photo.large} /> : <Glass kind={index} />}
          {!item.available && <span className="cmp-off">{data.labels.soldOut}</span>}
          {amount && (
            <span className="cmp-coaster" data-long={item.price === null ? "" : undefined}>
              <b>{amount}</b>
              {item.price !== null && <small>F</small>}
            </span>
          )}
        </span>
        <span className="cmp-words">
          <span className="cmp-item">{item.name}</span>
          {item.description && <span className="cmp-desc">{item.description}</span>}
        </span>
      </ItemTrigger>
      <QuickAdd item={item} className="cmp-add" />
    </li>
  );
}

/**
 * Comptoir : le bar, la nuit. Les verres pendent au-dessus de la photo, deux
 * verres glissent sur le comptoir ; chaque catégorie est une étagère, chaque
 * prix un sous-verre.
 */
export const Comptoir: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="comptoir" data-theme="dark" className="cmp">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="caprasimo-400.woff2" />
      <ComptoirMotion />
      <div className="cmp-ground" aria-hidden="true" />

      <header className="cmp-hero" data-cover={cover ? "" : undefined}>
        <div className="cmp-top">
          <div className="cmp-in cmp-line">
            {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="cmp-logo" />}
            <div className="cmp-right">
              {data.tableLabel && <p>{data.tableLabel}</p>}
              <LanguageLink data={data} className="cmp-lang" />
            </div>
          </div>
          <div className="cmp-rack" aria-hidden="true">
            {Array.from({ length: 14 }, (_, index) => (
              <Hanging key={index} kind={(index * 7) % 5} />
            ))}
          </div>
        </div>
        {cover && (
          <div className="cmp-scene" aria-hidden="true">
            <Photo eager src={cover} />
          </div>
        )}
        <div className="cmp-counter">
          <div className="cmp-served" aria-hidden="true">
            <span className="cmp-pushed">
              <Glass kind={0} />
            </span>
            <span className="cmp-pushed">
              <Glass kind={1} />
            </span>
          </div>
          <div className="cmp-in">
            <h1 className="cmp-title cmp-name" style={fit(data.name)}>{data.name}</h1>
            <p className="cmp-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
            {data.description && <p className="cmp-about">{data.description}</p>}
          </div>
        </div>
      </header>

      <div className="cmp-bar">
        <CategoryNav categories={navOf(data)} offset={64} className="cmp-nav" linkClassName="cmp-nav-link" activeClassName="cmp-nav-on" idleClassName="cmp-nav-off" />
      </div>

      <main>
        {data.categories.map((category, shelf) => {
          const { withPhoto, plain } = byPhoto(category);
          return (
            <section key={category.id} id={sectionId(category)} className="cmp-cat">
              <div className="cmp-in">
                <h2 className="cmp-title cmp-cat-name">{category.name}</h2>
              </div>
              <ul className="cmp-row">
                {[...withPhoto, ...plain].map((item, index) => (
                  <Served key={item.id} item={item} data={data} index={index + shelf * 2} />
                ))}
              </ul>
              <div className="cmp-plank" aria-hidden="true" />
            </section>
          );
        })}
      </main>

      <footer className="cmp-foot">
        <div className="cmp-in">
          <p className="cmp-title cmp-foot-name">{data.name}</p>
          <div className="cmp-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="cmp-contact" />
          <PoweredBy data={data} className="cmp-by" />
        </div>
      </footer>
    </div>
  );
};
