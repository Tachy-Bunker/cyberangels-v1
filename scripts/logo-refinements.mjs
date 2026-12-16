// The original options keep their IDs. These artboards continue each shortlist.
const paths = (shapes) => shapes.map((d) => `<path d="${d}" fill-rule="evenodd"/>`).join('')
const mirror = (shapes) =>
  paths(shapes) + `<g transform="translate(120 0) scale(-1 1)">${paths(shapes)}</g>`
const ring = (rx, ry, angle = 0, stroke = 4) =>
  `<ellipse cx="60" cy="18" rx="${rx}" ry="${ry}" transform="rotate(${angle} 60 18)" fill="none" stroke="currentColor" stroke-width="${stroke}"/>`

export const cyberAngels = [
  {
    name: 'Halo warrant',
    detail: 'A full floating ring returns above the original warrant eye.',
    art: ring(22, 6) +
      mirror(['M4 35 44 43 50 54 28 51Z M20 56 48 59 53 69 34 66Z M35 72 52 73 58 86 43 80Z']) +
      paths(['M60 32 78 43 84 54 76 72 60 95 44 72 36 54 42 43Z M43 54 60 67 77 54 60 44Z']) +
      '<circle cx="60" cy="54" r="5"/>',
  },
  {
    name: 'Razor halo',
    detail: 'Swept wings climb like a seraph in flight. The ring leans into the motion.',
    art: ring(25, 5, -12, 4.5) +
      mirror(['M3 29 24 45 45 51 49 61 24 57 11 47Z M17 59 47 66 54 78 32 72Z']) +
      paths(['M60 33 81 53 72 75 60 90 48 75 39 53Z M47 54 60 63 73 54 60 47Z M60 49 64 54 60 59 56 54Z']),
  },
  {
    name: 'Winged lens',
    detail: 'An almond-shaped lens gives the patrol mark a more watchful expression.',
    art: ring(19, 6) +
      mirror(['M4 40Q23 44 42 41L36 51 23 54 9 49Z M15 57 32 59 40 56 45 63 36 69 24 67Z']) +
      paths(['M31 53Q45 32 60 32 75 32 89 53 79 74 60 91 41 74 31 53Z M38 54Q48 42 60 42 72 42 82 54 71 65 60 65 49 65 38 54Z']) +
      '<circle cx="60" cy="53.5" r="6.8"/>',
  },
  {
    name: 'Field insignia',
    detail: 'A narrow eye and broad folded wings under a heavy iron ring.',
    art: ring(26, 6, 0, 5) +
      mirror(['M5 36 44 41 57 65 45 63 33 50 15 47Z M13 52 32 55 42 67 26 63Z']) +
      paths(['M60 34 78 45 80 61 60 93 40 61 42 45Z M47 55 60 62 73 55 60 49Z M60 51 64 55 60 59 56 55Z']),
  },
  {
    name: 'Choir halo',
    detail: 'Switchboard wings and a porcelain visor under a separate oval.',
    art: ring(22, 6) +
      mirror(['M5 34H17L25 44 43 47 45 55 23 52 13 43H5Z M10 54H18L29 62 45 65 48 74 25 70 15 62H10Z']) +
      paths(['M46 39 60 31 74 39 80 55 75 74 60 91 45 74 40 55Z M48 52H72L67 60H53Z M56 67H64V74H56Z']),
  },
  {
    name: 'Relay angel',
    detail: 'Right-angle traces replace feathers. The ring and visor keep the head clear.',
    art: ring(18, 6, 0, 4.5) +
      mirror(['M9 35H20V42H30V51H45V59H22V49H9Z M12 56H21V63H35V72H46L50 81H28V72H12Z']) +
      paths(['M49 38H71L80 49V62L71 77 60 92 49 77 40 62V49Z M48 51H72V58H48Z M54 66H66L60 75Z']),
  },
  {
    name: 'Rotary halo',
    detail: 'The ring reads as a rotary dial. A single terminal sits beneath it.',
    art: ring(25, 6) +
      '<circle cx="73" cy="18" r="2"/><circle cx="67" cy="18" r="2"/>' +
      mirror(['M4 32 19 34 30 44 44 45 47 54 25 52 15 43 4 41Z M11 48 22 54 27 62 47 64 49 74 22 70 15 60 11 59Z']) +
      paths(['M60 34 77 46 79 60 72 77 60 91 48 77 41 60 43 46Z M48 54 60 47 72 54 60 62Z']) +
      '<circle cx="60" cy="54" r="3.5"/>',
  },
  {
    name: 'Signal visor',
    detail: 'A thick visor and low cable wings leave more space under the halo.',
    art: ring(27, 6, 0, 4.5) +
      mirror(['M4 45 22 48 33 58 48 58 50 67 29 67 18 58 4 56Z M9 62 18 63 27 72 46 74 52 84 22 80 14 71 9 70Z']) +
      paths(['M42 43 60 34 78 43 84 58 78 75 60 94 42 75 36 58Z M46 51H74L69 63H51Z M57 69H63V78H57Z']),
  },
]

