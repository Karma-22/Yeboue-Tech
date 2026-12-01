/*
 * La verrerie de Comptoir, dessinée au trait : les verres pendus au-dessus du
 * bar, et ceux qu'on sert. La boisson est un aplat qui se remplit (motion.tsx).
 */

const HANGING = [
  "M30 42C53 46 57 76 51 104H9C3 76 7 46 30 42Z",
  "M30 38C42 42 45 80 42 106H18C15 80 18 42 30 38Z",
  "M30 56C57 58 60 80 56 94H4C0 80 3 58 30 56Z",
];

/** Un verre pendu par le pied. */
export function Hanging({ kind }: { kind: number }) {
  const bowl = HANGING[kind % HANGING.length];
  return (
    <svg className="cmp-hang" viewBox="0 0 60 110">
      <path className="cmp-clear" d={bowl} />
      <path d={`M12 3H48M30 3V${[42, 38, 56][kind % 3]}${bowl}`} />
    </svg>
  );
}

interface Drawing {
  outline: string;
  liquid: string;
  extra?: string;
  solid?: string;
}

const GLASSES: Drawing[] = [
  { outline: "M20 34H100L93 142H27Z", liquid: "M24 66H96L90.5 138H29.5Z", extra: "M40 78l20-6 6 20-20 6ZM64 98l18 4-4 18-18-4Z" },
  { outline: "M12 32H108C106 72 86 88 60 88S14 72 12 32ZM60 88V134M34 142Q60 128 86 142", liquid: "M17 50H103C98 74 81 84 60 84S22 74 17 50Z", solid: "M92 18a10 10 0 1 0 .1 0Z", extra: "M92 28 62 72" },
  { outline: "M48 8H72V44C72 58 90 62 90 82V142H30V82C30 62 48 58 48 44Z", liquid: "M34 74H86V138H34Z", solid: "M34 92H86V122H34Z", extra: "M44 14H76" },
  { outline: "M34 24H86L81 142H39Z", liquid: "M36.5 48H83.5L79.6 138H40.4Z", extra: "M64 132 80 6l16-5M48 62l14 4-4 14-14-4Z" },
  { outline: "M22 40H84V142H22ZM84 58H98C108 58 108 114 98 114H84", liquid: "M26 60H80V138H26Z", solid: "M17 48C13 32 31 26 38 36 42 24 62 24 66 36 76 28 91 36 88 48Z" },
];

/** Un verre servi. `kind` en choisit un parmi cinq. */
export function Glass({ kind }: { kind: number }) {
  const { outline, liquid, extra, solid } = GLASSES[kind % GLASSES.length];
  return (
    <svg className="cmp-glass" viewBox="0 0 120 150" aria-hidden="true">
      <path className="cmp-liquid" d={liquid} />
      {solid && <path className="cmp-solid" d={solid} />}
      <path d={outline + (extra ?? "")} />
    </svg>
  );
}
