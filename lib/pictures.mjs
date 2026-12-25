// What to draw on each company page. Nothing new is claimed here: every picture names the facts it
// draws (`from`), the page takes its sources from those facts, and a test checks that each figure
// really appears in them. `worked` marks a figure we got by subtraction, and the page says so.

const MIDROC = 'midroc';

export const PICTURES = {
  'habesha-breweries': {
    shares: {
      title: 'How Habesha Breweries became Dutch-owned', from: ['Main owner', 'Other owners', 'Past ownership', 'Number of Ethiopian shareholders', '2025'],
      tabs: ['Before 2025 buyout', 'Now'], turns: true,
      owners: [
        { name: 'Royal Swinkels, Netherlands', note: 'Through Bavaria Overseas Breweries', was: '64.02', now: '80.62' },
        { name: 'Linssen Participations', nameWas: 'Everyone else', was: '10.01', now: '10.17', workedWas: true, noteWas: 'What is left over' },
        { name: 'Ethiopian shareholders', was: '25.97', now: '9.2', noteWas: 'More than 8,300 people', note: 'About 6,000 people' },
      ],
      story: 'In 2025, 2,173 Ethiopian shareholders sold their shares.',
    },
    places: [['Debre Birhan', 9.68, 39.53, 'Brewery']],
    sizes: [
      { kind: 'bars', title: 'Profit doubled', from: ['Net profit in 2025'], rows: [['Before', '738 million birr', 738], ['2025', '1.47 billion birr', 1470]] },
      { kind: 'bars', title: 'It can brew five times more', from: ['Capacity'], rows: [['Before', '300,000 hectolitres', 0.3], ['Now', '1.5 million hectolitres', 1.5]], note: 'A year. One hectolitre is 100 litres.' },
      { kind: 'glass', title: 'It uses most of its brewery', from: ['Plant use'], n: 90, text: 'of what it can brew' },
      { kind: 'share', title: 'Its slice of the beer market', from: ['Market share'], n: 11, text: 'of the beer market' },
    ],
  },
  'dangote-cement-ethiopia': {
    shares: {
      title: 'Dangote owns almost all of it', from: ['Owner', 'Past ownership'], tabs: ['2017', '2026'], turns: true,
      owners: [
        { name: 'Dangote Cement Plc, Nigeria', was: '94.00', now: '99.97' },
        { name: 'Everyone else', was: '6.00', now: '0.03', workedWas: true, worked: true, note: 'What is left over', noteWas: 'What is left over' },
      ],
    },
    places: [['Mugher', 9.35, 38.35, 'Plant']],
    sizes: [
      { kind: 'share', title: 'A third of the cement market', from: ['Market share, Jan to Sept 2026'], n: 33, was: 25, text: 'up from 25%, the company’s own figure' },
      { kind: 'share', title: 'The plant is nearly full', from: ['Plant use, July 2026'], n: 96, about: true, text: 'of capacity, according to a company representative' },
      { kind: 'bars', title: 'Who works there', from: ['Staff at end of 2025'], rows: [['Women', '84', 84], ['Men', '613', 613]], note: 'Not counting the transport division.' },
    ],
  },
  'midroc-gold-mine': {
    shares: {
      title: 'Two sources, two answers', from: ["Main owner's share"], tabs: ['One source', 'Another source'], turns: true, versions: true,
      owners: [
        { name: 'Main owner', was: '95', now: '98', worked: true, note: 'What is left after the 2%' },
        { name: 'The rest', was: '5', now: '2', workedWas: true, noteWas: 'What is left over', note: 'Government-linked share' },
      ],
    },
    family: MIDROC,
    places: [['Shakiso', 5.77, 38.9, 'Main mine'], ['Metekel', 10.9, 35.9, 'Project'], ['Ilu Aba Bora', 8.2, 35.6, 'Project']],
    sizes: [{ kind: 'count', title: 'Gold supplied in 2025/26', from: ['Gold supplied in 2025/26'], n: 3, shape: 'gold', big: 'Nearly three tonnes', text: 'the most of any commercial supplier' }],
  },
  'horizon-addis-tyre': {
    family: MIDROC, via: { name: 'Horizon Plantation', note: 'Owns 100%', from: ['Owner'] },
    places: [['Addis Ababa', 9.03, 38.74, 'Factory']],
    sizes: [
      { kind: 'share', title: 'More than a third of the country’s tyres', from: ['Can supply'], n: 35, upto: 40, text: 'of the domestic market, the company’s own figure' },
      { kind: 'bars', title: 'A growing team', from: ['Staff', 'Staff in March 2025'], rows: [['2025', 'More than 750', 750], ['2026', 'Over 800', 800]] },
    ],
  },
  'derba-midroc-cement': {
    family: MIDROC,
    places: [['Mugher Valley', 9.5, 38.55, 'Plant']],
    sizes: [{ kind: 'bars', title: 'What it could make in a day, 2021', from: ['Capacity in 2021'], rows: [['Cement', '7,500 tonnes', 7500], ['Clinker', '5,600 tonnes', 5600]], note: 'Clinker is the burnt stone that cement is ground from.' }],
  },
  'moha-soft-drinks': {
    family: MIDROC,
    places: [['Addis Ababa', 9.03, 38.74, 'Factory'], ['Dessie', 11.13, 39.63, 'Factory'], ['Gondar', 12.6, 37.47, 'Factory'], ['Bure', 10.7, 37.07, 'Factory'], ['Mekelle', 13.49, 39.47, 'Factory'], ['Hawassa', 7.06, 38.48, 'Factory']],
    sizes: [{ kind: 'count', title: 'Factories', from: ['Number of factories'], n: 8, shape: 'bottle', big: 'Eight factories', text: 'We could not find how many are running today.' }],
  },
  'dashen-brewery': {
    links: { title: 'A joint venture, but who holds what today?', from: ['Joint venture, 2011'], open: true, owners: [['Tiret/Nigat Corporate', 'Founder, Gondar'], ['Duet', 'London'], ['Vasari', 'London']], note: 'They set up the joint venture in 2011. Today’s shares: not found.' },
    places: [['Gondar', 12.6, 37.47, 'Brewery'], ['Debre Birhan', 9.68, 39.53, 'Brewery'], ['Addis Ababa', 9.03, 38.74, 'Office']],
    sizes: [{ kind: 'bars', title: 'How much it can brew: sources disagree', from: ['Brewing capacity a year'], rows: [['Source 1', '4.4 million hectolitres', 4.4], ['Source 2', '4.2 million hectolitres', 4.2], ['Source 3', 'About 3 million hectolitres', 3]], note: 'A year. One hectolitre is 100 litres.' }],
  },
  moenco: {
    links: { title: 'Part of a London-listed company', from: ['Owner'], owners: [['Inchcape PLC', 'Listed in London']], note: 'MOENCO is a subsidiary. The exact share: not found.' },
    places: [['Addis Ababa', 9.03, 38.74, 'Toyota service centre']],
    sizes: [
      { kind: 'bars', title: 'Fewer staff than in 2019', from: ['Staff in 2019', 'Staff now'], rows: [['2019', '1,500', 1500], ['Now', 'More than 950', 950]] },
      { kind: 'count', title: 'Branches', from: ['Branches'], n: 10, shape: 'car', big: 'Ten', text: 'plus about 20 authorised dealers' },
    ],
  },
  'messebo-cement': {
    links: { title: 'Owned by a Tigray endowment fund in 2018', from: ['Owner in 2018'], open: true, owners: [['EFFORT', 'Endowment Fund for the Rehabilitation of Tigray']], note: 'The newest source is from 2018. Today’s owner: not confirmed.' },
    places: [['Mekelle', 13.49, 39.47, 'Plant and head office'], ['Addis Ababa', 9.03, 38.74, 'Office']],
    sizes: [{ kind: 'bars', title: 'It can make much more than before', from: ['Capacity over time'], rows: [['2008/09', '900,000 tonnes', 0.9], ['Newer figure', '2.1 million tonnes', 2.1]], note: 'Tonnes of cement a year.' }],
  },
  'tracon-trading': {
    links: { title: 'A family business', from: ['Founders', 'Ownership style'], open: true, owners: [['Omer Ali Shifaw', 'Founder'], ['Leila Mohammed Hussen', 'Founder']], note: 'They founded it. Today’s shares: not found.' },
    places: [['Addis Ababa', 9.03, 38.74, 'Head office'], ['Sidamo', 6.75, 38.45, 'Coffee washing'], ['Yirgacheffe', 6.16, 38.2, 'Coffee washing', 'left'], ['Guji', 5.8, 39.0, 'Coffee washing']],
    sizes: [{ kind: 'count', title: 'Coffee washing stations', from: ['Coffee washing stations'], n: 30, shape: 'bean', big: 'Over 30', text: 'in Sidamo, Yirgacheffe and Guji' }],
  },
  'heineken-ethiopia': {
    links: { title: 'Owned by the Dutch Heineken group', from: ['Owner'], owners: [['Heineken', 'Dutch brewing group']], note: 'The exact share: not found.' },
    places: [['Kilinto', 8.88, 38.83, 'Brewery'], ['Harar', 9.31, 42.12, 'Brewery', 'left'], ['Bedele', 8.45, 36.35, 'Brewery']],
    sizes: [
      { kind: 'share', title: 'Its slice of the beer market', from: ['Market share'], n: 40, about: true, text: 'of beer sales in 2025' },
      { kind: 'bars', title: 'How many people: sources disagree', from: ['Staff'], rows: [['Report, Sept 2026', 'More than 2,500', 2500], ['Its website', 'More than 995', 995]], note: 'Neither source explains the gap.' },
      { kind: 'count', title: 'Breweries', from: ['Breweries'], n: 3, shape: 'bottle', big: 'Three', text: 'breweries: Kilinto, Harar and Bedele' },
    ],
  },
  'east-africa-bottling': {
    links: { title: 'Its parent has a new owner', from: ['Owner', 'New owner of the parent, late 2026', 'Local shareholder, 2021'], open: true, owners: [['Coca-Cola Beverages Africa', 'The parent. Coca-Cola HBC bought 75% of it in late 2026'], ['Local shareholder', 'Reported in 2021']], note: 'Exact shares in the Ethiopian company today: not found.' },
    places: [['Addis Ababa', 9.03, 38.74, 'Factory'], ['Bahir Dar', 11.6, 37.38, 'Factory'], ['Dire Dawa', 9.6, 41.85, 'Factory', 'left'], ['Sebeta', 8.91, 38.62, 'Factory', 'left']],
    sizes: [
      { kind: 'count', title: 'Factories', from: ['Factories'], n: 4, shape: 'bottle', big: 'Four', text: 'factories: Addis Ababa, Bahir Dar, Dire Dawa and Sebeta' },
      { kind: 'share', title: 'Its slice of the market in 2020', from: ['Market share in 2020'], n: 60, over: true, text: 'according to its own chief. A newer figure: not found.' },
    ],
  },
  'ethiopian-airlines': {
    shares: { title: 'Owned by the government', from: ['Owner'], tabs: ['Now'], owners: [{ name: 'Government of Ethiopia', was: '100', now: '100' }] },
    places: [['Addis Ababa', 9.03, 38.74, 'Head office and main airport']],
    sizes: [
      { kind: 'bars', title: 'Where it flies', from: ['Services'], rows: [['At home', '25 destinations', 25], ['Abroad', 'More than 145 destinations', 145]] },
      { kind: 'bars', title: 'Aircraft: sources disagree', from: ['Aircraft'], rows: [['Its own fact sheet', '149', 149], ['Another source', 'More than 170', 170]], note: 'The two may be counting differently.' },
    ],
  },
  'lemi-national-cement': {
    shares: {
      title: 'Two companies own it', from: ['Main owner', 'Other owner'], tabs: ['Now'],
      owners: [{ name: 'West China Cement', note: 'Listed in Hong Kong. The sources say about 62%', was: '62', now: '62' }, { name: 'East African Mining Corporation', note: 'Part of East African Holding', was: '38', now: '38' }],
    },
    places: [['Addis Ababa', 9.03, 38.74, 'Head office'], ['Lemi', 9.82, 38.92, 'Plant']],
    sizes: [
      { kind: 'share', title: 'Two thirds of the plant is in use', from: ['Use of the plant, first half of 2026'], n: 67, about: true, text: 'of its capacity in the first half of 2026' },
      { kind: 'bars', title: 'What it can make: sources disagree', from: ['Cement capacity a year'], rows: [['Source 1', '5 million tonnes', 5], ['Source 2', '4.5 million tonnes', 4.5]], note: 'Tonnes of cement a year.' },
    ],
  },
};

