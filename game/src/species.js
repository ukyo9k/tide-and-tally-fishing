// species.js — the fish of Lantern Bay: who lives where, what each one is
// worth, how hard it fights, and how it is drawn (shape + pattern + palette).
// Spots and times of day change the odds, so where and when you cast matters.

export const SPOTS = [
  {
    id: "shallows", name: "Sunny Shallows", key: "1", x: 470,
    blurb: "Warm, bright, full of small quick fish.",
    depth: [0.18, 0.5],
  },
  {
    id: "reeds", name: "Reed Bed", key: "2", x: 760,
    blurb: "Weeds hide ambush hunters and shy koi.",
    depth: [0.35, 0.75],
  },
  {
    id: "deep", name: "Deep Channel", key: "3", x: 1040,
    blurb: "Cold dark water. Slow bites, heavy fish.",
    depth: [0.55, 0.95],
  },
];

export const WEATHERS = [
  { id: "clear", name: "Clear", bite: 1.0, rare: 1.0, icon: "sun" },
  { id: "breeze", name: "Breeze", bite: 1.15, rare: 1.0, icon: "wind" },
  { id: "overcast", name: "Overcast", bite: 1.25, rare: 1.35, icon: "cloud" },
  { id: "rain", name: "Soft Rain", bite: 1.45, rare: 1.6, icon: "rain" },
];

// rarity: 0 common .. 4 legendary. weight in kg, value = coins per kg.
// fight: how hard it pulls; stamina: how long the reel-in lasts.
// time: [dawn, morning, afternoon, dusk] affinity multipliers.
export const SPECIES = [
  {
    id: "minnow", name: "Reed Minnow", rarity: 0, kg: [0.1, 0.5], perKg: 14,
    fight: 0.25, stamina: 0.5, spots: { shallows: 5, reeds: 4, deep: 0.4 },
    time: [1.2, 1.4, 1.2, 0.7], depth: 0.3,
    body: "#9fc6c0", belly: "#e8f3ec", fin: "#6fa79c", pattern: "stripe",
    mark: "#3f7d72", shape: { len: 46, tall: 0.34, tail: "fork" },
    note: "A silver flicker. The bay's small change.",
  },
  {
    id: "sunperch", name: "Sunperch", rarity: 0, kg: [0.3, 1.1], perKg: 22,
    fight: 0.4, stamina: 0.8, spots: { shallows: 5, reeds: 2, deep: 0.5 },
    time: [1.5, 1.6, 1.1, 0.5], depth: 0.38,
    body: "#f2a541", belly: "#ffe3ae", fin: "#d97c2b", pattern: "bars",
    mark: "#a34d16", shape: { len: 62, tall: 0.52, tail: "fan" },
    note: "Wears the sunrise all day long.",
  },
  {
    id: "trout", name: "Copper Trout", rarity: 1, kg: [0.6, 2.4], perKg: 38,
    fight: 0.65, stamina: 1.1, spots: { shallows: 2.4, reeds: 2.6, deep: 1.6 },
    time: [1.6, 1.2, 0.9, 1.3], depth: 0.5,
    body: "#b87347", belly: "#f3d9b8", fin: "#8a4f2c", pattern: "spots",
    mark: "#5e3418", shape: { len: 84, tall: 0.36, tail: "fork" },
    note: "Speckled like a kettle left on the fire.",
  },
  {
    id: "pike", name: "Bramble Pike", rarity: 1, kg: [1.2, 4.5], perKg: 34,
    fight: 0.85, stamina: 1.2, spots: { shallows: 0.7, reeds: 4.2, deep: 1.2 },
    time: [1.1, 1.0, 1.2, 1.4], depth: 0.55,
    body: "#5d7d46", belly: "#d8e4b8", fin: "#3f5c2e", pattern: "blotch",
    mark: "#2c4420", shape: { len: 118, tall: 0.26, tail: "fork" },
    note: "A green torpedo with opinions.",
  },
  {
    id: "koi", name: "Glass Koi", rarity: 2, kg: [0.8, 3.2], perKg: 85,
    fight: 0.7, stamina: 1.3, spots: { shallows: 1.2, reeds: 2.2, deep: 0.5 },
    time: [1.7, 1.0, 0.8, 1.6], depth: 0.42,
    body: "#f4ede1", belly: "#fffaf0", fin: "#e8b4a0", pattern: "patches",
    mark: "#d94f30", shape: { len: 92, tall: 0.4, tail: "fan" },
    note: "Half window, half ember. Handle gently.",
  },
  {
    id: "catfish", name: "Lantern Catfish", rarity: 2, kg: [2.0, 7.0], perKg: 52,
    fight: 1.0, stamina: 1.7, spots: { shallows: 0.4, reeds: 1.8, deep: 3.0 },
    time: [0.8, 0.6, 0.8, 1.9], depth: 0.82,
    body: "#4a5d7e", belly: "#b9c6da", fin: "#33455f", pattern: "plain",
    mark: "#f7c948", shape: { len: 124, tall: 0.38, tail: "fan" },
    note: "Its whiskers glow faintly at dusk. Nobody knows why.",
  },
  {
    id: "eel", name: "Moon Eel", rarity: 2, kg: [0.7, 2.8], perKg: 78,
    fight: 0.95, stamina: 1.5, spots: { shallows: 0.3, reeds: 1.6, deep: 2.6 },
    time: [1.0, 0.5, 0.5, 2.2], depth: 0.7,
    body: "#7e8fb8", belly: "#e6ebfa", fin: "#5a6c99", pattern: "band",
    mark: "#f2f0d5", shape: { len: 132, tall: 0.2, tail: "ribbon" },
    note: "A ribbon of moonlight that bites back.",
  },
  {
    id: "sturgeon", name: "Pearl Sturgeon", rarity: 3, kg: [4.0, 14.0], perKg: 95,
    fight: 1.25, stamina: 2.2, spots: { shallows: 0.1, reeds: 0.6, deep: 2.4 },
    time: [1.2, 0.9, 0.9, 1.4], depth: 0.9,
    body: "#8d99ae", belly: "#eef1f6", fin: "#5f6b80", pattern: "scutes",
    mark: "#f4f6fb", shape: { len: 156, tall: 0.3, tail: "shark" },
    note: "Armoured in river pearls. A day-maker.",
  },
  {
    id: "marlin", name: "Storm Marlin", rarity: 3, kg: [6.0, 22.0], perKg: 88,
    fight: 1.5, stamina: 2.0, spots: { shallows: 0.05, reeds: 0.2, deep: 1.7 },
    time: [0.9, 1.1, 1.3, 1.0], depth: 0.6,
    body: "#2e6f9e", belly: "#dceef7", fin: "#1c4d70", pattern: "bars",
    mark: "#bfe3f5", shape: { len: 172, tall: 0.3, tail: "fork" },
    note: "Only visits when the weather turns. Hold on.",
  },
  {
    id: "king", name: "Old King Carp", rarity: 4, kg: [9.0, 26.0], perKg: 160,
    fight: 1.45, stamina: 2.8, spots: { shallows: 0.06, reeds: 0.35, deep: 0.8 },
    time: [1.8, 0.5, 0.5, 2.0], depth: 0.78,
    body: "#c9962e", belly: "#f7e3ae", fin: "#9a6d1c", pattern: "scales",
    mark: "#7a5510", shape: { len: 168, tall: 0.46, tail: "fan" },
    note: "The bay's grandfather. Catching him ends arguments.",
  },
];

