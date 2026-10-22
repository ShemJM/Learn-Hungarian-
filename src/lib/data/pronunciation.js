/**
 * Pronunciation Lab content: minimal pairs, stress drills, sound-by-sound
 * drills and tongue twisters. Everything is a real, common word so that the
 * speech recogniser can plausibly decode either member of a pair.
 */

/**
 * Minimal pairs: two words that differ in exactly one sound. Grouped by the
 * contrast English speakers find hard. Each pair: { a: {hu,en}, b: {hu,en} }.
 */
export const minimalPairs = [
  {
    id: 'a-length',
    title: 'a vs á',
    contrast: 'vowel length',
    tip: 'Short a is like the o in British "hot"; á is a long, open "aah". Length changes the word.',
    pairs: [
      { a: { hu: 'kar', en: 'arm' }, b: { hu: 'kár', en: 'damage / a pity' } },
      { a: { hu: 'bal', en: 'left' }, b: { hu: 'bál', en: 'ball (dance)' } },
      { a: { hu: 'hal', en: 'fish' }, b: { hu: 'hál', en: 'sleeps (over)' } },
      { a: { hu: 'var', en: 'scab' }, b: { hu: 'vár', en: 'castle / waits' } },
      { a: { hu: 'agy', en: 'brain' }, b: { hu: 'ágy', en: 'bed' } }
    ]
  },
  {
    id: 'e-length',
    title: 'e vs é',
    contrast: 'vowel length',
    tip: 'Short e is like "bed"; é is a long, tense "ay" with no glide. Kérek (I ask for) is not kerek (round).',
    pairs: [
      { a: { hu: 'fel', en: 'up' }, b: { hu: 'fél', en: 'half / is afraid' } },
      { a: { hu: 'ver', en: 'beats' }, b: { hu: 'vér', en: 'blood' } },
      { a: { hu: 'szel', en: 'slices' }, b: { hu: 'szél', en: 'wind' } },
      { a: { hu: 'vesz', en: 'buys' }, b: { hu: 'vész', en: 'peril' } },
      { a: { hu: 'el', en: 'away' }, b: { hu: 'él', en: 'lives' } },
      { a: { hu: 'kerek', en: 'round' }, b: { hu: 'kérek', en: 'I ask for' } }
    ]
  },
  {
    id: 'long-vowels',
    title: 'o/ó · ö/ő · u/ú · ü/ű · i/í',
    contrast: 'vowel length',
    tip: 'The accent is length, not stress. Hold the long vowel about twice as long.',
    pairs: [
      { a: { hu: 'kor', en: 'age / era' }, b: { hu: 'kór', en: 'disease' } },
      { a: { hu: 'öt', en: 'five' }, b: { hu: 'őt', en: 'him / her' } },
      { a: { hu: 'tör', en: 'breaks' }, b: { hu: 'tőr', en: 'dagger' } },
      { a: { hu: 'szúr', en: 'stabs' }, b: { hu: 'szűr', en: 'filters' } },
      { a: { hu: 'hús', en: 'meat' }, b: { hu: 'hűs', en: 'cool' } },
      { a: { hu: 'irt', en: 'exterminates' }, b: { hu: 'írt', en: 'wrote' } }
    ]
  },
  {
    id: 'rounded',
    title: 'ö vs o · ü vs u',
    contrast: 'rounded vowels',
    tip: 'ö and ü do not exist in English: say "e" / "i" but round your lips as for "o" / "u".',
    pairs: [
      { a: { hu: 'sör', en: 'beer' }, b: { hu: 'sor', en: 'row / queue' } },
      { a: { hu: 'ül', en: 'sits' }, b: { hu: 'öl', en: 'lap / kills' } },
      { a: { hu: 'fül', en: 'ear' }, b: { hu: 'föl', en: 'up' } },
      { a: { hu: 'tör', en: 'breaks' }, b: { hu: 'tűr', en: 'tolerates' } },
      { a: { hu: 'kör', en: 'circle' }, b: { hu: 'kor', en: 'age / era' } }
    ]
  },
  {
    id: 's-sz',
    title: 's vs sz',
    contrast: 'consonant quality',
    tip: 'Backwards from English: s = "sh", sz = "s". Sál is "shahl", szál is "sahl".',
    pairs: [
      { a: { hu: 'sál', en: 'scarf' }, b: { hu: 'szál', en: 'thread / strand' } },
      { a: { hu: 'sír', en: 'grave / cries' }, b: { hu: 'szír', en: 'Syrian' } },
      { a: { hu: 'sör', en: 'beer' }, b: { hu: 'szőr', en: 'fur / body hair' } },
      { a: { hu: 'sín', en: 'rail' }, b: { hu: 'szín', en: 'colour' } },
      { a: { hu: 'sok', en: 'many' }, b: { hu: 'szok', en: 'gets used to (coll.)' } }
    ]
  },
  {
    id: 'soft',
    title: 'gy vs d · ny vs n · ty vs t',
    contrast: 'palatal consonants',
    tip: 'Press the middle of your tongue to the roof of your mouth: gy ≈ "d" in British "duke", ny ≈ "canyon", ty ≈ "tube".',
    pairs: [
      { a: { hu: 'vágy', en: 'desire' }, b: { hu: 'vád', en: 'accusation' } },
      { a: { hu: 'nagy', en: 'big' }, b: { hu: 'nád', en: 'reed' } },
      { a: { hu: 'hagy', en: 'lets' }, b: { hu: 'had', en: 'army' } },
      { a: { hu: 'fény', en: 'light' }, b: { hu: 'fen', en: 'whets' } },
      { a: { hu: 'íny', en: 'gum (mouth)' }, b: { hu: 'ín', en: 'tendon' } },
      { a: { hu: 'tyúk', en: 'hen' }, b: { hu: 'túk', en: '(nonsense — hear the difference)' } }
    ]
  },
  {
    id: 'long-consonants',
    title: 'short vs long consonants',
    contrast: 'consonant length',
    tip: 'A doubled consonant is held longer — like the "n" across "ten nails". Hal (fish) vs hall (hears).',
    pairs: [
      { a: { hu: 'hal', en: 'fish' }, b: { hu: 'hall', en: 'hears' } },
      { a: { hu: 'kel', en: 'rises' }, b: { hu: 'kell', en: 'must / is needed' } },
      { a: { hu: 'szál', en: 'thread' }, b: { hu: 'száll', en: 'flies' } },
      { a: { hu: 'ál', en: 'fake' }, b: { hu: 'áll', en: 'stands / chin' } },
      { a: { hu: 'megy', en: 'goes' }, b: { hu: 'meggy', en: 'sour cherry' } },
      { a: { hu: 'var', en: 'scab' }, b: { hu: 'varr', en: 'sews' } }
    ]
  }
];