/** The pages behind a picture, taken from the profile's own facts and conflicts. */
export function proof(profile, names) {
  const all = names.flatMap((n) => [
    ...profile.facts.filter((f) => f.field === n).flatMap((f) => f.sources),
    ...profile.conflicts.filter((c) => c.field === n).flatMap((c) => c.versions.map((v) => v.source)),
  ]);
  return [...new Map(all.map((s) => [s.url, s])).values()];
}

/** 100 threads, one for each 1%. Returns which owner holds each thread before and after. */
export function threads(owners) {
  const whole = (key) => {
    const exact = owners.map((o) => parseFloat(o[key])), n = exact.map(Math.floor);
    const order = exact.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]);
    for (let k = 0; n.reduce((a, b) => a + b, 0) < 100; k++) n[order[k % n.length][1]] += 1;
    return n;
  };
  const was = whole('was'), now = whole('now');
  const before = was.flatMap((n, g) => Array(n).fill(g)), after = [...before], spare = [];
  owners.forEach((_, g) => { let extra = was[g] - now[g]; before.forEach((b, i) => { if (b === g && extra-- > 0) spare.push(i); }); });
  owners.forEach((_, g) => { for (let need = now[g] - was[g]; need > 0; need--) after[spare.shift()] = g; });
  return { before, after };
}
