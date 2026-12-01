import { CategoryNav } from "@/components/public/category-nav";
import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { TemplateStyle } from "../kit/style";
import { byPhoto, firstPhotos, fit } from "../kit/text";
import { ContactLinks, LanguageLink, navOf, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template, TemplateData, TemplateItem } from "../types";
import { MagazineMotion } from "./motion";
import { FONTS, STYLE } from "./style";

/** La couverture est la page 1 ; chaque rubrique tient sur une double page. */
const pageOf = (index: number) => 2 + index * 2;

/** La photo d'un article, ou sa première lettre, composée en très grand. */
function Shot({ item, large = false }: { item: TemplateItem; large?: boolean }) {
  if (item.photo) {
    return (
      <span className="mag-shot">
        <Photo src={large ? item.photo.large : item.photo.thumb} />
      </span>
    );
  }
  return (
    <span className="mag-shot mag-initial" aria-hidden="true">
      <span>{item.name.charAt(0).toUpperCase()}</span>
    </span>
  );
}

function Price({ item, data }: { item: TemplateItem; data: TemplateData }) {
  return <span className="mag-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>;
}

/**
 * Magazine : une revue. Les pages se feuillettent vite et s'arrêtent sur la
 * couverture ; ses titres mènent aux rubriques. Chaque rubrique a un sujet à la
 * une, une lettrine, et des photos qu'une page découvre en se tournant.
 */
export const Magazine: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="magazine" data-theme="light" className="mag">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="abril-fatface-400.woff2" />
      <MagazineMotion />
      <div className="mag-ground" aria-hidden="true" />

      <div className="mag-turning">
        <header className="mag-cover">
          {cover && (
            <>
              <div className="mag-photo" aria-hidden="true">
                <Photo eager src={cover} />
              </div>
              <span className="mag-veil" aria-hidden="true" />
            </>
          )}
          <div className="mag-mast">
            {data.logoUrl && <Photo src={data.logoUrl} alt="" className="mag-logo" />}
            <h1 className="mag-title mag-name" style={fit(data.name)}>{data.name}</h1>
            <div className="mag-issue">
              <p>{[data.typeLabel, data.district || data.city].filter(Boolean).join(", ")}</p>
              <LanguageLink data={data} className="mag-lang" />
              {data.hours && <p>{data.hours}</p>}
            </div>
          </div>
          <div className="mag-foot-cover">
            <div className="mag-lines">
              {data.description && <p className="mag-about">{data.description}</p>}
              {data.categories.slice(0, 4).map((category, index) => (
                <a key={category.id} href={`#${sectionId(category)}`} className="mag-line">
                  {category.name}
                  <span>p. {pageOf(index)}</span>
                </a>
              ))}
            </div>
            <div className="mag-code">
              <span className="mag-bars" aria-hidden="true" />
              {data.tableLabel || data.city || data.labels.menu}
            </div>
          </div>
          <div className="mag-pages" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <span key={index} className="mag-page" style={{ "--i": index } as React.CSSProperties} />
            ))}
          </div>
        </header>
      </div>

      <div className="mag-bar">
        <CategoryNav categories={navOf(data)} offset={64} className="mag-nav" linkClassName="mag-nav-link" activeClassName="mag-nav-on" idleClassName="mag-nav-off" />
      </div>

      <main>
        {data.categories.map((category, index) => {
          const { withPhoto, plain } = byPhoto(category);
          const lead = withPhoto.find((item) => item.available) ?? withPhoto[0];
          const others = [...withPhoto.filter((item) => item !== lead), ...plain];
          return (
            <section key={category.id} id={sectionId(category)} className="mag-cat">
              <div className="mag-in">
                <div className="mag-cat-head">
                  <h2 className="mag-title mag-cat-name" style={fit(category.name)}>{category.name}</h2>
                  <span className="mag-folio" aria-hidden="true">
                    p. {pageOf(index)}
                  </span>
                </div>

                {lead && (
                  <article className="mag-lead">
                    <ItemTrigger item={lead} className="mag-open">
                      <Shot item={lead} large />
                      <span className="mag-block">
                        <span className="mag-item">{lead.name}</span>
                        {lead.description && <span className="mag-desc">{lead.description}</span>}
                      </span>
                    </ItemTrigger>
                    <div className="mag-buy">
                      <Price item={lead} data={data} />
                      <QuickAdd item={lead} className="mag-add" />
                    </div>
                  </article>
                )}

                {others.length > 0 && (
                  <ul className="mag-grid" data-wide={others.length <= 2 ? "" : undefined} style={{ "--cols": others.length <= 4 ? others.length : others.length % 4 === 0 ? 4 : 3 } as React.CSSProperties}>
                    {others.map((item) => (
                      <li key={item.id} className="mag-other">
                        <ItemTrigger item={item} className="mag-open">
                          <Shot item={item} />
                          <span className="mag-item">{item.name}</span>
                          {item.description && <span className="mag-desc">{item.description}</span>}
                        </ItemTrigger>
                        <div className="mag-buy">
                          <Price item={item} data={data} />
                          <QuickAdd item={item} className="mag-add" />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </main>

      <footer className="mag-foot">
        <div className="mag-in">
          <p className="mag-title mag-foot-name">{data.name}</p>
          <dl className="mag-facts">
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
          <ContactLinks data={data} className="mag-contact" />
          <PoweredBy data={data} className="mag-by" />
        </div>
      </footer>
    </div>
  );
};
