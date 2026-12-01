import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { CrepusculeMotion } from "./motion";
import { Scene } from "./scene";
import { FONTS, STYLE } from "./style";

/**
 * Crépuscule : le soir sur la lagune, vu de la terrasse. Le soleil descend
 * derrière le pont, les fenêtres de l'autre rive s'allument ; chaque catégorie
 * est un étage de la façade, et chaque article une fenêtre dont les volets
 * s'ouvrent.
 */
export const Crepuscule: Template = ({ data }) => (
  <div data-template="crepuscule" data-theme="dark" className="crp">
    <TemplateStyle css={STYLE} fonts={FONTS} preload="righteous-400.woff2" />
    <CrepusculeMotion />
    <div className="crp-wall" aria-hidden="true" />

    <header className="crp-sky">
      <div className="crp-bands" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((band) => (
          <span key={band} className="crp-band" data-band="" style={{ "--b": band, height: `${98 - band * 13}%` } as React.CSSProperties} />
        ))}
      </div>
      <div className="crp-in">
        <div className="crp-top">
          {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="crp-logo" />}
          <div className="crp-right">
            {data.tableLabel && <p className="crp-chip">{data.tableLabel}</p>}
            <LanguageLink data={data} className="crp-chip" />
          </div>
        </div>
        <div className="crp-head">
          <h1 className="crp-title crp-name" style={fit(data.name)} aria-label={data.name}>
            <span aria-hidden="true">
              {data.name.split(/\s+/).map((word, index) => (
                <span key={index}>
                  {index > 0 && " "}
                  <span className="crp-word" style={{ "--i": index } as React.CSSProperties}>
                    {word}
                  </span>
                </span>
              ))}
            </span>
          </h1>
          <p className="crp-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
          {data.description && <p className="crp-about">{data.description}</p>}
        </div>
      </div>
      <div className="crp-view">
        <Scene />
      </div>
    </header>

    <div className="crp-bar">
      <CategoryNav categories={navOf(data)} offset={64} className="crp-nav" linkClassName="crp-nav-link" activeClassName="crp-nav-on" idleClassName="crp-nav-off" />
    </div>

    <main>
      {data.categories.map((category) => {
        const { withPhoto, plain } = byPhoto(category);
        return (
          <section key={category.id} id={sectionId(category)} className="crp-floor">
            <div className="crp-in">
              <h2 className="crp-title crp-cat-name">{category.name}</h2>
              <ul className="crp-grid" data-count={category.items.length}>
                {[...withPhoto, ...plain].map((item) => (
                  <li key={item.id} className="crp-item">
                    <ItemTrigger item={item} className="crp-open">
                      <span className="crp-window" data-lit={item.photo ? undefined : ""}>
                        {item.photo ? <Photo src={item.photo.large} /> : item.name}
                      </span>
                      <span className="crp-sill" />
                      <span className="crp-words">
                        {item.photo && <span className="crp-drink">{item.name}</span>}
                        <span className="crp-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                        {item.description && <span className="crp-desc">{item.description}</span>}
                      </span>
                    </ItemTrigger>
                    <QuickAdd item={item} className="crp-add" />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        );
      })}
    </main>

    <footer className="crp-foot">
      <div className="crp-in">
        <p className="crp-title crp-foot-name">{data.name}</p>
        <div className="crp-facts">
          {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
          {data.hours && <p>{data.hours}</p>}
        </div>
        <ContactLinks data={data} className="crp-contact" />
        <PoweredBy data={data} className="crp-by" />
      </div>
    </footer>
  </div>
);
