/**
 * Pure inline SVG schematics according to ČSN EN 60617:
 *  - Switches: č. 1, č. 2, č. 3, č. 5, č. 6, č. 6+6, č. 7
 *  - Distribution systems: TN-C, TN-S, TN-C-S
 */

export const SWITCH_ITEMS = [
  {
    id: 'switch-1',
    code: 'č. 1',
    name: 'Jednopólový spínač',
    usage: 'Ovládání jednoho světelného okruhu z jednoho místa (vypíná fázový vodič L).',
    mnemonic: '1 páčka, 1 háček.',
  },
  {
    id: 'switch-2',
    code: 'č. 2',
    name: 'Dvoupólový vypínač',
    usage: 'Současné odpojení dvou vodičů (např. L + N nebo dvou fází) z jednoho místa.',
    mnemonic: '1 páčka, 2 rovnoběžné háčky.',
  },
  {
    id: 'switch-3',
    code: 'č. 3',
    name: 'Trojpólový vypínač',
    usage: 'Současné vypnutí tří fází (L1, L2, L3) – např. pro 3f motor nebo sporák. (Značka z otázky #150!)',
    mnemonic: '1 páčka, 3 rovnoběžné háčky.',
  },
  {
    id: 'switch-5',
    code: 'č. 5',
    name: 'Sériový (lustrový) přepínač',
    usage: 'Ovládání dvou samostatných světelných okruhů z jednoho místa (dvě klapky).',
    mnemonic: '2 páčky do „V“ (každá s 1 háčkem).',
  },
  {
    id: 'switch-6',
    code: 'č. 6',
    name: 'Střídavý (schodišťový) přepínač',
    usage: 'Ovládání jednoho světelného okruhu ze dvou míst (vždy v páru č. 6 + č. 6).',
    mnemonic: '2 protilehlé páčky (každá s 1 háčkem).',
  },
  {
    id: 'switch-66',
    code: 'č. 6+6',
    name: 'Dvojitý střídavý přepínač',
    usage: 'Dva nezávislé schodišťové přepínače č. 6 v jednom těle (ovládání 2 okruhů z více míst).',
    mnemonic: 'Dva přepínače č. 6 zkřížené (4 páčky po obvodu, každá 1 háček).',
  },
  {
    id: 'switch-7',
    code: 'č. 7',
    name: 'Křížový přepínač',
    usage: 'Ovládání jednoho okruhu ze 3 a více míst – zapojuje se vždy MEZI dva přepínače č. 6 (č. 6 – č. 7 – č. 6).',
    mnemonic: '2 protilehlé páčky, každá zakončená háčky na OBĚ strany.',
  },
];

export const NETWORK_ITEMS = [
  {
    id: 'tn-c',
    code: 'TN-C',
    name: 'Síť TN-C (společný vodič PEN)',
    usage: 'V celé síti plní jediný vodič PEN (zeleno-žlutý s modrým označením konců) současně funkci ochranného (PE) i středního pracovního (N) vodiče.',
    warning: 'V síti TN-C NESMÍ být použit proudový chránič (RCD)! Vodič PEN se nesmí jistit ani spínat.',
  },
  {
    id: 'tn-s',
    code: 'TN-S',
    name: 'Síť TN-S (oddělené PE a N)',
    usage: 'Ochranný vodič PE (zeleno-žlutý) a střední pracovní vodič N (světle modrý) jsou vedeny samostatně v celé síti až od zdroje.',
    warning: 'Standard pro moderní instalace – umožňuje plné použití proudových chráničů (RCD).',
  },
  {
    id: 'tn-c-s',
    code: 'TN-C-S',
    name: 'Síť TN-C-S (kombinovaná s bodem rozdělení)',
    usage: 'První část od zdroje je provedena jako TN-C (4 vodiče: L1, L2, L3, PEN). V bodě rozdělení (zpravidla přizemněném) se PEN rozdělí na samostatné PE a N (5 vodičů → TN-S).',
    warning: 'Za bodem rozdělení se PE a N už nikdy nesmí znovu spojit! Proudový chránič lze zapojit až za bodem rozdělení (v části TN-S).',
  },
];

/**
 * Render a crisp ČSN switch symbol SVG.
 */