export const darkSinners = [
  {
    name: 'Fault line',
    detail: 'Four individual cuts run into a single, rising fracture.',
    art: paths([
      'M9 27 28 15 32 28 24 60 13 65 17 45Z M35 24 53 13 57 25 49 56 37 62 41 43Z M60 21 78 10 82 23 74 51 62 58 66 40Z M85 18 104 6 109 19 100 48 87 55 91 37Z',
      'M7 79 39 71 48 74 67 63 109 54 113 61 72 73 49 86 39 82 15 95Z',
    ]),
  },
  {
    name: 'Scorched cuts',
    detail: 'Four stepped slashes with the silhouette of a torn record sleeve.',
    art: paths([
      'M8 30 28 23 35 10 36 31 25 62 11 72 20 48Z M32 26 52 19 59 7 60 27 49 57 35 68 44 44Z M56 23 77 16 84 4 84 24 74 53 59 65 68 41Z M80 20 102 13 110 4 109 21 98 50 83 63 92 37Z',
      'M3 81 25 73 40 76 57 67 67 70 114 55 107 67 72 79 57 78 39 88 23 85 11 94Z',
    ]),
  },
  {
    name: 'Four tallies',
    detail: 'Four blunt marks hold as a stamp. A diagonal slash ties them together.',
    art: paths([
      'M13 18 28 13 28 27 22 63 10 68Z M35 18 50 13V27L44 62 32 68Z M57 18 72 13V26L66 59 54 65Z M79 18 95 13V26L89 56 76 61Z',
      'M6 80 106 48 113 57 15 93 6 89Z',
    ]),
  },
  {
    name: 'Outlaw brand',
    detail: 'A compact D and S share one long diagonal and a clipped edge.',
    art: paths([
      'M9 18H52L75 38 65 48 49 32H24V72H48L59 86H9Z',
      'M41 36 55 49H92L109 64V79L93 94H66L54 81 62 72 74 82H87L94 76V69L87 63H50L30 45Z',
      'M65 31 76 19H113L101 31Z',
    ]),
  },
  {
    name: 'Interlocked DS',
    detail: 'A squared D frames the angular centre of the S.',
    art: paths([
      'M10 15H54L82 39V61L70 72 65 59 69 54V45L49 28H23V76H43L54 89H10Z',
      'M70 18H110L99 31H76L64 43 49 37Z M48 39 62 51H91L108 65V83L93 97H67L48 80 56 71 73 84H88L95 78V71L87 63H57L40 48Z',
    ]),
  },
  {
    name: 'Split signet',
    detail: 'A broken frame encloses the smallest version of the DS monogram.',
    art: paths([
      'M10 22 23 9H75L84 19H28L20 27V72L32 83H55L65 94H28L10 76Z M97 22 112 36V78L96 94H72L63 84H91L102 73V40L92 30Z',
      'M28 34H54L69 47 61 54 50 44H38V66H49L58 76H28Z M62 35H91L83 44H67Z M51 49 64 56H82L92 65V74L82 83H68L57 73 63 67 73 74H78L82 70V67L78 64H61L47 56Z',
    ]),
  },
  {
    name: 'Four outlaws',
    detail: 'Four staggered figures cast shadows toward the same point.',
    art: paths([
      'M10 31 21 24 30 31 28 57 40 80 35 89 14 66 18 56Z',
      'M32 23 44 13 54 23 52 55 55 92 49 95 36 65 39 54Z',
      'M65 18 76 8 86 18 82 54 84 65 70 95 65 92 67 52Z',
      'M91 27 102 20 112 28 108 56 111 65 86 88 81 81 94 56Z',
    ]),
  },
  {
    name: 'Long shadows',
    detail: 'Four narrow silhouettes converge into the shape of a single shadow.',
    art: paths([
      'M7 28 18 20 28 24 30 53 46 83 42 88 19 64 15 52Z',
      'M31 16 43 9 53 15 51 46 57 92 53 96 40 66 38 47Z',
      'M68 13 80 7 90 15 82 47 82 65 67 96 63 92 69 47Z',
      'M93 25 103 20 114 27 105 53 99 64 78 88 73 83 89 53Z',
      'M60 92 64 98 60 103 56 98Z',
    ]),
  },
  {
    name: 'Procession crest',
    detail: 'Four figures stand across a single peaked base like a stamped emblem.',
    art: paths([
      'M11 27 22 22 31 28 30 51 40 72 33 77 18 61 20 53Z M34 20 45 12 55 20 53 51 55 75 47 79 39 62 42 51Z',
      'M65 20 76 12 86 20 78 51 81 62 73 79 65 75 67 51Z M90 28 99 22 110 27 101 53 103 61 88 77 81 72 91 51Z',
      'M15 66 38 77 60 86 82 77 105 66 95 84 60 99 25 84Z',
    ]),
  },
]
