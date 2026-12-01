/*
 * Le dessin du haut de Crépuscule : le soir sur la lagune, vu de la terrasse.
 * Tout est en aplats, dans les couleurs du gérant. Le cadre est large (1400) et
 * centré : un téléphone en voit le milieu, un ordinateur tout le panorama.
 */

const HORIZON = 262;
const round = (value: number) => Math.round(value * 10) / 10;

/** Une palme : sa nervure, et ses folioles de chaque côté, de plus en plus courtes. */
const FROND = (() => {
  const [tip, bend] = [{ x: 92, y: 30 }, { x: 46, y: -26 }];
  let path = `M0 0Q${bend.x} ${bend.y} ${tip.x} ${tip.y}`;
  for (let t = 0.14; t < 0.98; t += 0.075) {
    const x = 2 * t * (1 - t) * bend.x + t * t * tip.x;
    const y = 2 * t * (1 - t) * bend.y + t * t * tip.y;
    const slope = Math.atan2(2 * (1 - t) * bend.y + 2 * t * (tip.y - bend.y), 2 * (1 - t) * bend.x + 2 * t * (tip.x - bend.x));
    const length = 27 * Math.sin(Math.PI * (0.18 + t * 0.74));
    for (const side of [0.95, -0.8]) path += `M${round(x)} ${round(y)}l${round(Math.cos(slope + side) * length)} ${round(Math.sin(slope + side) * length)}`;
  }
  return path;
})();
/** Les palmes d'un cocotier : [angle, taille, côté]. */
const CROWN = [[-62, 0.86, 1], [-24, 1.02, 1], [10, 1, 1], [42, 0.82, 1], [-66, 0.8, -1], [-28, 1, -1], [8, 0.96, -1], [40, 0.78, -1]] as const;

function Palm({ x, y, height, lean }: { x: number; y: number; height: number; lean: number }) {
  const [tx, ty] = [x + lean, y - height];
  return (
    <g>
      <path d={`M${x - 7} ${y}C${x - 2} ${y - height * 0.45} ${tx - 6} ${ty + height * 0.3} ${tx - 3} ${ty}h6C${tx + 4} ${ty + height * 0.32} ${x + 9} ${y - height * 0.42} ${x + 7} ${y}Z`} />
      <g transform={`translate(${tx} ${ty})`}>
        <g data-palm="">
          {CROWN.map(([angle, size, side], index) => (
            <use key={index} href="#crp-frond" transform={`scale(${side * size} ${size}) rotate(${angle})`} />
          ))}
        </g>
      </g>
    </g>
  );
}

/** Les immeubles de l'autre rive : [gauche, largeur, hauteur]. */
const TOWERS = [
  [20, 44, 62], [72, 30, 96], [108, 52, 48], [168, 34, 120], [210, 46, 74], [264, 28, 104], [300, 50, 56], [362, 36, 132], [404, 30, 88], [442, 46, 60],
  [498, 34, 108], [538, 40, 150], [584, 30, 92], [620, 46, 58], [672, 60, 36], [738, 44, 44], [880, 34, 52], [922, 46, 78], [976, 30, 44], [1012, 40, 98], [1060, 32, 60], [1100, 50, 40], [1160, 34, 86], [1202, 44, 54], [1256, 30, 112], [1294, 52, 46], [1354, 36, 74],
] as const;

/** Les fenêtres de l'autre rive, réparties en groupes mêlés qui s'allument l'un après l'autre. */
const GROUPS = 16;
const LIGHTS = (() => {
  const groups = Array.from({ length: GROUPS }, () => "");
  let count = 0;
  for (const [x, width, height] of TOWERS) {
    for (let row = 0; row < Math.floor((height - 26) / 17); row += 1) {
      for (let column = 0; column < Math.floor((width - 10) / 9); column += 1) {
        groups[(count * 7 + row * 3) % GROUPS] += `M${x + 7 + column * 9} ${HORIZON - height + 20 + row * 17}h4v7h-4z`;
        count += 1;
      }
    }
  }
  return groups;
})();

