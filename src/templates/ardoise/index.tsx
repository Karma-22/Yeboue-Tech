import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { fit } from "../kit/text";
import { bareAmount, ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, sectionId } from "../parts";
import type { Template } from "../types";
import { ArdoiseMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** Un trait de craie, tiré à main levée. */
function Line() {
  return (
    <svg viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true" className="ard-line">
      <path d="M3 9.5C38 3 71 13.5 112 7.5S196 3.5 237 9" pathLength={1} />
    </svg>
  );
}

/**
 * Ardoise : le tableau noir du maquis. Un cadre de bois, une photo tenue par
 * deux aimants, tout écrit à la craie ; une rupture se raye d'un trait.
 */
export const Ardoise: Template = ({ data }) => (
  <div data-template="ardoise" data-theme="dark" className="ard">
    <TemplateStyle css={STYLE} fonts={FONTS} preload="caveat-700.woff2" />
    <ArdoiseMotion />
    <div className="ard-slate" aria-hidden="true" />
    <div className="ard-frame" aria-hidden="true" />

    <header className="ard-hero ard-in">
      {(data.tableLabel || data.languageSwitch) && (
        <div className="ard-top">
          {data.tableLabel && <p className="ard-table">{data.tableLabel}</p>}
          <LanguageLink data={data} className="ard-lang" />
        </div>
      )}
      <div className="ard-scene">
        <div>
          {data.logoUrl && <Photo src={data.logoUrl} alt="" className="ard-logo" />}
          <h1 className="ard-chalk ard-name" style={fit(data.name)} aria-label={data.name}>
            <span aria-hidden="true">
              {data.name.split(/\s+/).map((word, index) => (
                <span key={index}>
                  {index > 0 && " "}
                  <span className="ard-word" style={{ "--i": index } as React.CSSProperties}>
                    {word}
                  </span>
                </span>
              ))}
            </span>
          </h1>
          <Line />
          <p className="ard-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
          {data.description && <p className="ard-about">{data.description}</p>}
        </div>
        {data.coverUrl && (
          <figure className="ard-photo">
            <Photo eager src={data.coverUrl} />
            <figcaption>{data.hours || placeOf(data)}</figcaption>
          </figure>
        )}
      </div>
    </header>

    <div className="ard-bar">
      <CategoryNav categories={navOf(data)} offset={72} className="ard-nav" linkClassName="ard-nav-link" activeClassName="ard-nav-on" idleClassName="ard-nav-off" />
    </div>

    <main className="ard-in">
      {data.categories.map((category) => (
        <section key={category.id} id={sectionId(category)} className="ard-cat">
          <div className="ard-cat-head">
            <h2 className="ard-chalk ard-cat-name">{category.name}</h2>
            <Line />
          </div>
          <ul className="ard-list">
            {category.items.map((item) => (
              <li key={item.id} className="ard-item">
                <ItemTrigger item={item} className="ard-open">
                  {item.photo && (
                    <span className="ard-shot">
                      <Photo src={item.photo.thumb} />
                    </span>
                  )}
                  <span className="ard-words">
                    <span className="ard-row">
                      <span className="ard-dish">{item.name}</span>
                      <span className="ard-dots" aria-hidden="true" />
                      <span className="ard-price">{item.available ? bareAmount(item) : data.labels.soldOut}</span>
                    </span>
                    {item.description && <span className="ard-desc block">{item.description}</span>}
                  </span>
                </ItemTrigger>
                <QuickAdd item={item} className="ard-add" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>

    <footer className="ard-foot">
      <div className="ard-in">
        <p className="ard-chalk ard-thanks">{data.labels.thanks} !</p>
        <div className="ard-facts">
          {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
          {data.hours && <p>{data.hours}</p>}
        </div>
        <ContactLinks data={data} className="ard-contact" />
        <PoweredBy data={data} className="ard-by" />
      </div>
    </footer>
  </div>
);
