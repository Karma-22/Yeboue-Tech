import { ItemTrigger, QuickAdd } from "@/components/public/menu-shell";
import { Reel } from "@/components/public/reel";
import { TemplateStyle } from "../kit/style";
import { byPhoto, firstPhotos, fit } from "../kit/text";
import { ContactLinks, LanguageLink, Photo, placeOf, PoweredBy, priceOf, sectionId } from "../parts";
import type { Template, TemplateData, TemplateItem } from "../types";
import { VitrineMotion } from "./motion";
import { FONTS, STYLE } from "./style";

const REEL = { top: "vit-top", mark: "vit-mark", done: "vit-done", arrow: "vit-arrow", previous: "vit-previous", next: "vit-next" };

/** Un plat derrière la vitre : sa photo, ou une cloche de verre ; le store devant ; son chevalet. */
function Slide({ item, data }: { item: TemplateItem; data: TemplateData }) {
  return (
    <>
      <div className={item.available ? undefined : "vit-sold"}>
        {item.photo ? (
          <Photo src={item.photo.large} className="vit-photo" />
        ) : (
          <div className="vit-dome" aria-hidden="true">
            <svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid meet">
              <path d="M40 250V150a110 110 0 0 1 220 0v100" />
              <circle className="vit-base" cx="150" cy="24" r="13" />
              <path className="vit-base" d="M20 250H280l-14 24H34Z" />
              <text x="150" y="232">
                {item.name.charAt(0).toUpperCase()}
              </text>
            </svg>
          </div>
        )}
      </div>
      <div className="vit-blind" aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <span key={index} className="vit-slat" style={{ "--i": index } as React.CSSProperties} />
        ))}
      </div>
      <div className="vit-easel">
        <ItemTrigger item={item} className="vit-open">
          <span className="vit-item">{item.name}</span>
          {item.description && <span className="vit-desc">{item.description}</span>}
          <span className="vit-price">{item.available ? priceOf(item) : data.labels.soldOut}</span>
        </ItemTrigger>
        <QuickAdd item={item} className="vit-add" />
      </div>
    </>
  );
}

/** Le nom, peint lettre par lettre sur la vitre. Les mots ne se coupent pas ; les lecteurs d'écran le lisent d'un trait. */
function Painted({ name }: { name: string }) {
  let letters = 0;
  return (
    <h1 className="vit-title vit-name" style={fit(name)} aria-label={name}>
      <span aria-hidden="true">
        {name.split(/\s+/).map((word, index) => (
          <span key={index}>
            {index > 0 && " "}
            <span className="inline-block">
              {Array.from(word).map((letter, position) => {
                letters += 1;
                return (
                  <span key={position} className="vit-letter" style={{ "--i": Math.min(letters, 24) } as React.CSSProperties}>
                    {letter}
                  </span>
                );
              })}
            </span>
          </span>
        ))}
      </span>
    </h1>
  );
}

/**
 * Vitrine : la devanture. Le rideau de fer se lève, le nom se peint sur la
 * vitre, l'écriteau se retourne. On descend d'un rayon à l'autre, et dans
 * chaque rayon on feuillette les plats, derrière un store qui s'ouvre.
 */
export const Vitrine: Template = ({ data }) => {
  const cover = data.coverUrl ?? firstPhotos(data.categories, 1)[0]?.photo?.large ?? null;
  return (
    <div data-template="vitrine" data-theme="dark" className="vit">
      <TemplateStyle css={STYLE} fonts={FONTS} preload="playfair-display-var.woff2" />
      <VitrineMotion />
      <div className="vit-wall" aria-hidden="true" />

      <div className="vit-shop">
        <div className="vit-fascia">
          {data.logoUrl && <Photo src={data.logoUrl} alt="" className="vit-logo" />}
          <p className="vit-title vit-sign">{data.name}</p>
          {data.tableLabel && <p className="vit-table">{data.tableLabel}</p>}
          <LanguageLink data={data} className="vit-lang" />
        </div>

        <div className="vit-glass">
          <div className="vit-scroll snap-y">
            <section className="vit-pane">
              {cover && <Photo eager src={cover} className="vit-photo" />}
              {cover && <span className="vit-tint" aria-hidden="true" />}
              <div className="vit-front">
                <Painted name={data.name} />
                <svg className="vit-flourish" viewBox="0 0 280 24" aria-hidden="true">
                  <path pathLength={1} d="M4 12C40 12 60 2 92 12S128 26 140 12 168 2 188 12 240 12 276 12" />
                </svg>
                <p className="vit-kind">{[data.typeLabel, data.district].filter(Boolean).join(", ")}</p>
                {data.description && <p className="vit-about">{data.description}</p>}
              </div>
              <div className="vit-hang">
                <svg className="vit-cord" viewBox="0 0 112 48" aria-hidden="true">
                  <path d="M4 48 56 6 108 48" />
                  <circle cx="56" cy="5" r="5" />
                </svg>
                <p className="vit-board text-center">
                  <b>{data.labels.menu}</b>
                  {data.hours && <small>{data.hours}</small>}
                </p>
              </div>
            </section>

            {data.categories.map((category, index) => {
              const { withPhoto, plain } = byPhoto(category);
              return (
                <section key={category.id} id={sectionId(category)} className="vit-pane vit-cat">
                  <Reel
                    classNames={REEL}
                    label={
                      <h2 className="vit-title vit-cat-name">
                        {category.name}
                        <span className="vit-count" aria-hidden="true">
                          {index + 1} / {data.categories.length}
                        </span>
                      </h2>
                    }
                    slides={[...withPhoto, ...plain].map((item) => (
                      <Slide key={item.id} item={item} data={data} />
                    ))}
                  />
                </section>
              );
            })}

            <footer className="vit-pane vit-bye">
              <p className="vit-title vit-bye-title">{data.labels.thanks}</p>
              <div className="vit-facts">
                {(data.address || placeOf(data)) && <p>{data.address || placeOf(data)}</p>}
                {data.hours && <p>{data.hours}</p>}
              </div>
              <ContactLinks data={data} className="vit-contact" />
              <PoweredBy data={data} className="vit-by" />
            </footer>
          </div>
          <span className="vit-shutter" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};
