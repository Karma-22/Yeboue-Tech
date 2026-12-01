import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { firstPhotos, fit, two } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { ClefMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** Le contour du trou de serrure, percé dans la porte et dans sa plaque de laiton. */
const KEYHOLE = "M500 395a70 70 0 0 1 38 129l26 140H436l26-140a70 70 0 0 1 38-129Z";

/** La porte, vue de près : on regarde par le trou de la serrure, puis on entre. */
function Door() {
  return (
    <svg className="clf-door" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
      <g className="clf-zoom">
        <path className="clf-wood" fillRule="evenodd" d={`M-20-20H1020V1020H-20Z${KEYHOLE}`} />
        <path className="clf-groove" d="M40-20V1020M200-20V1020M800-20V1020M960-20V1020M330-20H670V250H330ZM330 800H670V1020H330Z" />
        <path className="clf-plate" fillRule="evenodd" d={`M410 325h180a40 40 0 0 1 40 40v335a40 40 0 0 1-40 40H410a40 40 0 0 1-40-40V365a40 40 0 0 1 40-40Z${KEYHOLE}`} />
        <path className="clf-screw" d="M500 348a12 12 0 1 0 .1 0ZM500 692a12 12 0 1 0 .1 0Z" />
      </g>
    </svg>
  );
}

/**
 * Clef : la réception. On entre par le trou de la serrure ; le nom est sur le
 * comptoir de bois, avec sa sonnette. Chaque catégorie est un râtelier, et
 * chaque service un porte-clefs numéroté à son crochet.
 */
export const Clef: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="clef" data-theme="light" className="clf">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="marcellus-400.woff2" />
      <ClefMotion />
      <div className="clf-felt" aria-hidden="true" />

      <header className="clf-hero" data-cover={cover ? "" : undefined}>
        {cover && (
          <div className="clf-scene" aria-hidden="true">
            <Photo eager src={cover} />
            <Door />
          </div>
        )}
        {(data.logoUrl || data.languageSwitch) && (
          <div className="clf-top">
            {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="clf-logo" />}
            <LanguageLink data={data} className="clf-lang" />
          </div>
        )}
        <div className="clf-desk">
          <svg className="clf-bell" viewBox="0 0 92 52" aria-hidden="true">
            <rect x="0" y="44" width="92" height="8" />
            <path data-dome="" d="M8 42a38 32 0 0 1 76 0Z" />
            <rect x="42" y="2" width="8" height="9" rx="3" />
          </svg>
          <div className="clf-in clf-front">
            <div>
              <h1 className="clf-title clf-name" style={fit(data.name)}>{data.name}</h1>
              <p className="clf-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
              {data.description && <p className="clf-about">{data.description}</p>}
            </div>
            {data.tableLabel && (
              <div className="clf-room">
                <p className="clf-tag">
                  {data.labels.welcome}
                  <strong>{data.tableLabel}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="clf-bar">
        <CategoryNav categories={navOf(data)} offset={64} className="clf-nav" linkClassName="clf-nav-link" activeClassName="clf-nav-on" idleClassName="clf-nav-off" />
      </div>

      <main className="clf-in">
        {data.categories.map((category, floor) => (
          <section key={category.id} id={sectionId(category)} className="clf-rack">
            <h2 className="clf-title clf-cat-name">{category.name}</h2>
            <div className="clf-rail" aria-hidden="true" />
            <ul className="clf-hooks">
              {category.items.map((item, index) => (
                <li key={item.id} className="clf-key">
                  <ItemTrigger item={item} className="clf-open">
                    <span className="clf-tag">
                      <span className="clf-no" aria-hidden="true">
                        {floor + 1}
                        {two(index + 1)}
                      </span>
                      {item.photo && (
                        <span className="clf-shot">
                          <Photo src={item.photo.thumb} />
                        </span>
                      )}
                      <span className="clf-item">{item.name}</span>
                      {item.description && <span className="clf-desc">{item.description}</span>}
                      <span className="clf-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                    </span>
                  </ItemTrigger>
                  <QuickAdd item={item} className="clf-add" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <footer className="clf-foot">
        <div className="clf-in">
          <p className="clf-title clf-foot-name">{data.name}</p>
          <div className="clf-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="clf-contact" />
          <PoweredBy data={data} className="clf-by" />
        </div>
      </footer>
    </div>
  );
};
