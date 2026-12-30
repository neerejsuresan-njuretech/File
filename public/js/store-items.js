// What the shop sells for real money. The server reads this same list, so a price is changed here and nowhere else.
// rs: price in real rupees. lv: the level at which the same thing is free. cost: what it costs in game money instead. cash: game money in a pack.
// Nothing here is needed to play, everything can be earned, and game money can never be staked or turned back into real money.
export const ITEMS = {
  cash1: { kind: 'cash', name: 'Pocket money', rs: 10, cash: 10000 },
  cash2: { kind: 'cash', name: 'Cash envelope', rs: 49, cash: 60000 },
  cash3: { kind: 'cash', name: 'Cash bag', rs: 99, cash: 140000 },
  cash4: { kind: 'cash', name: 'Cash trunk', rs: 249, cash: 400000 },
  cash5: { kind: 'cash', name: 'Bank vault', rs: 499, cash: 900000 },
  bike: { kind: 'car', name: 'Adventure bike', rs: 49, cost: 48000, about: 'Light, quick and good on hill roads' },
  auto: { kind: 'car', name: 'Auto-rickshaw', rs: 79, cost: 90000, about: 'Your own auto' },
  van: { kind: 'car', name: 'Van', rs: 129, cost: 180000, about: 'Small carrier' },
  saloon: { kind: 'car', name: 'Hatchback', rs: 149, cost: 220000, about: 'A family car that grips well' },
  danfo: { kind: 'car', name: 'Traveller', rs: 199, cost: 300000, about: 'Twelve seats' },
  suv: { kind: 'car', name: 'SUV', rs: 249, cost: 450000, about: 'The fastest of them all' },
  jeep: { kind: 'car', name: 'Jeep', rs: 179, cost: 320000, about: 'Upright, tough, good on mud' },
  truck: { kind: 'car', name: 'Painted lorry', rs: 249, cost: 600000, about: 'Hand-painted panels and a crown of lamps' },
  coach: { kind: 'car', name: 'Tourist coach', rs: 399, cost: 1200000, about: 'Full livery, neon lines and roof lamps' },
  bus: { kind: 'car', name: 'Bus', rs: 299, cost: 900000, about: 'A whole bus of your own' },
  eagle: { kind: 'power', name: 'Eagle Eye', rs: 29, lv: 5, about: 'See lost postcards from far away' },
  run: { kind: 'power', name: 'Monsoon Run', rs: 49, lv: 8, about: 'Run twice as fast' },
  jump: { kind: 'power', name: 'Kalari Leap', rs: 49, lv: 12, about: 'Jump over a compound wall' },
  tank: { kind: 'power', name: 'Full Tank', rs: 49, lv: 14, about: 'Your vehicle never runs dry' },
  plate: { kind: 'power', name: 'Full Plate', rs: 59, lv: 16, about: 'Never hungry, never tired' },
  steel: { kind: 'power', name: 'Steel Body', rs: 59, lv: 18, about: 'Your vehicle takes no dents and no fire' },
  glide: { kind: 'power', name: 'Kite Glide', rs: 79, lv: 22, about: 'Hold jump in the air to float down' },
  nitro: { kind: 'power', name: 'Nitro', rs: 79, lv: 26, about: 'Every vehicle you drive is much quicker' },
  gold: { kind: 'outfit', name: 'Kasavu Gold', rs: 49, lv: 6, about: 'Your clothes in woven gold', c: '#e8b93c' },
  neon: { kind: 'outfit', name: 'Monsoon Neon', rs: 49, lv: 10, about: 'Dark cloth with running lines of light', c: '#19e3d2' },
  ember: { kind: 'outfit', name: 'Ember', rs: 49, lv: 15, about: 'Coal black, glowing in the cracks', c: '#ff6a1f' },
  chrome: { kind: 'outfit', name: 'Mirror Suit', rs: 59, lv: 20, about: 'Clothes that reflect the street', c: '#cfd8e0' },
  royal: { kind: 'ride', name: 'Royal Gold', rs: 49, lv: 9, about: 'Gold paint and a warm light underneath', c: '#e0a526' },
  night: { kind: 'ride', name: 'Night Neon', rs: 49, lv: 13, about: 'Black paint and a blue light underneath', c: '#23c8ff' },
  shift: { kind: 'ride', name: 'Colour Shift', rs: 59, lv: 24, about: 'Paint that slowly changes colour', c: '#c04cff' },
  pface: { kind: 'style', name: 'Face and hair pack', rs: 49, about: 'Every face, hair style, hair and eye colour, beard and lip colour' },
  pcloth: { kind: 'style', name: 'Fashion pack', rs: 79, about: 'Every outfit, cloth colour and print' },
  pwear: { kind: 'style', name: 'Accessories pack', rs: 79, about: 'Every hat, glasses, jewellery, watch and bag' },
  all: { kind: 'set', name: 'Everything', rs: 999, about: 'All vehicles, powers, skins and style packs. Game cash is not part of it' }
};
export const LIMIT = 2000; // the most real rupees one account can spend in 30 days
export const OUTFITS = ['', 'gold', 'neon', 'ember', 'chrome'], RIDES = ['', 'royal', 'night', 'shift'];
