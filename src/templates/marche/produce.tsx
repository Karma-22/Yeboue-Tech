/*
 * Les produits du marché, en aplats de trois tons. Les tons viennent du fond
 * sur lequel ils sont posés (style.ts) : ils suivent donc toutes les couleurs.
 */

interface Drawing {
  /** Le fruit. */
  a: string;
  /** Sa queue ou ses feuilles. */
  b?: string;
  /** Ses traits. */
  c?: string;
}

const PRODUCE: Drawing[] = [
  // La tomate.
  { a: "M60 30C92 20 114 44 111 74 108 101 86 113 60 113S12 101 9 74C6 44 28 20 60 30Z", b: "M60 38 42 26 54 25 57 9 66 24 82 17 72 32 88 41 66 39 57 54 52 40 34 44Z" },
  // La banane plantain.
  { a: "M17 28C20 72 50 100 100 98 109 97 113 89 106 85 72 80 46 58 38 24 35 15 16 18 17 28Z", b: "M17 28C16 18 35 15 38 24L36 11 23 10Z", c: "M27 34C36 66 62 87 99 92" },
  // L'aubergine.
  { a: "M66 36C98 48 110 84 89 105 66 126 28 113 21 86 16 62 40 58 52 46Z", b: "M80 42 60 54 53 42 42 37 58 25 72 18 87 6 94 13 82 27Z", c: "M38 76C34 88 42 98 54 101" },
  // Le piment.
  { a: "M85 32C97 58 84 94 40 110 27 114 14 110 13 105 44 97 58 74 60 38Z", b: "M57 40C60 26 83 22 88 33L81 37 77 16 86 8 72 3 68 22Z", c: "M76 44C78 64 68 82 48 95" },
  // L'oignon.
  { a: "M60 24C64 38 106 46 106 78 106 100 85 112 60 112S14 100 14 78C14 46 56 38 60 24Z", b: "M53 30 48 8 60 18 71 5 67 30Z", c: "M58 34C40 56 38 92 53 110M62 34C80 56 82 92 67 110M60 34V110" },
  // Le gombo.
  { a: "M28 24 46 16C92 46 107 90 103 108 84 106 38 86 24 38Z", b: "M28 24 46 16 43 4 30 6 19 21 24 38Z", c: "M36 34C50 66 74 90 98 103M44 28C62 56 84 84 100 98" },
  // La carpe.
  { a: "M8 62C30 26 78 26 95 55L114 37V88L95 70C78 98 30 98 8 62Z", c: "M30 54h.1M46 42C56 55 56 70 46 83M66 48C72 56 72 68 66 77" },
];

/** Un produit. `kind` en choisit un, `tone` sa couleur. */
export function Produce({ kind, tone = kind, className = "", style }: { kind: number; tone?: number; className?: string; style?: React.CSSProperties }) {
  const { a, b, c } = PRODUCE[kind % PRODUCE.length];
  return (
    <svg className={`mch-produce ${className}`} data-tone={tone % 3} viewBox="0 0 120 120" style={style} aria-hidden="true">
      <path className="mch-a" d={a} />
      {b && <path className="mch-b" d={b} />}
      {c && <path className="mch-c" d={c} />}
    </svg>
  );
}
