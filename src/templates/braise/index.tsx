import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, firstPhotos, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template, TemplateCategory, TemplateData, TemplateItem } from "../types";
import { BraiseMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** Le nom, découpé en mots marqués l'un après l'autre. Les lecteurs d'écran le lisent d'un trait. */
function Name({ name }: { name: string }) {
  return (
    <h1 className="brs-slab brs-name" style={fit(name)} aria-label={name}>
      <span aria-hidden="true">
        {name.split(/\s+/).map((word, index) => (
          <span key={index}>
            {index > 0 && " "}
            <span className="brs-word" style={{ "--i": index } as React.CSSProperties}>
              {word}
            </span>
          </span>
        ))}
      </span>
    </h1>
  );
}

/** Un plat : sa photo, ou une tuile de couleur où son nom est écrit en grand. Le prix y est planté. */
function Dish({ item, data, first = false }: { item: TemplateItem; data: TemplateData; first?: boolean }) {
  const Tag = first ? "article" : "li";
  const price = priceOf(item);
  return (
    <Tag className={first ? "brs-dish brs-first" : "brs-dish"}>
      <ItemTrigger item={item} className="brs-open">
        <span className="brs-shot" data-tile={item.photo ? undefined : ""}>
          {item.photo ? <Photo src={first ? item.photo.large : item.photo.thumb} /> : <span className="brs-tile" style={fit(item.name)}>{item.name}</span>}
          {!item.available && <span className="brs-off">{data.labels.soldOut}</span>}
          {price && (
            <span className="brs-flag">
              <span className="brs-cloth">{price}</span>
            </span>
          )}
        </span>
        <span className="brs-text">
          {item.photo && <span className="brs-item">{item.name}</span>}
          {item.description && <span className="brs-desc">{item.description}</span>}
        </span>
      </ItemTrigger>
      <QuickAdd item={item} className="brs-add" />
    </Tag>
  );
}

function Category({ category, data }: { category: TemplateCategory; data: TemplateData }) {
  const { withPhoto, plain } = byPhoto(category);
  // À la une : le premier plat photographié qui n'est pas en rupture.
  const star = withPhoto.find((item) => item.available) ?? withPhoto[0];
  // Les plats sans photo suivent, à la même place que les autres.
  const rest = [...withPhoto.filter((item) => item !== star), ...plain];
  return (
    <section id={sectionId(category)} className="brs-cat">
      <div className="brs-skewer">
        <span className="brs-pick" aria-hidden="true" />
        <h2 className="brs-slab brs-piece brs-cat-name">{category.name}</h2>
        <span className="brs-piece brs-onion" aria-hidden="true" />
        <span className="brs-piece brs-pepper" aria-hidden="true" />
      </div>

      {star && <Dish item={star} data={data} first />}

      {rest.length > 0 && (
        // Grand écran : une ou deux photos s'étirent en largeur, pour ne laisser aucun vide.
        <ul
          className="brs-grid"
          data-wide={rest.length <= 2 ? "" : undefined}
          style={{ "--cols": rest.length <= 5 ? rest.length : 4 } as React.CSSProperties}
        >
          {rest.map((item) => (
            <Dish key={item.id} item={item} data={data} />
          ))}
        </ul>
      )}

    </section>
  );
}

/**
 * Braise : le gril. Une grille posée sur la photo se lève à l'arrivée ; chaque
 * catégorie est une brochette ; les plats sont de grandes photos, le prix planté
 * dedans sur un petit drapeau. Un plat sans photo a sa tuile, écrite en grand.
 */
export const Braise: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="braise" data-theme="light" className="brs">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="alfa-slab-one-400.woff2" />
      <BraiseMotion />
      <div className="brs-ground" aria-hidden="true" />

      <header className="brs-hero" data-cover={cover ? "" : undefined}>
        {cover && (
          <div className="brs-scene" aria-hidden="true">
            <span className="brs-cover">
              <Photo eager src={cover} />
            </span>
            <span className="brs-veil" />
            <span className="brs-grate" />
          </div>
        )}
        <div className="brs-in brs-over">
          {(data.logoUrl || data.tableLabel || data.languageSwitch) && (
            <div className="brs-top">
              {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="brs-logo" />}
              <div className="brs-top-right">
                {data.tableLabel && <p className="brs-table">{data.tableLabel}</p>}
                <LanguageLink data={data} className="brs-lang" />
              </div>
            </div>
          )}
          <div className="brs-head">
            <Name name={data.name} />
            <p className="brs-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
            {data.description && <p className="brs-about">{data.description}</p>}
          </div>
        </div>
      </header>

      <div className="brs-bar">
        <CategoryNav
          categories={navOf(data)}
          className="brs-nav"
          linkClassName="brs-nav-link"
          activeClassName="brs-nav-on"
          idleClassName="brs-nav-off"
        />
      </div>

      <main className="brs-main">
        {data.categories.map((category) => (
          <Category key={category.id} category={category} data={data} />
        ))}
      </main>

      <footer className="brs-foot">
        <div className="brs-in">
          <p className="brs-slab brs-foot-name">{data.name}</p>
          <dl className="brs-facts">
            {(data.address || placeOf(data)) && (
              <div>
                <dt>{data.labels.address}</dt>
                <dd>{data.address || placeOf(data)}</dd>
              </div>
            )}
            {data.hours && (
              <div>
                <dt>{data.labels.hours}</dt>
                <dd>{data.hours}</dd>
              </div>
            )}
          </dl>
          <ContactLinks data={data} className="brs-contact" />
          <PoweredBy data={data} className="brs-by" />
        </div>
      </footer>
    </div>
  );
};