/**
 * Stress drill: long words broken into syllables. Hungarian stress is ALWAYS
 * on the first syllable — these are the words where English speakers drift.
 */
export const stressWords = [
  { hu: 'Magyarország', syllables: ['Ma', 'gyar', 'or', 'szág'], en: 'Hungary' },
  { hu: 'egészségedre', syllables: ['e', 'gész', 'sé', 'ged', 're'], en: 'cheers / bless you' },
  { hu: 'viszontlátásra', syllables: ['vi', 'szont', 'lá', 'tás', 'ra'], en: 'goodbye (formal)' },
  { hu: 'gyógyszertár', syllables: ['gyógy', 'szer', 'tár'], en: 'pharmacy' },
  { hu: 'pályaudvar', syllables: ['pá', 'lya', 'ud', 'var'], en: 'railway station' },
  { hu: 'fényképezőgép', syllables: ['fény', 'ké', 'pe', 'ző', 'gép'], en: 'camera' },
  { hu: 'megismerkedés', syllables: ['meg', 'is', 'mer', 'ke', 'dés'], en: 'getting acquainted' },
  { hu: 'Balatonfüred', syllables: ['Ba', 'la', 'ton', 'fü', 'red'], en: 'Balatonfüred (town)' },
  { hu: 'bocsánat', syllables: ['bo', 'csá', 'nat'], en: 'sorry' },
  { hu: 'köszönöm', syllables: ['kö', 'szö', 'nöm'], en: 'thank you' },
  { hu: 'beszélgetés', syllables: ['be', 'szél', 'ge', 'tés'], en: 'conversation' },
  { hu: 'állampolgárság', syllables: ['ál', 'lam', 'pol', 'gár', 'ság'], en: 'citizenship' }
];

