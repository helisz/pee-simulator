interface PaperPinsProps {
  size?: 'sm' | 'md';
  color?: string;
}

/** Four crisp flat corner pushpins/brads for paper-style cards */
export function PaperPins({ size = 'md', color = '#94a3b8' }: PaperPinsProps) {
  const dim = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2';
  const offset = size === 'sm' ? '1.5px' : '5px';

  return (
    <>
      <span
        aria-hidden
        className={`pointer-events-none absolute ${dim} rounded-full border border-[#2B3A42]`}
        style={{ top: offset, left: offset, backgroundColor: color }}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute ${dim} rounded-full border border-[#2B3A42]`}
        style={{ top: offset, right: offset, backgroundColor: color }}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute ${dim} rounded-full border border-[#2B3A42]`}
        style={{ bottom: offset, left: offset, backgroundColor: color }}
      />
      <span
        aria-hidden
        className={`pointer-events-none absolute ${dim} rounded-full border border-[#2B3A42]`}
        style={{ bottom: offset, right: offset, backgroundColor: color }}
      />
    </>
  );
}
