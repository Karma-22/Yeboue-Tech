import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, firstPhotos, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { MarcheMotion } from "./motion";
import { Produce } from "./produce";
import { FONTS, STYLE } from "./style";

/** Ce qui tombe dans la caisse : [place en %, hauteur en rem, taille en rem, angle, produit]. Le téléphone garde les dix premiers. */
const PILE = [
  [10, -1.6, 7, -14, 0], [30, -2.2, 7.6, 22, 2], [52, -1.4, 6.6, -8, 4], [73, -2.4, 7.8, 16, 1], [92, -1.2, 6.8, -20, 0],
  [20, 2.6, 6.4, 30, 3], [42, 2.4, 6.8, -26, 5], [63, 2.8, 6.2, 12, 0], [84, 2.2, 6.6, -34, 2], [4, 2.2, 5.8, 18, 4],
  [17, -2, 7.4, 8, 1], [37, -1.2, 6.4, -18, 3], [59, -2.2, 7.2, 26, 0], [80, -1.4, 6.8, -10, 5], [97, 2.4, 6.2, 20, 1], [50, 4.6, 5.8, -12, 3], [27, 5, 5.4, 14, 0], [72, 5, 5.6, -22, 4],
] as const;

/**
 * Marché : la caisse du marché. Des produits dessinés tombent dans la caisse
 * peinte au nom du lieu, devant la photo ; chaque rayon est un grand aplat, un
 * produit roule le long de son titre, et le prix pend sur un carton.
 */
export const Marche: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="marche" data-theme="light" className="mch">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="anton-400.woff2" />
      <MarcheMotion />
      <div className="mch-ground" aria-hidden="true" />

      <header className="mch-hero" data-cover={cover ? "" : undefined}>
        {cover && (
          <div className="mch-photo" aria-hidden="true">
            <Photo eager src={cover} />
          </div>
        )}
        <div className="mch-top">
          {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="mch-logo" />}
          <div className="mch-right">
            {data.tableLabel && <p className="mch-chip">{data.tableLabel}</p>}
            <LanguageLink data={data} className="mch-chip" />
          </div>
        </div>
        <div className="mch-crate">
          <div className="mch-pile" aria-hidden="true">
            {PILE.map(([x, y, size, angle, kind], index) => (
              <Produce
                key={index}
                kind={kind}
                tone={index}
                className="mch-fall"
                style={{ "--x": `${x}%`, "--y": `${y}rem`, "--s": `${size}rem`, "--r": `${angle}deg`, "--d": `${((index * 7) % 10) * 70}ms` } as React.CSSProperties}
              />
            ))}
          </div>
          <div className="mch-planks">
            <div className="mch-in">
              <h1 className="mch-title mch-name" style={fit(data.name)}>{data.name}</h1>
              <p className="mch-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
              {data.description && <p className="mch-about">{data.description}</p>}
            </div>
          </div>
        </div>
      </header>

      <div className="mch-bar">
        <CategoryNav categories={navOf(data)} offset={64} className="mch-nav" linkClassName="mch-nav-link" activeClassName="mch-nav-on" idleClassName="mch-nav-off" />
      </div>

      <main>
        {data.categories.map((category, index) => {
          const { withPhoto, plain } = byPhoto(category);
          const items = [...withPhoto, ...plain];
          return (
            <section key={category.id} id={sectionId(category)} className="mch-cat">
              <div className="mch-in">
                <div className="mch-cat-head">
                  <h2 className="mch-title mch-cat-name" style={fit(category.name)}>{category.name}</h2>
                  <Produce kind={index} tone={index} className="mch-roll" />
                </div>
                <ul className="mch-grid" data-two={items.length === 2 ? "" : undefined} data-three={items.length === 3 ? "" : undefined}>
                  {items.map((item, position) => {
                    const price = item.available ? priceOf(item) : data.labels.soldOut;
                    return (
                      <li key={item.id} className="mch-item">
                        <ItemTrigger item={item} className="mch-open">
                          {item.photo ? (
                            <span className="mch-shot">
                              <Photo src={position === 0 ? item.photo.large : item.photo.thumb} />
                            </span>
                          ) : (
                            <span className="mch-shot mch-tile">
                              <Produce kind={position + index} tone={position} />
                            </span>
                          )}
                          {price && <span className="mch-tag">{price}</span>}
                          <span className="mch-words">
                            <span className="mch-dish">{item.name}</span>
                            {item.description && <span className="mch-desc">{item.description}</span>}
                          </span>
                        </ItemTrigger>
                        <QuickAdd item={item} className="mch-add" />
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          );
        })}
      </main>

      <footer className="mch-foot">
        <div className="mch-in">
          <p className="mch-title mch-foot-name">{data.name}</p>
          <div className="mch-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="mch-contact" />
          <PoweredBy data={data} className="mch-by" />
        </div>
      </footer>
    </div>
  );
};