/** Sound-by-sound drills: the letters that trip English speakers, five words and a sentence each. */
export const soundDrills = [
  {
    sound: 'sz',
    label: 'sz — like English "s"',
    hint: 'Plain hiss, tongue tip near the teeth. The one that looks hard but is easy.',
    words: [
      { hu: 'szia', en: 'hi' }, { hu: 'szép', en: 'beautiful' }, { hu: 'szeretem', en: 'I love it' },
      { hu: 'asztal', en: 'table' }, { hu: 'köszönöm', en: 'thank you' }
    ],
    sentence: { hu: 'Szia, szeretem ezt a szép asztalt.', en: 'Hi, I love this beautiful table.' }
  },
  {
    sound: 's',
    label: 's — like English "sh"',
    hint: 'Every single s is "sh". Budapest is "Budapesht".',
    words: [
      { hu: 'és', en: 'and' }, { hu: 'sör', en: 'beer' }, { hu: 'sajt', en: 'cheese' },
      { hu: 'Budapest', en: 'Budapest' }, { hu: 'sok', en: 'many' }
    ],
    sentence: { hu: 'Sok sört és sajtot kérek.', en: 'I would like lots of beer and cheese.' }
  },
  {
    sound: 'zs',
    label: 'zs — like the s in "pleasure"',
    hint: 'A voiced "sh"; feel your throat buzz.',
    words: [
      { hu: 'zsemle', en: 'bread roll' }, { hu: 'zseb', en: 'pocket' }, { hu: 'rizs', en: 'rice' },
      { hu: 'zsák', en: 'sack' }, { hu: 'garázs', en: 'garage' }
    ],
    sentence: { hu: 'A zsemle a zsebemben van.', en: 'The bread roll is in my pocket.' }
  },
  {
    sound: 'cs',
    label: 'cs — like "ch" in church',
    hint: 'Just "ch". Csak (only) is "chock".',
    words: [
      { hu: 'csak', en: 'only' }, { hu: 'csütörtök', en: 'Thursday' }, { hu: 'kicsi', en: 'small' },
      { hu: 'bocsánat', en: 'sorry' }, { hu: 'csirke', en: 'chicken' }
    ],
    sentence: { hu: 'Csütörtökön csak csirkét eszem.', en: 'On Thursday I only eat chicken.' }
  },
  {
    sound: 'gy',
    label: 'gy — soft "dy"',
    hint: 'Tongue flat against the roof of the mouth, like the "d" in British "duke" or "did you". Not a hard g.',
    words: [
      { hu: 'magyar', en: 'Hungarian' }, { hu: 'egy', en: 'one' }, { hu: 'nagy', en: 'big' },
      { hu: 'gyerek', en: 'child' }, { hu: 'hagyma', en: 'onion' }
    ],
    sentence: { hu: 'Egy nagy magyar gyerek hagymát eszik.', en: 'One big Hungarian child is eating onion.' }
  },
  {
    sound: 'ny',
    label: 'ny — like "canyon"',
    hint: 'One sound, not n + y. Nyár (summer) starts like the "ñ" in "señor".',
    words: [
      { hu: 'nyár', en: 'summer' }, { hu: 'lány', en: 'girl' }, { hu: 'könyv', en: 'book' },
      { hu: 'anya', en: 'mother' }, { hu: 'kenyér', en: 'bread' }
    ],
    sentence: { hu: 'Anya nyáron könyvet olvas.', en: 'Mum reads a book in summer.' }
  },
  {
    sound: 'ty',
    label: 'ty — soft "ty"',
    hint: 'The voiceless twin of gy: like the "t" in British "tube".',
    words: [
      { hu: 'tyúk', en: 'hen' }, { hu: 'kutya', en: 'dog' }, { hu: 'atya', en: 'father (priest)' },
      { hu: 'bátyám', en: 'my older brother' }, { hu: 'pötty', en: 'dot' }
    ],
    sentence: { hu: 'A bátyám kutyája a tyúkot nézi.', en: "My brother's dog is watching the hen." }
  },
  {
    sound: 'ly',
    label: 'ly — just "y"',
    hint: 'Pronounced exactly like j (English "y"). It is a spelling relic — hely sounds like "hey".',
    words: [
      { hu: 'hely', en: 'place' }, { hu: 'lyuk', en: 'hole' }, { hu: 'milyen', en: 'what kind of' },
      { hu: 'folyó', en: 'river' }, { hu: 'király', en: 'king' }
    ],
    sentence: { hu: 'Milyen hely van a folyónál?', en: 'What kind of place is by the river?' }
  },
  {
    sound: 'c',
    label: 'c — like "ts" in cats',
    hint: 'Never "k", never "s". Utca is "oot-tsa".',
    words: [
      { hu: 'utca', en: 'street' }, { hu: 'cipő', en: 'shoe' }, { hu: 'cukor', en: 'sugar' },
      { hu: 'kilenc', en: 'nine' }, { hu: 'ceruza', en: 'pencil' }
    ],
    sentence: { hu: 'Kilenc cipő van az utcán.', en: 'There are nine shoes on the street.' }
  },
  {
    sound: 'r',
    label: 'r — rolled',
    hint: 'A tapped or trilled r, tongue tip fluttering behind the teeth. See the Roll your R\'s trainer.',
    words: [
      { hu: 'róka', en: 'fox' }, { hu: 'reggel', en: 'morning' }, { hu: 'piros', en: 'red' },
      { hu: 'orr', en: 'nose' }, { hu: 'forró', en: 'hot' }
    ],
    sentence: { hu: 'Reggel a piros róka forró teát iszik.', en: 'In the morning the red fox drinks hot tea.' }
  }
];

