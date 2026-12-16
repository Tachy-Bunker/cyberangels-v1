// Paths are drawn on a 120 × 104 artboard. Holes stay transparent for one-ink use.
const paths = (shapes) => shapes.map((d) => `<path d="${d}" fill-rule="evenodd"/>`).join('')
const mirror = (shapes) => paths(shapes) + `<g transform="translate(120 0) scale(-1 1)">${paths(shapes)}</g>`
const quarterTurn = (shape) =>
  [0, 90, 180, 270].map((angle) => `<g transform="rotate(${angle} 60 52)">${paths([shape])}</g>`).join('')

export const cyberAngels = [
  {
    name: 'Warrant eye',
    detail: 'A watchful eye framed by patrol wings and a split halo.',
    art: mirror(['M5 38 48 43 54 54 22 51Z M24 58 51 60 56 70 35 67Z']) +
      paths(['M38 20 60 12 82 20 78 25 60 19 42 25Z M44 41 60 33 76 41 86 55 60 88 34 55Z M48 54 60 64 72 54 60 46Z']) +
      '<circle cx="60" cy="54" r="3.9"/>',
  },
  {
    name: 'Switchboard Choir',
    detail: 'Cable wings, a scanning eye and the missing notch in the rotary dial.',
    art: mirror(['M8 29 38 43 38 53 24 48V57L15 51V40L8 37Z M16 57 29 63V69L43 76V84L21 73V67L16 65Z']) +
      paths(['M61 8A22 22 0 0 1 82 27L75 27A15 15 0 1 0 45 27H38A22 22 0 0 1 61 8ZM82 32v7h-7v-7Z M46 42 60 35 74 42 79 58 70 76 60 89 50 76 41 58Z M48 54H72V61H48Z']),
  },
  {
    name: 'Bell Marshals',
    detail: 'A cracked bell set inside a pointed sheriff’s spur.',
    art: paths([
      'M60 7 70 25 94 18 91 42 113 52 92 64 94 87 70 81 60 98 50 81 26 87 28 64 7 52 29 42 26 18 50 25Z M60 19 53 33 36 29 37 47 23 52 37 59 36 76 53 72 60 86 67 72 84 76 83 59 97 52 83 47 84 29 67 33Z',
      'M40 66 44 58V49Q44 35 55 33V30H65V33Q76 35 76 49V58L80 66H64L59 57 65 51 61 43 60 51 53 56 58 66Z M54 70H66L63 76H57Z',
    ]),
  },
  {
    name: 'Salt Deputies',
    detail: 'A burned railway brim with a single eye underneath.',
    art: paths([
      'M6 39 34 47 42 33 45 20 53 16 60 21 67 16 75 20 78 33 86 47 114 39 104 53 87 59 60 63 33 59 16 53Z',
      'M32 65 43 62 60 66 77 62 88 65 81 77 60 90 39 77Z M44 70 60 80 76 70 60 72Z',
    ]),
  },
  {
    name: 'Patrol shield',
    detail: 'A hardware badge with a punched halo and stepped signal bars.',
    art: paths([
      'M16 19 60 6 104 19V53L96 72 77 89 60 99 43 89 24 72 16 53Z M60 15 25 25V51L32 66 48 81 60 88 72 81 88 66 95 51V25Z',
      'M44 40a16 9 0 1 1 32 0 16 9 0 1 1-32 0ZM50 40a10 3 0 1 0 20 0 10 3 0 1 0-20 0Z M36 53H55V61H43Z M84 53H65V61H77Z M55 54 60 50 65 54V69L60 76 55 69Z',
    ]),
  },
  {
    name: 'Spire patrol',
    detail: 'An infernal observation tower with an open beacon and swept aerials.',
    art: mirror(['M7 64 38 53 44 42 45 64 28 79 24 70 7 75Z M26 83 44 72 43 88 26 94Z']) +
      paths(['M60 6 77 34 71 42 78 91 60 98 42 91 49 42 43 34Z M60 21 51 34 60 40 69 34Z M58 50 53 82 60 85 67 82 62 50Z']),
  },
  {
    name: 'Interception',
    detail: 'A sightline ending in a diamond, bracketed by a parabolic signal.',
    art: paths([
      'M60 9a43 43 0 0 1 40 27H90A34 34 0 0 0 60 18 34 34 0 0 0 30 36H20A43 43 0 0 1 60 9Z M100 68a43 43 0 0 1-80 0h10a34 34 0 0 0 60 0Z',
      'M7 47H43L60 29 77 47H113V57H77L60 75 43 57H7Z M49 52 60 64 71 52 60 40Z',
    ]),
  },
  {
    name: 'CA monogram',
    detail: 'An open C wraps around a sharp A with a shared patrol cut.',
    art: paths([
      'M86 10 80 21H39L18 43V62L39 84H79L85 94H34L7 67V37L34 10Z',
      'M66 21H79L111 82H96L89 68H54L46 82H32Z M61 57H83L72 36Z M96 20 108 20 101 31H90Z',
    ]),
  },
  {
    name: 'Six-wing seraph',
    detail: 'Three pairs of feathers around a narrow redaction in the centre.',
    art: mirror(['M5 12 48 37 46 48 18 34Z M7 39 45 55 45 65 19 57Z M17 64 46 72 51 88 27 80Z']) +
      paths(['M60 23 72 45 72 74 60 96 48 74V45Z M55 52H65V61H55Z']),
  },
  {
    name: 'Broken halo',
    detail: 'An interrupted halo over a pointed badge with a central signal.',
    art: paths([
      'M60 5a48 23 0 0 1 46 17H95A38 14 0 0 0 60 13 38 14 0 0 0 25 22H14A48 23 0 0 1 60 5ZM14 27H25Q29 36 42 39L39 47Q19 42 14 27ZM95 27H106Q101 42 81 47L78 39Q91 36 95 27Z',
      'M60 32 84 54 76 80 60 98 44 80 36 54Z M60 46 48 57 53 75 60 83 67 75 72 57Z M60 52 65 58 60 68 55 58Z',
    ]),
  },
  {
    name: 'Iron key',
    detail: 'The patrol’s master key with a hollow eye in its bow.',
    art: paths([
      'M12 52 34 30H45L51 15H69L75 30H86L108 52 88 71H75V85H67V97H53V71H32Z M33 52 44 61H76L87 52 76 42H44Z',
    ]) + '<circle cx="60" cy="52" r="5"/>',
  },
  {
    name: 'Dispatch chevrons',
    detail: 'A split aerial and descending radio ranks suited to a uniform patch.',
    art: mirror(['M7 25 29 28 58 48V62L28 42 11 39Z M16 47 29 51 58 70V82L28 64 19 61Z M29 73 58 90V100L34 87Z']) +
      paths(['M52 11H68V22L60 33 52 22Z M26 14 45 16 48 24 31 22Z M94 14 75 16 72 24 89 22Z']),
  },
]

