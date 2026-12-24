const TICK = 'M28 42L42 57L80 12';

export default function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <mask id="gap"><rect width="100" height="100" fill="#fff" /><path d={TICK} fill="none" stroke="#000" strokeWidth="24" strokeLinejoin="round" /></mask>
        <g mask="url(#gap)" fill="none" stroke="#0f2747">
          <circle cx="44" cy="46" r="33" strokeWidth="10" />
          <path d="M69 71L89 91" strokeWidth="13" strokeLinecap="round" />
        </g>
        <path d={TICK} fill="none" stroke="#0b8f5a" strokeWidth="12" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <strong>Check<b>ET</b></strong>
    </span>
  );
}