const PYLON = 806;
const CABLES = Array.from({ length: 8 }, (_, index) => ({ from: HORIZON - 160 + index * 10, reach: 178 - index * 21 }));
/** Le reflet du soleil : [décalage, largeur] de chaque barre, en descendant. */
const GLINTS = [[4, 176], [-7, 156], [6, 130], [-4, 104], [8, 76], [-3, 46]] as const;

export function Scene() {
  return (
    <svg className="crp-scene" viewBox="0 0 1400 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <path id="crp-frond" className="crp-frond" d={FROND} />
      </defs>
      <g data-sun="">
        <circle className="crp-sun" cx="700" cy="192" r="100" />
      </g>

      {/* L'autre rive, ses fenêtres, et le pont à haubans. */}
      <g className="crp-far">
        {TOWERS.map(([x, width, height]) => (
          <path key={x} d={height > 90 ? `M${x} ${HORIZON}v${-height + 12}h${width * 0.3}v-12h${width * 0.4}v12h${width * 0.3}v${height - 12}z` : `M${x} ${HORIZON}v${-height}h${width}v${height}z`} />
        ))}
        <path d={`M${PYLON - 13} ${HORIZON}L${PYLON - 2} ${HORIZON - 172}h4L${PYLON + 13} ${HORIZON}h-6L${PYLON} ${HORIZON - 120}L${PYLON - 7} ${HORIZON}Z`} />
        <path d={`M610 ${HORIZON - 22}H1400v6H610Z`} />
        {[640, 890, 1010, 1130, 1250, 1370].map((x) => (
          <path key={x} d={`M${x} ${HORIZON - 18}h8v18h-8z`} />
        ))}
        <path className="crp-cable" d={CABLES.map(({ from, reach }) => `M${PYLON} ${from}L${PYLON - reach} ${HORIZON - 20}M${PYLON} ${from}L${PYLON + reach} ${HORIZON - 20}`).join("")} />
      </g>
      <g>
        {LIGHTS.map((path, index) => (
          <path key={index} className="crp-light" d={path} />
        ))}
      </g>

      {/* La lagune, le reflet, la pirogue. */}
      <rect className="crp-water" x="0" y={HORIZON} width="1400" height={420 - HORIZON} />
      <g className="crp-glints">
        {GLINTS.map(([shift, width], index) => (
          <rect key={index} data-glint="" x={700 + shift - width / 2} y={HORIZON + 9 + index * (12 + index)} width={width} height={4 + index * 0.7} />
        ))}
      </g>
      <g className="crp-near">
        <g data-boat="">
          <path d="M828 318c-26 12-106 13-140-4 6 10 12 16 22 19 30 7 70 7 94 1 10-3 18-9 24-16Z" />
          <circle cx="762" cy="270" r="5.4" />
          <path d="M756 278q6-4 12 0l5 22h-5l1 20h-5l-2-18-2 18h-5l1-20h-4Z" />
          <path className="crp-pole" d="M786 262 744 342M767 284l10-3" />
        </g>
        <Palm x={546} y={420} height={196} lean={22} />
        <Palm x={250} y={420} height={232} lean={-34} />
        <Palm x={1168} y={420} height={214} lean={30} />
      </g>

      {/* Le bord de la terrasse, et deux verres posés dessus. */}
      <path className="crp-near" d="M0 384H1400V420H0Z" />
      <g className="crp-glass" data-glass="">
        <path className="crp-drink-in" d="M604 320h60c-2 24-13 35-30 35s-28-11-30-35Z" />
        <path d="M600 300c0 40 13 58 34 58s34-18 34-58Z" />
        <path d="M634 358v22M614 384q20-9 40 0Z" />
        <circle className="crp-slice" cx="668" cy="301" r="14" />
        <path className="crp-thin" d="M668 301V288M668 301l11-7M668 301l11 7M668 301v13M668 301l-11 7M668 301l-11-7" />
        <path d="M640 350 618 280" />
      </g>
      <g className="crp-glass" data-glass="">
        <path className="crp-drink-in" d="M713 316h44l-4 64h-36Z" />
        <path d="M710 294h50l-6 90h-38Z" />
        <path className="crp-thin" d="M721 326l14-4 4 14-14 4ZM736 342l14 3-3 14-14-3Z" />
        <path d="M740 372 758 270l14-6" />
      </g>
    </svg>
  );
}