/** Real Hungarian tongue twisters (level 1 easy … 3 fiendish). */
export const tongueTwisters = [
  { hu: 'gyógyszertár', en: 'pharmacy — the ultimate gy challenge!', level: 1 },
  { hu: 'egészségedre', en: 'cheers / bless you', level: 1 },
  { hu: 'köszönöm szépen', en: 'thank you very much', level: 1 },
  { hu: 'Magyarország', en: 'Hungary', level: 1 },
  { hu: 'szeretlek', en: 'I love you', level: 1 },
  { hu: 'jó éjszakát', en: 'good night', level: 1 },
  { hu: 'Sárga bögre, görbe bögre.', en: 'Yellow mug, crooked mug.', level: 2 },
  { hu: 'Két kék kecske.', en: 'Two blue goats.', level: 2 },
  { hu: 'Fekete bikapata kopog a patika pepita kövén.', en: "A black bull's hoof clatters on the pharmacy's checked stone.", level: 3 },
  { hu: 'Mit sütsz, kis szűcs? Tán sós húst sütsz, kis szűcs?', en: 'What are you frying, little furrier? Salty meat, perhaps?', level: 3 },
  { hu: 'Nem minden tarka fajta szarka farka tarka.', en: 'Not every mottled magpie has a mottled tail.', level: 3 },
  { hu: 'Az ipafai papnak fapipája van.', en: 'The priest of Ipafa has a wooden pipe.', level: 3 }
];

export function allMinimalPairs() {
  return minimalPairs.flatMap((g) => g.pairs.map((p) => ({ ...p, groupId: g.id, groupTitle: g.title })));
}

export function getPairGroup(id) {
  return minimalPairs.find((g) => g.id === id) || null;
}

export function getSoundDrill(sound) {
  return soundDrills.find((d) => d.sound === sound) || null;
}

/** Which pair groups and sound drills practise a given phoneme (by its Hungarian spelling label). */
export function drillsForSound(label) {
  const l = (label || '').split(' ')[0];
  const groups = minimalPairs.filter((g) => g.title.split(/\s*[·/]\s*|\s+vs\s+/).map((x) => x.trim()).includes(l));
  const drill = getSoundDrill(l);
  return { groups, drill };
}