export function renderSwitchSvg(id, { ariaLabel = '' } = {}) {
  const stroke = 'var(--svg-stroke)';
  const accent = 'var(--accent)';
  const labelAttr = ariaLabel ? `aria-label="${ariaLabel}"` : 'aria-hidden="true"';

  let arms = '';
  switch (id) {
    case 'switch-1':
      arms = `
        <line x1="88.5" y1="61.5" x2="119" y2="31" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="119" y1="31" x2="128" y2="40" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    case 'switch-2':
      arms = `
        <line x1="88.5" y1="61.5" x2="123" y2="27" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="123" y1="27" x2="132" y2="36" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="113" y1="37" x2="122" y2="46" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    case 'switch-3':
      arms = `
        <line x1="88.5" y1="61.5" x2="127" y2="23" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="127" y1="23" x2="136" y2="32" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="118" y1="32" x2="127" y2="41" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="109" y1="41" x2="118" y2="50" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    case 'switch-5':
      arms = `
        <line x1="88.5" y1="61.5" x2="119" y2="31" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="119" y1="31" x2="128" y2="40" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="71.5" y1="61.5" x2="41" y2="31" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="41" y1="31" x2="32" y2="40" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    case 'switch-6':
      arms = `
        <line x1="88.5" y1="61.5" x2="119" y2="31" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="119" y1="31" x2="128" y2="40" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="71.5" y1="78.5" x2="41" y2="109" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="41" y1="109" x2="32" y2="100" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    case 'switch-66':
      arms = `
        <!-- Pair 1 (NE + SW) -->
        <line x1="88.5" y1="61.5" x2="119" y2="31" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="119" y1="31" x2="128" y2="40" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="71.5" y1="78.5" x2="41" y2="109" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="41" y1="109" x2="32" y2="100" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <!-- Pair 2 (NW + SE) -->
        <line x1="71.5" y1="61.5" x2="41" y2="31" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="41" y1="31" x2="32" y2="40" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="88.5" y1="78.5" x2="119" y2="109" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="119" y1="109" x2="128" y2="100" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    case 'switch-7':
      arms = `
        <!-- NE stem with symmetric double hooks -->
        <line x1="88.5" y1="61.5" x2="120" y2="30" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="111" y1="21" x2="129" y2="39" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <!-- SW stem with symmetric double hooks -->
        <line x1="71.5" y1="78.5" x2="40" y2="110" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
        <line x1="31" y1="101" x2="49" y2="119" stroke="${stroke}" stroke-width="4" stroke-linecap="round"/>
      `;
      break;

    default:
      arms = '';
  }

  return `
    <svg viewBox="0 0 160 140" role="img" ${labelAttr} xmlns="http://www.w3.org/2000/svg">
      ${arms}
      <circle cx="80" cy="70" r="12" fill="var(--svg-surface)" stroke="${accent}" stroke-width="4"/>
    </svg>
  `;
}

/**
 * Render a crisp TN distribution network schematic (TN-C, TN-S, TN-C-S).
 * When `blind: true` (used in "Poznej značku" quiz), hides the network name title in the SVG.
 */