export const darkSinners = [
  {
    name: 'Four strikes',
    detail: 'Four separate slashes cut down through one fault line.',
    art: paths([
      'M8 22 26 14 34 26 24 61 13 67 16 51Z M32 19 49 11 58 23 48 57 37 62 40 45Z M57 17 74 9 84 21 72 55 61 59 64 41Z M81 16 100 8 111 19 97 52 85 57 91 37Z',
      'M8 78 103 58 111 64 57 78 94 81 78 89 32 84 20 94Z',
    ]),
  },
  {
    name: 'Crossroad',
    detail: 'Four hooked roads spiral into one diamond at the crossing.',
    art: quarterTurn('M53 8H77L94 24 92 40 82 36 83 28 72 19 62 20 72 30 65 41 55 31 49 18Z') +
      paths(['M60 40 72 52 60 64 48 52Z M60 47 55 52 60 57 65 52Z']),
  },
  {
    name: 'Four gates',
    detail: 'Four open lancets meet the broken skyline of the Old West in Hell.',
    art: paths([
      'M8 72V45L19 28 30 45V63H24V46L19 39 14 46V69Z M34 60V32L45 14 56 32V61H50V34L45 26 40 34V62Z M64 61V32L75 14 86 32V62H80V34L75 26 70 34V61Z M90 63V45L101 28 112 45V72L106 69V46L101 39 96 46V63Z',
      'M7 76 29 69 48 77 60 68 74 77 92 69 113 76 90 81 72 90 60 82 48 90 30 82Z',
    ]),
  },
  {
    name: 'Outlaw monogram',
    detail: 'Interlocked D and S drawn with the cuts of the Firebunker wordmark.',
    art: paths([
      'M9 17H55L73 33 63 44 55 35 51 29H23V69H47L53 79H9Z',
      'M33 36H49L55 43H84L99 57V76L84 91H62L48 79 53 70 66 79H80L86 72V63L80 57H43L31 48Z',
      'M67 28 77 17H109L103 28Z',
    ]),
  },
  {
    name: 'Aftershock',
    detail: 'Four waveform peaks with an open crack below the bass hit.',
    art: paths([
      'M5 55H18L27 36 37 59 51 18 62 62 75 10 87 51 98 30 105 53H115V62H99L96 48 85 72 76 38 63 85 51 47 39 80 27 57 24 64H5Z',
      'M30 90 48 85 56 89 73 84 90 86 70 93 55 94 46 91Z',
    ]),
  },
  {
    name: 'Broken sundown',
    detail: 'Four neon horizon bands with a fault opening at the centre.',
    art: paths([
      'M19 31Q35 10 54 9L62 21 58 31Z M67 9Q89 12 102 31H72L77 22Z',
      'M14 37H55L50 49H10Z M69 37H106L110 49H62Z',
      'M10 55H55L63 62 60 67H14Z M70 55H110L106 67H74L78 60Z',
      'M18 73H57L51 94Q31 90 18 73Z M72 73H102Q88 91 64 95Z',
    ]),
  },
  {
    name: 'Outlaw knot',
    detail: 'Four corner links held together by the open space between them.',
    art: quarterTurn('M28 20H44L60 36 53 44 40 31H34V42L42 50 34 58 22 46V28Z'),
  },
  {
    name: 'Sinner’s crown',
    detail: 'Four uneven points from the same scrap of scorched iron.',
    art: paths([
      'M7 34 34 54 38 16 53 48 69 8 77 48 108 24 98 67 85 78 35 85 19 70Z M26 62 36 72 84 66 92 58 83 58 73 64 66 42 58 65 49 64 42 47 42 66Z',
      'M33 91 88 83 86 91 35 99Z',
    ]),
  },
  {
    name: 'Spur wheel',
    detail: 'Four spurs open toward an empty centre like marks on a record.',
    art: quarterTurn('M55 8H65L70 20 83 17 88 25 74 34 69 44 62 43 64 32 60 27 56 32 58 43 51 44 46 34 32 25 37 17 50 20Z'),
  },
  {
    name: 'Split cassette',
    detail: 'The two reels and two diagonal strikes of a burned cassette.',
    art: paths([
      'M19 19H101L110 29V75L101 85H19L10 75V29Z M24 29 21 33V65H99V33L96 29Z M37 73 32 79H88L83 73Z',
      'M26 48a12 12 0 1 1 24 0 12 12 0 1 1-24 0Z M32 48a6 6 0 1 0 12 0 6 6 0 1 0-12 0Z M70 48a12 12 0 1 1 24 0 12 12 0 1 1-24 0Z M76 48a6 6 0 1 0 12 0 6 6 0 1 0-12 0Z M53 42 65 34 68 39 56 47Z M52 56 64 48 67 53 55 61Z',
    ]),
  },
  {
    name: 'Four corners',
    detail: 'Four dark diamonds surround a single point where they all meet.',
    art: paths([
      'M60 5 79 24 60 43 41 24Z M60 14 50 24 60 34 70 24Z',
      'M9 52 32 31 53 52 32 73Z M22 52 32 62 42 52 32 42Z',
      'M111 52 88 31 67 52 88 73Z M98 52 88 62 78 52 88 42Z',
      'M60 99 79 80 60 61 41 80Z M60 90 50 80 60 70 70 80Z',
    ]),
  },
  {
    name: 'Black procession',
    detail: 'Four standing figures with their shadows running toward one vanishing point.',
    art: paths([
      'M13 25 24 18 34 25 31 59 40 82 37 87 17 71 21 57Z M34 19 46 11 56 19 52 56 55 91 50 92 39 66 42 53Z',
      'M64 19 74 11 86 19 78 53 81 66 70 92 65 91 68 56Z M86 25 96 18 107 25 99 57 103 71 83 87 80 82 89 59Z',
      'M60 86 64 95 60 101 56 95Z',
    ]),
  },
]
