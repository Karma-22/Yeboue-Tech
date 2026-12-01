import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, firstPhotos, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { MarbreMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** La pierre : un pochoir de veines, posé sur la couleur du texte. Chaque dalle en montre un autre morceau. */
function Stone({ piece }: { piece?: number }) {
  const style = piece === undefined ? undefined : { "--at": `${(piece * 37) % 100}% ${(piece * 61 + 20) % 100}%`, "--big": "46rem auto", "--deep": "0.3" };
  return <span className="mrb-stone" style={style as React.CSSProperties} aria-hidden="true" />;
}

/** Le nom, lettre par lettre. Les mots ne se coupent pas ; les lecteurs d'écran le lisent d'un trait. */
function Engraved({ name }: { name: string }) {
  let letters = 0;
  return (
    <h1 className="mrb-title mrb-name" style={fit(name)} aria-label={name}>
      <span aria-hidden="true">
        {Array.from(name).map((letter, index) => {
          if (letter === " ") return " ";
          letters += 1;
          return (
            <span key={index} className="mrb-letter" style={{ "--i": Math.min(letters, 24) } as React.CSSProperties}>
              {letter}
            </span>
          );
        })}
      </span>
    </h1>
  );
}

/** Le filet de laiton serti dans la pierre. */
function Inlay() {
  return (
    <svg className="mrb-inlay" aria-hidden="true">
      <rect width="100%" height="100%" pathLength={1} />
    </svg>
  );
}

/**
 * Marbre : la table de marbre. Le nom est gravé sur une plaque vissée devant la
 * photo ; chaque plat est une dalle, sertie d'un filet de laiton.
 */
export const Marbre: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="marbre" data-theme="light" className="mrb">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="cinzel-var.woff2" />
      <MarbreMotion />
      <div className="mrb-slab" aria-hidden="true">
        <Stone />
      </div>

      <header className="mrb-hero">
        {cover && (
          <div className="mrb-cover" aria-hidden="true">
            <Photo eager src={cover} />
          </div>
        )}
        <div className="mrb-in">
          <div className="mrb-top">
            {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="mrb-logo" />}
            <div className="mrb-right">
              {data.tableLabel && <p className="mrb-chip">{data.tableLabel}</p>}
              <LanguageLink data={data} className="mrb-chip" />
            </div>
          </div>
        </div>
        <div className="mrb-plaque">
          <Stone piece={2} />
          <Inlay />
          <Engraved name={data.name} />
          <p className="mrb-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
          {data.description && <p className="mrb-about">{data.description}</p>}
        </div>
      </header>

      <div className="mrb-bar">
        <CategoryNav categories={navOf(data)} offset={64} className="mrb-nav" linkClassName="mrb-nav-link" activeClassName="mrb-nav-on" idleClassName="mrb-nav-off" />
      </div>

      <main className="mrb-in">
        {data.categories.map((category) => {
          const { withPhoto, plain } = byPhoto(category);
          return (
            <section key={category.id} id={sectionId(category)} className="mrb-cat">
              <div className="mrb-cat-head">
                <h2 className="mrb-title mrb-cat-name">{category.name}</h2>
                <span className="mrb-rule" aria-hidden="true" />
              </div>
              <ul className="mrb-grid">
                {[...withPhoto, ...plain].map((item, index) => (
                  <li key={item.id} className="mrb-dish" data-stone={item.photo ? undefined : ""}>
                    {!item.photo && <Stone piece={index} />}
                    <ItemTrigger item={item} className="mrb-open">
                      {item.photo && (
                        <span className="mrb-shot">
                          <Photo src={item.photo.large} />
                        </span>
                      )}
                      <span className="mrb-words">
                        <span className="mrb-item">{item.name}</span>
                        {item.description && <span className="mrb-desc">{item.description}</span>}
                        <span className="mrb-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                      </span>
                    </ItemTrigger>
                    <Inlay />
                    <QuickAdd item={item} className="mrb-add" />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>

      <footer className="mrb-foot">
        <div className="mrb-in">
          <p className="mrb-title mrb-foot-name">{data.name}</p>
          <div className="mrb-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="mrb-contact" />
          <PoweredBy data={data} className="mrb-by" />
        </div>
      </footer>
    </div>
  );
};