export function renderTnSvg(id, { blind = false } = {}) {
  const uid = `${id}-${Math.random().toString(36).slice(2, 7)}`;
  const pePat = `pe-${uid}`;
  const penPat = `pen-${uid}`;

  // Reusable ground symbol helper at (x, y)
  const ground = (x, y) => `
    <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 18}" stroke="var(--svg-stroke)" stroke-width="2.2"/>
    <line x1="${x - 13}" y1="${y + 18}" x2="${x + 13}" y2="${y + 18}" stroke="var(--svg-stroke)" stroke-width="2.4"/>
    <line x1="${x - 8}" y1="${y + 23}" x2="${x + 8}" y2="${y + 23}" stroke="var(--svg-stroke)" stroke-width="2.2"/>
    <line x1="${x - 3.5}" y1="${y + 28}" x2="${x + 3.5}" y2="${y + 28}" stroke="var(--svg-stroke)" stroke-width="2"/>
  `;

  // Transformer secondary star windings on left
  const sourceBlock = `
    <rect x="18" y="34" width="74" height="114" rx="8" fill="none" stroke="var(--svg-muted)" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="55" y="25" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--svg-muted)">ZDROJ</text>
    <!-- 3 windings joined at star node (55, 118) -->
    <line x1="55" y1="118" x2="55" y2="52" stroke="var(--svg-phase-l1)" stroke-width="2.4"/>
    <line x1="55" y1="118" x2="36" y2="78" stroke="var(--svg-phase-l2)" stroke-width="2.4"/>
    <line x1="55" y1="118" x2="74" y2="78" stroke="var(--svg-phase-l3)" stroke-width="2.4"/>
    <circle cx="55" cy="118" r="3.5" fill="var(--svg-stroke)"/>
    ${ground(55, 118)}
  `;

  // Consumer / load enclosure on right
  const loadBox = (x) => `
    <rect x="${x}" y="42" width="106" height="106" rx="8" fill="none" stroke="var(--svg-stroke)" stroke-width="2"/>
    <text x="${x + 53}" y="32" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--svg-muted)">SPOTŘEBIČ</text>
    <rect x="${x + 22}" y="62" width="62" height="44" rx="5" fill="var(--bg-surface-2)" stroke="var(--svg-muted)" stroke-width="1.5"/>
    <text x="${x + 53}" y="89" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-stroke)">ZÁTĚŽ</text>
    <text x="${x + 53}" y="138" text-anchor="middle" font-size="9.5" font-family="var(--font-mono)" fill="var(--svg-muted)">kostra (PE)</text>
  `;

  const titleText = blind
    ? '???'
    : id === 'tn-c'
      ? 'Síť TN-C (4 vodiče)'
      : id === 'tn-s'
        ? 'Síť TN-S (5 vodičů)'
        : 'Síť TN-C-S (4 → 5 vodičů)';

  let conductors = '';

  if (id === 'tn-c') {
    conductors = `
      <!-- L1, L2, L3 -->
      <line x1="55" y1="52" x2="478" y2="52" stroke="var(--svg-phase-l1)" stroke-width="2.8"/>
      <line x1="74" y1="74" x2="478" y2="74" stroke="var(--svg-phase-l2)" stroke-width="2.6"/>
      <line x1="74" y1="94" x2="478" y2="94" stroke="var(--svg-phase-l3)" stroke-width="2.6"/>
      <text x="112" y="47" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l1)">L1</text>
      <text x="112" y="69" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l2)">L2</text>
      <text x="112" y="89" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l3)">L3</text>

      <!-- PEN conductor -->
      <line x1="55" y1="118" x2="452" y2="118" stroke="url(#${penPat})" stroke-width="4.5"/>
      <line x1="100" y1="118" x2="122" y2="118" stroke="var(--svg-neutral)" stroke-width="4.5"/>
      <line x1="418" y1="118" x2="440" y2="118" stroke="var(--svg-neutral)" stroke-width="4.5"/>
      <text x="255" y="136" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-pe-yellow)">PEN (společný N + PE)</text>

      <!-- Taps into load and exposed conductive part -->
      <line x1="478" y1="52" x2="478" y2="62" stroke="var(--svg-phase-l1)" stroke-width="2.4"/>
      <line x1="452" y1="118" x2="452" y2="96" stroke="var(--svg-neutral)" stroke-width="2.4"/>
      <line x1="452" y1="96" x2="456" y2="96" stroke="var(--svg-neutral)" stroke-width="2.4"/>
      <circle cx="452" cy="118" r="4" fill="var(--svg-pe-yellow)"/>
      <line x1="452" y1="118" x2="452" y2="148" stroke="url(#${pePat})" stroke-width="3.2"/>
    `;
  } else if (id === 'tn-s') {
    conductors = `
      <!-- L1, L2, L3 -->
      <line x1="55" y1="52" x2="478" y2="52" stroke="var(--svg-phase-l1)" stroke-width="2.8"/>
      <line x1="74" y1="72" x2="478" y2="72" stroke="var(--svg-phase-l2)" stroke-width="2.6"/>
      <line x1="74" y1="90" x2="478" y2="90" stroke="var(--svg-phase-l3)" stroke-width="2.6"/>
      <text x="112" y="47" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l1)">L1</text>
      <text x="112" y="67" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l2)">L2</text>
      <text x="112" y="85" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l3)">L3</text>

      <!-- Separate N (blue) -->
      <line x1="55" y1="114" x2="456" y2="114" stroke="var(--svg-neutral)" stroke-width="3.4"/>
      <line x1="456" y1="114" x2="456" y2="96" stroke="var(--svg-neutral)" stroke-width="2.6"/>
      <text x="255" y="109" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-neutral)">N (střední pracovní)</text>

      <!-- Separate PE (green-yellow) -->
      <line x1="55" y1="118" x2="92" y2="138" stroke="url(#${pePat})" stroke-width="4"/>
      <line x1="92" y1="138" x2="434" y2="138" stroke="url(#${pePat})" stroke-width="4"/>
      <line x1="434" y1="138" x2="434" y2="148" stroke="url(#${pePat})" stroke-width="3.5"/>
      <text x="255" y="156" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-pe-green)">PE (samostatný ochranný)</text>

      <line x1="478" y1="52" x2="478" y2="62" stroke="var(--svg-phase-l1)" stroke-width="2.4"/>
    `;
  } else {
    // TN-C-S with explicit split point at x=265
    conductors = `
      <!-- L1, L2, L3 -->
      <line x1="55" y1="52" x2="478" y2="52" stroke="var(--svg-phase-l1)" stroke-width="2.8"/>
      <line x1="74" y1="72" x2="478" y2="72" stroke="var(--svg-phase-l2)" stroke-width="2.6"/>
      <line x1="74" y1="90" x2="478" y2="90" stroke="var(--svg-phase-l3)" stroke-width="2.6"/>
      <text x="112" y="47" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l1)">L1</text>
      <text x="112" y="67" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l2)">L2</text>
      <text x="112" y="85" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-phase-l3)">L3</text>

      <!-- Left: PEN -->
      <line x1="55" y1="118" x2="265" y2="118" stroke="url(#${penPat})" stroke-width="4.5"/>
      <line x1="100" y1="118" x2="118" y2="118" stroke="var(--svg-neutral)" stroke-width="4.5"/>
      <line x1="238" y1="118" x2="256" y2="118" stroke="var(--svg-neutral)" stroke-width="4.5"/>
      <text x="175" y="136" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-pe-yellow)">PEN${blind ? '' : ' (TN-C)'}</text>

      <!-- Split vertical divider & grounded node -->
      <line x1="265" y1="36" x2="265" y2="152" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="265" cy="118" r="5" fill="var(--accent)"/>
      ${ground(265, 138)}
      <line x1="265" y1="118" x2="265" y2="138" stroke="url(#${pePat})" stroke-width="3.2"/>
      <text x="265" y="25" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--font-mono)" fill="var(--accent)">BOD ROZDĚLENÍ</text>

      <!-- Right: N (blue) & PE (green-yellow) -->
      <line x1="265" y1="118" x2="288" y2="112" stroke="var(--svg-neutral)" stroke-width="3.2"/>
      <line x1="288" y1="112" x2="456" y2="112" stroke="var(--svg-neutral)" stroke-width="3.4"/>
      <line x1="456" y1="112" x2="456" y2="96" stroke="var(--svg-neutral)" stroke-width="2.6"/>
      <text x="355" y="107" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-neutral)">N</text>

      <line x1="265" y1="138" x2="434" y2="138" stroke="url(#${pePat})" stroke-width="4"/>
      <line x1="434" y1="138" x2="434" y2="148" stroke="url(#${pePat})" stroke-width="3.5"/>
      <text x="355" y="156" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-pe-green)">PE${blind ? '' : ' (TN-S)'}</text>

      <line x1="478" y1="52" x2="478" y2="62" stroke="var(--svg-phase-l1)" stroke-width="2.4"/>
    `;
  }

  return `
    <svg viewBox="0 0 560 182" role="img" aria-label="${titleText}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="${pePat}" width="16" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="var(--svg-pe-green)"/>
          <rect x="8" width="8" height="8" fill="var(--svg-pe-yellow)"/>
        </pattern>
        <pattern id="${penPat}" width="16" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="var(--svg-pe-green)"/>
          <rect x="8" width="8" height="8" fill="var(--svg-pe-yellow)"/>
        </pattern>
      </defs>
      <text x="18" y="174" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--svg-muted)">${titleText}</text>
      ${sourceBlock}
      ${conductors}
      ${loadBox(434)}
    </svg>
  `;
}
