// Three slightly different roughenings of the same lines. Cycling them a few times a second is the
// "line boil" of hand-drawn animation: the ink looks alive without the words ever moving.
// Rendered once for the page; any element opts in with the `hand-boil` class.
const BOIL_SEEDS = [3, 11, 23];

export default function HandBoil() {
  return (
    <svg className="hand-boil-defs" aria-hidden="true" focusable="false">
      {BOIL_SEEDS.map((seed, index) => (
        <filter key={seed} id={`hand-boil-${index + 1}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} />
          <feDisplacementMap in="SourceGraphic" scale="4" />
        </filter>
      ))}
    </svg>
  );
}
