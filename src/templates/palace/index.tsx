import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { firstPhotos, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template } from "../types";
import { PalaceMotion } from "./motion";
import { FONTS, STYLE } from "./style";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Le cadran de l'ascenseur : un arc, un chiffre par étage, une aiguille que motion.tsx fait tourner. */
function Dial({ floors }: { floors: number }) {
  return (
    <div className="pal-dial" aria-hidden="true" data-floors={floors}>
      <svg viewBox="0 0 120 66">
        <path d="M14 60a46 46 0 0 1 92 0" />
        {Array.from({ length: Math.min(floors, 7) }, (_, index) => {
          const angle = ((floors > 1 ? -70 + (140 * index) / (Math.min(floors, 7) - 1) : 0) * Math.PI) / 180;
          return (
            <text key={index} x={(60 + Math.sin(angle) * 57).toFixed(1)} y={(60 - Math.cos(angle) * 57).toFixed(1)}>
              {ROMAN[index]}
            </text>
          );
        })}
        <line className="pal-needle" x1="60" y1="60" x2="60" y2="22" transform={`rotate(${floors > 1 ? -70 : 0} 60 60)`} />
        <circle className="pal-hub" cx="60" cy="60" r="5" />
      </svg>
    </div>
  );
}

/**
 * Palace : le hall de l'hôtel. Les portes s'ouvrent sur la photo ; l'aiguille
 * de l'ascenseur indique l'étage qu'on lit ; chaque service sans photo est une
 * plaque de porte.
 */
export const Palace: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="palace" data-theme="light" className="pal">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="bodoni-moda-500.woff2" />
      <PalaceMotion />
      <div className="pal-ground" aria-hidden="true" />

      <header className="pal-hero" data-cover={cover ? "" : undefined}>
        {cover && (
          <div className="pal-scene" aria-hidden="true">
            <Photo eager src={cover} />
            <span className="pal-veil" />
          </div>
        )}
        <div className="pal-in pal-over">
          <div className="pal-top">
            {data.logoUrl && <Photo src={data.logoUrl} alt={data.name} className="pal-logo" />}
            <div className="pal-right">
              {data.tableLabel && <p className="pal-chip">{data.tableLabel}</p>}
              <LanguageLink data={data} className="pal-chip" />
            </div>
          </div>
          <div>
            <h1 className="pal-title pal-name" style={fit(data.name)}>{data.name}</h1>
            <p className="pal-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
            {data.description && <p className="pal-about">{data.description}</p>}
          </div>
        </div>
        <div className="pal-doors" aria-hidden="true">
          <span className="pal-door pal-left">
            <span className="pal-knob" />
          </span>
          <span className="pal-door pal-right-door">
            <span className="pal-knob" />
          </span>
        </div>
      </header>

      <div className="pal-bar">
        <Dial floors={data.categories.length} />
        <CategoryNav categories={navOf(data)} offset={76} className="pal-nav" linkClassName="pal-nav-link" activeClassName="pal-nav-on" idleClassName="pal-nav-off" />
      </div>

      <main className="pal-in">
        {data.categories.map((category, index) => (
          <section key={category.id} id={sectionId(category)} className="pal-cat">
            <div className="pal-floor">
              <span className="pal-plate" aria-hidden="true">
                {ROMAN[index] ?? index + 1}
              </span>
              <h2 className="pal-title pal-cat-name">{category.name}</h2>
            </div>
            <ul className="pal-grid">
              {category.items.map((item) => (
                <li key={item.id} className="pal-item" data-plate={item.photo ? undefined : ""}>
                  <ItemTrigger item={item} className="pal-open">
                    {item.photo && (
                      <span className="pal-shot">
                        <Photo src={item.photo.large} />
                      </span>
                    )}
                    <span className="pal-words">
                      <span className="pal-line">
                        <span className="pal-dish">{item.name}</span>
                        <span className="pal-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>
                      </span>
                      {item.description && <span className="pal-desc">{item.description}</span>}
                    </span>
                  </ItemTrigger>
                  <QuickAdd item={item} className="pal-add" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <footer className="pal-foot">
        <div className="pal-in">
          <p className="pal-title pal-foot-name">{data.name}</p>
          <div className="pal-facts">
            {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
            {data.hours && <p>{data.hours}</p>}
          </div>
          <ContactLinks data={data} className="pal-contact" />
          <PoweredBy data={data} className="pal-by" />
        </div>
      </footer>
    </div>
  );
};