export const RARITY_NAMES = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const RARITY_COLORS = ["#b9d6e2", "#8fd694", "#6fc3df", "#c39bd3", "#f7c948"];

export const UPGRADES = [
  {
    id: "rod", name: "Rod", icon: "rod",
    levels: ["Bamboo Pole", "Cork & Carbon", "Tournament Blank", "Master's Willow"],
    prices: [0, 90, 240, 520],
    blurb: "Wider green tension zone, longer casts.",
  },
  {
    id: "bait", name: "Bait", icon: "bait",
    levels: ["Bread Crust", "Garden Worms", "Shrimp & Spice", "Moonlit Paste"],
    prices: [0, 60, 170, 380],
    blurb: "Fish find you faster and bite sooner.",
  },
  {
    id: "lure", name: "Lure", icon: "lure",
    levels: ["Tin Spoon", "Painted Minnow", "Prism Spinner", "Siren Glass"],
    prices: [0, 80, 220, 480],
    blurb: "Rare and epic fish take an interest.",
  },
  {
    id: "line", name: "Line", icon: "line",
    levels: ["Twine", "Braided Silk", "Steel Leader", "Dragon Thread"],
    prices: [0, 70, 190, 430],
    blurb: "Survives surges; tension drains faster.",
  },
];

// Which quarter of the day are we in? 0 dawn, 1 morning, 2 afternoon, 3 dusk.
export function dayQuarter(dayT) {
  return Math.min(3, Math.floor(dayT * 4));
}
export const QUARTER_NAMES = ["Dawn", "Morning", "Afternoon", "Dusk"];

// Odds weight for one species given spot, time, weather and gear.
export function speciesWeight(sp, spotId, dayT, weather, gear) {
  let w = sp.spots[spotId] ?? 0.2;
  w *= sp.time[dayQuarter(dayT)];
  if (sp.rarity >= 2) w *= weather.rare;
  if (sp.id === "marlin") w *= weather.id === "rain" ? 2.6 : weather.id === "overcast" ? 1.5 : 0.45;
  if (sp.rarity >= 2) w *= 1 + gear.lure * 0.55;
  if (sp.rarity >= 3) w *= 1 + gear.lure * 0.35;
  if (sp.rarity === 0) w *= Math.max(0.45, 1 - gear.lure * 0.18);
  return w;
}
