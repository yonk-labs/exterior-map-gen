// Building and ground templates. Edit these to restyle a town; names refer to folders in textures/.
// walls: [material, tint] pairs picked per building. roof: 'gable' (pitched) or 'flat'.
// House styles per era. roof: gable | hip | gambrel | mansard | flat | shed | butterfly | vault | dome
// max = tallest the style is drawn; taller buildings pick from styles that allow it. Unset fields come from the era.
const HOUSES = {
  castle: [
    { name: 'stone cottage', max: 2, roof: 'gable', roofs: [['slate', '#a8b0c0'], ['slate', '#c8c8c0']], pitch: 0.9, walls: [['rubble', '#ffffff'], ['stone', '#c8c4bc']] },
    { name: 'townhouse', max: 3, roof: 'gable', roofs: [['tile', '#c87860'], ['slate', '#8890a8']], pitch: 1, beams: true, dormers: true },
    { name: 'thatched hut', max: 1, roof: 'hip', roofs: [['thatch', '#d8c498']], pitch: 0.95 },
  ],
  japan: [
    { name: 'minka farmhouse', max: 1, roof: 'irimoya', pitch: 1.05, roofs: [['thatch', '#c8b088'], ['thatch', '#a89070']], walls: [['plaster', '#f0e4cc'], ['boards', '#b89068']] },
    { name: 'machiya townhouse', max: 3, roof: 'gable', pitch: 0.45, walls: [['boards', '#a87850'], ['boards', '#d0a880'], ['plaster', '#f4efe4']], porch: true },
    { name: 'samurai house', max: 2, roof: 'irimoya', pitch: 0.75, porch: true },
    { name: 'kura storehouse', max: 2, roof: 'gable', pitch: 0.55, walls: [['plaster', '#ffffff']], beams: false },
  ],
  west: [
    { name: 'false front', max: 2, roof: 'gable', pitch: 0.4, falseFront: true, porch: 'wide' },
    { name: 'log cabin', max: 1, roof: 'gable', pitch: 0.7, walls: [['timber', '#d8b090'], ['timber', '#b89878']], roofs: [['boards', '#a89078']], porch: true, shutters: null },
    { name: 'adobe', max: 2, roof: 'flat', walls: [['plaster', '#d89868'], ['plaster', '#e0b080']], trim: ['timber', '#8a6448'], vigas: true, shutters: ['#2f6a70', '#7a3a2c'] },
    { name: 'homestead', max: 2, roof: 'gambrel', pitch: 0.75, walls: [['boards', '#b05848'], ['planks', '#e8dcc0']], porch: true },
  ],
  medieval: [
    { name: 'thatched cottage', max: 1, roof: 'hip', roofs: [['thatch', '#e8d6a8'], ['thatch', '#cbb78c']], pitch: 0.95, walls: [['plaster', '#f1e3c2'], ['plaster', '#f5efe0']] },
    { name: 'timber house', max: 3, roof: 'gable', roofs: [['tile', '#ffffff'], ['thatch', '#d8c498']], pitch: 0.85, beams: true, dormers: true, walls: [['plaster', '#f1e3c2'], ['plaster', '#f5efe0'], ['plaster', '#e8d0b0']] },
    { name: 'stone house', max: 3, roof: 'gable', roofs: [['slate', '#c8c8c0'], ['tile', '#d8a890']], pitch: 0.7, walls: [['stone', '#ffffff'], ['rubble', '#ffffff'], ['ashlar', '#ffffff']], beams: false },
    { name: 'long barn', max: 2, roof: 'gambrel', roofs: [['thatch', '#c0a878'], ['boards', '#c8a080']], pitch: 0.9, walls: [['boards', '#c89870'], ['planks', '#b89068']], beams: false, shutters: null },
  ],
  victorian: [
    { name: 'brick terrace', max: 9, roof: 'gable', pitch: 0.5 },
    { name: 'gothic villa', max: 2, roof: 'gable', pitch: 1.05, roofs: [['slate', '#b9c2d0']], walls: [['redbrick', '#ffffff'], ['ashlar', '#ffffff']], dormers: true, porch: true },
    { name: 'mansard townhouse', max: 4, roof: 'mansard', walls: [['plaster', '#e8ddc4'], ['plaster', '#d4ddd8'], ['redbrick', '#ffffff']], dormers: true },
    { name: 'workers cottage', max: 2, roof: 'hip', pitch: 0.6, roofs: [['slate', '#ffffff'], ['tile', '#d8b0a0']], porch: true },
  ],
  modern: [
    { name: 'suburban', max: 2, roof: 'gable', pitch: 0.6, roofs: [['slate', '#8890a0'], ['tile', '#b07860'], ['slate', '#a09080']], walls: [['planks', '#f4f4ee'], ['planks', '#b8d0e0'], ['planks', '#e8d8a8']], porch: true, chimney: ['brick', '#a86050'], shutters: ['#3a4a5c', '#5a3030'] },
    { name: 'ranch', max: 1, roof: 'hip', pitch: 0.45, roofs: [['slate', '#807068'], ['tile', '#906858']], walls: [['redbrick', '#ffffff'], ['plaster', '#e8d8c0']], porch: true },
    { name: 'craftsman', max: 2, roof: 'gable', pitch: 0.42, roofs: [['slate', '#708070']], walls: [['planks', '#a8b890'], ['planks', '#c89878']], porch: true, dormers: true },
    { name: 'shed modern', max: 3, roof: 'shed', pitch: 0.28, roofs: [['corrugated', '#b0b8c0']], walls: [['plaster', '#f0f0ec'], ['boards', '#d0a880']] },
    { name: 'apartment', max: 99, roof: 'flat' },
  ],
  future: [
    { name: 'dome home', max: 2, roof: 'dome', roofs: [['composite', '#ffffff'], ['copper', '#ffffff'], ['greenwall', '#ffffff']], walls: [['composite', '#ffffff'], ['hex', '#ffffff']], trim: ['graphite', '#ffffff'], glow: ['#5ff0ff', '#c8ff70'] },
    { name: 'vault house', max: 4, roof: 'vault', pitch: 0.7, roofs: [['copper', '#ffffff'], ['graphite', '#c8ccd8']], walls: [['hex', '#ffffff'], ['ceramic', '#ffffff']], trim: ['graphite', '#ffffff'], glow: ['#ffb060'] },
    { name: 'wing house', max: 4, roof: 'butterfly', pitch: 0.4, roofs: [['solar', '#ffffff'], ['composite', '#ffffff']], walls: [['slats', '#ffffff'], ['composite', '#ffffff']], trim: ['graphite', '#ffffff'], glow: ['#ffd27a'] },
    { name: 'solar house', max: 5, roof: 'shed', pitch: 0.4, roofs: [['solar', '#ffffff']], walls: [['greenwall', '#ffffff'], ['slats', '#ffffff']], glow: ['#c8ff70'] },
    { name: 'tower', max: 99, roof: 'flat', walls: [['graphite', '#ffffff'], ['composite', '#ffffff'], ['copper', '#ffffff'], ['ceramic', '#ffffff'], ['greenwall', '#ffffff']], glass: ['#48d0e8', '#e8b870', '#90a0c0', '#70d8a8', '#c090d8'], glow: ['#5ff0ff', '#ff70d0', '#ffb060', '#c8ff70'] },
    { name: 'domed tower', max: 99, min: 5, roof: 'dome', walls: [['composite', '#ffffff'], ['copper', '#ffffff'], ['hex', '#ffffff']], glass: ['#e8b870', '#70d8a8'], glow: ['#ffb060', '#5ff0ff'] },
  ],
};
// Roofs for named buildings; anything not listed uses the era's roof.
const LANDMARK_ROOFS = {
  Keep: 'flat', Chapel: 'gable', Teahouse: 'irimoya', Pagoda: 'irimoya', Forge: 'gable', Castle: 'irimoya',
  Saloon: 'gable', Sheriff: 'gable', 'General Store': 'gable', Blacksmith: 'gambrel',
  Diner: 'shed', Church: 'gable', Garage: 'vault', Market: 'gable', 'City Hall': 'hip',
  Courthouse: 'hip', 'Gas Station': 'flat', Library: 'gable', Bank: 'hip', Barber: 'flat', 'Coffee Shop': 'gable', Grocery: 'vault', 'Video Rental': 'flat', Arcade: 'flat', Mall: 'flat', Cantina: 'dome', Fabricator: 'vault', Depot: 'butterfly', Council: 'dome',
};
const TEMPLATES = {
  castle: {
    walls: [['stone', '#ffffff'], ['plaster', '#e8dcc0'], ['rubble', '#ffffff'], ['ashlar', '#ffffff']],
    landmarkWall: ['stone', '#dcd4c4'],
    roof: 'gable', roofs: [['slate', '#8090b0'], ['slate', '#b8b8b0']], pitch: 0.9,
    shutters: ['#7a2c28', '#2c4466'], trim: ['timber', '#7a5a40'], chimney: ['stone', '#b8b0a0'],
    window: [0.55, 0.7], floor: 1.4,
    ground: { road: ['cobble', '#b8a890'], paved: ['cobble', '#ffffff'], path: ['dirt', '#d0bc98'] },
  },
  japan: {
    walls: [['plaster', '#f4efe4'], ['boards', '#b08058'], ['plaster', '#e8dcc4']],
    landmarkWall: ['plaster', '#f8f4ec'],
    roof: 'irimoya', roofs: [['tile', '#586070'], ['slate', '#788090'], ['tile', '#687078']], pitch: 0.7,
    beams: true, trim: ['timber', '#6a4634'], window: [0.85, 0.68], floor: 1.3, paper: '#f4e8c8',
    ground: { road: ['dirt', '#d8c8a8'], paved: ['paving', '#d8ccb0'], path: ['cobble', '#c8c4b8'] },
  },
  west: {
    walls: [['planks', '#d8b080'], ['planks', '#b87858'], ['boards', '#e0c8a0'], ['planks', '#c8d0c0']],
    landmarkWall: ['planks', '#c89870'],
    roof: 'gable', roofs: [['boards', '#907058'], ['corrugated', '#b89880']], pitch: 0.5,
    trim: ['planks', '#f0e4cc'], shutters: ['#3a5a48', '#7a3a2c'], chimney: ['brick', '#a86050'],
    window: [0.65, 0.75], floor: 1.35,
    ground: { road: ['dirt', '#d8a878'], paved: ['dirt', '#e8c090'], path: ['boards', '#c8a070'] },
  },
  medieval: {
    walls: [['plaster', '#f1e3c2'], ['plaster', '#e8d5b5'], ['plaster', '#f5efe0'], ['stone', '#ffffff']],
    landmarkWall: ['stone', '#ffffff'],
    roof: 'gable', roofs: [['thatch', '#e8d6a8'], ['thatch', '#cbb78c'], ['tile', '#ffffff']], pitch: 0.75,
    beams: true, shutters: ['#6b4226', '#4d5c38', '#7a3328'], trim: ['timber', '#8a6a4a'], chimney: ['stone', '#c9c0b0'],
    window: [0.7, 0.62], floor: 1.35,
    ground: { road: ['dirt', '#d8c4a0'], paved: ['cobble', '#ffffff'], path: ['dirt', '#e8d8b8'] },
  },
  victorian: {
    walls: [['brick', '#d9765c'], ['brick', '#b86a55'], ['redbrick', '#ffffff'], ['plaster', '#dfe3e0']],
    landmarkWall: ['redbrick', '#ffffff'],
    roof: 'gable', roofs: [['slate', '#ffffff'], ['slate', '#b9c2d0'], ['tile', '#d8b0a0']], pitch: 0.55,
    sills: ['stone', '#f2ead8'], shutters: ['#2f4a3c', '#3a3f55', '#5a2e2e'], trim: ['plaster', '#f4efe2'], chimney: ['brick', '#b86a55'],
    window: [0.62, 0.85], floor: 1.4, shopfronts: true,
    ground: { road: ['cobble', '#c8c4c0'], paved: ['paving', '#e8e2d8'], path: ['paving', '#d8d0c4'] },
  },
  modern: {
    walls: [['concrete', '#d8d4cc'], ['redbrick', '#ffffff'], ['plaster', '#e9e4da'], ['plaster', '#b9c8d4'], ['concrete', '#a8a8a8']],
    landmarkWall: ['redbrick', '#f0e0d8'],
    roof: 'flat', roofs: [['concrete', '#8a8a8a'], ['asphalt', '#9a9a9a']],
    trim: ['concrete', '#ececec'], window: [1.15, 0.75], floor: 1.3, shopfronts: true, glassTowers: true,
    ground: { road: ['asphalt', '#8c8e92'], paved: ['concrete', '#d0ccc4'], path: ['concrete', '#c4c0b8'] },
  },
  future: {
    walls: [['composite', '#ffffff'], ['graphite', '#ffffff'], ['ceramic', '#ffffff'], ['hex', '#ffffff'], ['slats', '#ffffff']],
    landmarkWall: ['composite', '#ffffff'],
    roof: 'flat', roofs: [['graphite', '#c0c4d0'], ['solar', '#ffffff'], ['greenwall', '#ffffff'], ['composite', '#d8dce0']],
    trim: ['metal', '#ffffff'], window: [1.5, 0.6], floor: 1.35, glassTowers: true, glow: '#5ff0ff', glass: '#48d0e8',
    ground: { road: ['asphalt', '#56657a'], paved: ['paving', '#b8d0e8'], path: ['concrete', '#c8e4e4'] },
  },
};
// The 1950s: pastel siding, chrome-era shopfronts and porches that wrap the whole front.
HOUSES.fifties = [
  { name: 'bungalow', max: 2, roof: 'gable', pitch: 0.55, porch: 'wide', roofs: [['slate', '#b06858'], ['tile', '#ffffff'], ['slate', '#809088']], walls: [['planks', '#bfe6da'], ['planks', '#f6d6d0'], ['planks', '#f4ecb8']] },
  { name: 'ranch', max: 1, roof: 'hip', pitch: 0.4, porch: 'wide', roofs: [['slate', '#806860']], walls: [['redbrick', '#ffffff'], ['planks', '#cfe0f0']] },
  { name: 'cape cod', max: 2, roof: 'gable', pitch: 0.85, dormers: true, roofs: [['slate', '#788090']], walls: [['planks', '#f8f6ee']] },
  { name: 'walk-up', max: 99, roof: 'flat', walls: [['redbrick', '#ffffff'], ['plaster', '#f2e0c0']] },
];
TEMPLATES.fifties = {
  ...TEMPLATES.modern,
  walls: [['redbrick', '#ffffff'], ['plaster', '#f2e0c0'], ['planks', '#cfe8e0']], landmarkWall: ['plaster', '#f4ead4'],
  trim: ['plaster', '#ffffff'], shutters: ['#2f6b6b', '#b0413a'], shopfronts: true, window: [0.75, 0.65],
};
// The 1990s: beige siding, strip-mall concrete and mirrored glass.
HOUSES.nineties = [
  { name: 'colonial', max: 3, roof: 'gable', pitch: 0.6, roofs: [['slate', '#787480']], walls: [['planks', '#e8dcc0'], ['planks', '#c8ccd0'], ['redbrick', '#e8c0b0']] },
  { name: 'split level', max: 2, roof: 'shed', pitch: 0.3, roofs: [['slate', '#685850']], walls: [['planks', '#d8c4a0'], ['slats', '#ffffff']] },
  { name: 'townhome', max: 3, roof: 'hip', pitch: 0.5, roofs: [['slate', '#806860']], walls: [['plaster', '#d8b8a0'], ['plaster', '#b8c4b0']] },
  { name: 'office block', max: 99, roof: 'flat', walls: [['concrete', '#e0d8c8'], ['ashlar', '#ffffff'], ['plaster', '#c8d0d0']] },
];
TEMPLATES.nineties = {
  ...TEMPLATES.modern,
  walls: [['concrete', '#e0d8c8'], ['plaster', '#d8c4b0'], ['redbrick', '#e8c0b0']], landmarkWall: ['concrete', '#ece4d4'],
  trim: ['plaster', '#d8e0e0'], shopfronts: true, window: [1.05, 0.7], glassTowers: true, glass: ['#5a8a9a', '#8a7a58', '#506878'],
};
// Main Street uses inked materials over 1950s house shapes, with taller shop windows.
const white = m => [m, '#ffffff'];
TEMPLATES.mainstreet = {
  ...TEMPLATES.fifties, floor: 1.65, glassTowers: false,
  landmarkWall: white('c_redbrick'), trim: ['paint', '#ffdfaa'],
  cottage: { max: 1, roof: 'gable', pitch: 0.58, roofs: [white('c_slate'), white('c_shingle')],
    chimney: white('c_redbrick'), trim: ['paint', '#fff2d1'] },
  storefront: {
    drivein: { outdoor: true },
    gas: { max: 1, landmarkWall: ['paint', '#fff2d1'] },
    school: { clearRoof: true, landmarkWall: white('c_redbrick') },
    fair: { outdoor: true },
    cinema: { landmarkWall: white('c_ochre'), trim: ['paint', '#b63225'] },
    portico: { roof: 'hip', pitch: 0.38, landmarkWall: white('c_limestone'), roofs: [white('c_slate')] },
    service: { roof: 'vault', landmarkWall: white('c_bluebrick'), roofs: [white('c_steel')] },
    neon: { landmarkWall: white('c_limestone'), trim: ['paint', '#278880'] },
    deco: { landmarkWall: white('c_ochre') },
    awning: { landmarkWall: white('c_redbrick') },
  },
  roofs: [['c_tar', '#e5baa1'], ['c_tar', '#96b3ad']],
  ground: { road: ['c_asphalt', '#eabda5'], paved: ['c_pave', '#ebd0b3'], path: ['c_pave', '#f6dfbb'] },
};
// Comic: a 1970s city in ink and flat colour. Its textures (c_*) are drawn tiles.
HOUSES.comic = [
  { name: 'tenement', max: 99, roof: 'flat', walls: ['c_redbrick', 'c_ochre', 'c_bluebrick'].map(white) },
  { name: 'brownstone', max: 4, roof: 'flat', walls: [['c_redbrick', '#d8a898'], white('c_limestone')] },
  { name: 'row house', max: 2, roof: 'gable', pitch: 0.7, roofs: ['c_shingle', 'c_steel'].map(white), walls: ['c_ochre', 'c_limestone', 'c_bluebrick'].map(white) },
  { name: 'corner shop', max: 2, roof: 'flat', walls: ['c_limestone', 'c_redbrick'].map(white) },
];
TEMPLATES.comic = {
  ...TEMPLATES.modern,
  walls: ['c_redbrick', 'c_ochre', 'c_bluebrick', 'c_limestone'].map(white), landmarkWall: white('c_redbrick'),
  roof: 'flat', roofs: [white('c_tar'), white('c_steel'), ['c_tar', '#e8d0b8']],
  trim: ['paint', '#f4e8cc'], shutters: ['#c8342c', '#2f6f6a', '#e0a82c'], shopfronts: true, glassTowers: false,
  window: [0.75, 0.7], glass: ['#8fd0e0', '#f6d878'], waterTowers: 0.5,
  ground: { road: white('c_asphalt'), paved: white('c_pave'), path: ['c_pave', '#e8d4b8'] },
};
// Renaissance: villages around 1600. Limewash and bare fieldstone, oak left to go grey, old straw, one slate church and one tiled manor.
// `period` adds what period.js draws: thick thatch, framing, sheds. `landmarks` are styles by name.
HOUSES.renaissance = [
  { name: 'framed cottage', max: 1, roof: 'gable', pitch: 1.12, shed: true },
  { name: 'fieldstone cottage', max: 1, roof: 'gable', pitch: 1.05, shed: true, gable: 'boards', walls: [['rubble', '#ffffff'], ['rubble', '#e4e8f0']], beams: false },
  { name: 'limewashed longhouse', max: 1, roof: 'gable', pitch: 1, shed: true, walls: [['plaster', '#e9dfc8'], ['plaster', '#ddd0b2']], beams: false },
  { name: 'framed town house', max: 99, roof: 'gable', pitch: 1.1, roofs: [['tile', '#c0c4b8'], ['slate', '#c8c8c0']], dormers: true, min: 2 },
];
// The timber texture is dark orange, so this tint goes above 1 to make it oak gone grey. It has no seams, unlike planks, and suits a single beam.
const GREY_OAK = { isColor: true, r: 2, g: 4, b: 11 };
TEMPLATES.renaissance = {
  period: true, mud: true,
  walls: [['plaster', '#e6d9bc'], ['plaster', '#dccba6'], ['plaster', '#ebe2cf']], landmarkWall: ['plaster', '#e6d9bc'],
  roof: 'gable', roofs: [['thatch', '#b5a27c'], ['thatch', '#a39272'], ['thatch', '#c0ab80']], pitch: 1.1,
  beams: true, shutters: ['#a8a0b0', '#8c9488'], trim: ['timber', GREY_OAK], leaf: ['planks', '#96909c'], ridge: ['stone', '#c8ccd0'], chimney: ['rubble', '#ffffff'],
  window: [0.52, 0.5], floor: 1.42, signOut: 0.5,
  landmarks: {
    Alehouse: { roof: 'gable', pitch: 1.1, shed: true },
    Church: { roof: 'gable', pitch: 1.15, church: true, beams: false, landmarkWall: ['rubble', '#ffffff'], roofs: [['slate', '#d0d4d4']], chimney: null, window: [0.34, 1.15], floor: 2.3, trim: ['stone', '#d8d4c8'] },
    Smithy: { roof: 'gable', pitch: 1, beams: false, gable: 'boards', landmarkWall: ['rubble', '#f0f0f0'] },
    'Tithe Barn': { roof: 'gable', pitch: 1.2, beams: false, gable: 'boards', landmarkWall: ['planks', '#9ea0c0'], chimney: null, floor: 1.6, window: [0.3, 0.3] },
    'Manor House': { roof: 'gable', pitch: 1.05, roofs: [['tile', '#c0c8bc']], dormers: true, chimney: ['brick', '#b07a66'], window: [0.66, 0.66] },
  },
  ground: { road: ['dirt', '#b8986e'], paved: ['cobble', '#d8d0c0'], path: ['dirt', '#c0a680'] },
};
// Country: the village two and three centuries later. Flaking plaster over fieldstone with dressed corners, slate and orange tile, brick
// stacks with pots, tin on the sheds. quoins, peel, lucarnes (dormers with a gable), stacks, tin, pales and windlass are drawn by period.js.
// The textures are dark or warm, so these pull them to pale limestone, greyer fieldstone and brown-orange brick.
const LIMESTONE = { isColor: true, r: 1.85, g: 1.85, b: 1.75 }, STOCK_BRICK = { isColor: true, r: 0.9, g: 1.3, b: 1.4 }, OLD_TILE = { isColor: true, r: 0.85, g: 1, b: 0.85 }, DARK_TILE = { isColor: true, r: 0.62, g: 0.8, b: 0.72 };
const BLUE_SLATE = { isColor: true, r: 1.05, g: 1.2, b: 1.45 }, OLD_SLATE = { isColor: true, r: 1.2, g: 1.2, b: 1.25 };
const STRAW_ROOFS = TEMPLATES.renaissance.roofs, FIELDSTONE = [['rubble', { isColor: true, r: 1.1, g: 1.35, b: 1.8 }], ['rubble', { isColor: true, r: 0.9, g: 1.1, b: 1.4 }]];
HOUSES.country = [
  { name: 'plastered cottage', max: 1, roof: 'gable', pitch: 0.98, shed: true, lucarnes: true },
  { name: 'tiled cottage', max: 1, roof: 'gable', pitch: 0.85, shed: true, roofs: [['tile', OLD_TILE], ['tile', DARK_TILE]] },
  { name: 'thatched cottage', max: 1, roof: 'gable', pitch: 1.05, shed: true, roofs: STRAW_ROOFS },
  { name: 'stone house', max: 99, roof: 'gable', pitch: 0.9, walls: FIELDSTONE, shed: true },
  { name: 'plastered house', max: 99, min: 2, roof: 'gable', pitch: 0.85, roofs: [['slate', BLUE_SLATE], ['tile', OLD_TILE]], lucarnes: true },
];
TEMPLATES.country = {
  period: true, mud: true, quoins: ['ashlar', LIMESTONE], peel: true, gable: 'plain', tin: ['#c08a68', '#a8a09a', '#b0745a'], pales: true, windlass: true,
  walls: [['plaster', '#f0deb8'], ['plaster', '#e6cf9e'], ['plaster', '#dccfb8']], landmarkWall: ['plaster', '#efdfbc'],
  roof: 'gable', roofs: [['slate', BLUE_SLATE], ['slate', OLD_SLATE]], pitch: 0.95, ridge: ['tile', OLD_TILE],
  shutters: ['#8c7c70', '#6f8078', '#9a8a78'], trim: ['paint', '#a89e86'], sills: ['ashlar', LIMESTONE], rail: ['timber', GREY_OAK], leaf: ['planks', '#8a7468'], stacks: [['redbrick', STOCK_BRICK], ['redbrick', STOCK_BRICK], ['ashlar', LIMESTONE]],
  window: [0.56, 0.68], floor: 1.5, signOut: 0.42,
  landmarks: {
    Inn: { roof: 'gable', pitch: 0.9, lucarnes: true },
    Church: { roof: 'gable', pitch: 1.1, church: 'tower', stacks: null, signOut: 0.5, window: [0.36, 1.25], floor: 2.3 },
    Smithy: { roof: 'gable', pitch: 0.85, landmarkWall: FIELDSTONE[0], roofs: [['tile', DARK_TILE]] },
    'Hay Barn': { roof: 'gable', pitch: 1, landmarkWall: ['planks', '#9a9ab4'], quoins: null, sills: null, stacks: null, roofs: STRAW_ROOFS, trim: ['timber', GREY_OAK], window: [0.3, 0.3], floor: 1.7, shed: true },
    Bakery: { roof: 'gable', pitch: 0.9, landmarkWall: FIELDSTONE[0], shed: true },
  },
  ground: { road: ['dirt', '#b0967a'], paved: ['cobble', '#d0ccc4'], path: ['dirt', '#b8a088'] },
};
// American: log and clapboard in the woods. Split shingles and patched tin, false fronts, deep porches, brick or fieldstone chimneys.
// logs, facade (a false front), veranda, rails, pump and pines belong to it. Roofs of boards get shingles, corrugated ones patches.
const SHAKES = [[2, 3.5, 7.5], [1.6, 2.9, 6.5], [2.5, 4.5, 10.5], [1.4, 2.4, 5]].map(([r, g, b]) => ({ isColor: true, r, g, b }));
const LOGS = [[2.5, 3.9, 8.4], [2.1, 3.2, 6.6], [2.9, 4.7, 10.5]].map(([r, g, b]) => ({ isColor: true, r, g, b }));
const [BARE_BOARD, CREAM_BOARD, GREY_BOARD, RED_BOARD] = [[0.68, 0.68, 0.98], [1.04, 1.09, 1.55], [0.8, 0.86, 1.35], [0.5, 0.27, 0.34]].map(([r, g, b]) => ['planks', { isColor: true, r, g, b }]);
const SHINGLED = [['boards', { isColor: true, r: 1.7, g: 1.8, b: 1.9 }]], TINNED = [['corrugated', '#8c8078']], CHINKED = ['plaster', '#a89a84'];
HOUSES.american = [
  { name: 'log cabin', max: 1, roof: 'gable', pitch: 0.85, logs: LOGS, walls: [CHINKED], chimney: ['rubble', FIELDSTONE[0][1]], shutters: null, veranda: true, shed: true },
  { name: 'clapboard cottage', max: 1, roof: 'gable', pitch: 0.8, veranda: 'wide', shed: true },
  { name: 'tin-roofed cottage', max: 1, roof: 'gable', pitch: 0.6, roofs: TINNED, veranda: 'wide', shed: true },
  { name: 'frame farmhouse', max: 99, min: 2, roof: 'gable', pitch: 0.8, walls: [CREAM_BOARD, RED_BOARD, GREY_BOARD], veranda: 'wide' },
  { name: 'shop with rooms above', max: 99, min: 2, roof: 'gable', pitch: 0.6, roofs: TINNED, facade: true, veranda: 'wide' },
];
TEMPLATES.american = {
  period: true, mud: true, gable: 'plain', tin: [[0.6, 0.56, 0.51], [0.66, 0.27, 0.14], [0.44, 0.2, 0.12], [0.72, 0.68, 0.62], [0.56, 0.33, 0.2]].map(([r, g, b]) => ({ isColor: true, r, g, b })), rails: true, pump: true, pines: true, lift: 2.8,
  walls: [BARE_BOARD, CREAM_BOARD, GREY_BOARD], landmarkWall: BARE_BOARD,
  roof: 'gable', roofs: SHINGLED, pitch: 0.8, ridge: ['timber', SHAKES[1]],
  shutters: ['#5f6f62', '#7c6c60'], trim: ['paint', '#a49a84'], rail: ['timber', GREY_OAK], leaf: ['planks', '#7c6a62'], chimney: ['redbrick', STOCK_BRICK],
  window: [0.5, 0.74], floor: 1.64, signOut: 0.42,
  landmarks: {
    'General Store': { roof: 'gable', pitch: 0.7, facade: true, veranda: 'wide', landmarkWall: CREAM_BOARD },
    Church: { roof: 'gable', pitch: 1.05, church: 'chapel', chimney: null, landmarkWall: CREAM_BOARD, window: [0.36, 1.15], floor: 2.1 },
    Blacksmith: { roof: 'gable', pitch: 0.75, logs: LOGS, landmarkWall: CHINKED, chimney: ['rubble', FIELDSTONE[0][1]] },
    'Feed Store': { roof: 'gable', pitch: 0.55, roofs: TINNED, facade: true, veranda: 'wide', shed: true },
    'Post Office': { roof: 'gable', pitch: 0.6, roofs: TINNED, facade: true, veranda: 'wide', landmarkWall: GREY_BOARD },
  },
  ground: { road: ['dirt', '#b8986e'], paved: ['dirt', '#b8986e'], path: ['dirt', '#c0a680'] },
};
// Colonial New York. jetty (upper floors that stand out), awning, attic (a window in the gable), rear (the chimney at the back when a gable
// faces the street), cobbles, boardwalk and quay (its own buildings in a harbor) belong to it.
const OLD_BRICK = { isColor: true, r: 0.98, g: 1.3, b: 1.2 }, ROSE_BRICK = { isColor: true, r: 1.16, g: 1.6, b: 1.5 };
const [TAN_BOARD, OCHRE_BOARD] = [[0.78, 0.7, 0.82], [1.06, 0.92, 0.9]].map(([r, g, b]) => ['planks', { isColor: true, r, g, b }]);
const BRICKS = [['redbrick', OLD_BRICK], ['redbrick', ROSE_BRICK]], SASH = ['paint', '#cfc5ac'], SILLS = ['ashlar', LIMESTONE];
HOUSES.colonial = [
  { name: 'framed house with an overhang', max: 99, min: 2, roof: 'gable', pitch: 1.05, jetty: true, beams: true, trim: ['timber', GREY_OAK], walls: [['plaster', '#eadfc6'], ['plaster', '#dccdae']] },
  { name: 'clapboard house with an overhang', max: 99, min: 2, roof: 'gable', pitch: 0.9, jetty: true, walls: [BARE_BOARD, TAN_BOARD] },
  { name: 'brick house', max: 99, min: 2, roof: 'gable', pitch: 0.9, walls: BRICKS, sills: SILLS, lucarnes: true, roofs: [['slate', OLD_SLATE], ['slate', BLUE_SLATE]], shutters: ['#4c6a52', '#4a5c6a'] },
  { name: 'brick shop with an awning', max: 99, min: 2, roof: 'gable', pitch: 0.95, walls: BRICKS, sills: SILLS, awning: true },
  { name: 'painted clapboard house', max: 99, min: 2, roof: 'gable', pitch: 0.95, walls: [OCHRE_BOARD, GREY_BOARD, TAN_BOARD], lucarnes: true, shutters: ['#4c6a52', '#6a5040'] },
];
TEMPLATES.colonial = {
  period: true, mud: true, cobbles: { isColor: true, r: 1.15, g: 0.98, b: 0.8 }, boardwalk: true, gable: 'plain', attic: true, rear: true, pales: true, pump: true, quay: true, lift: 2.4,
  walls: BRICKS, landmarkWall: BRICKS[0],
  roof: 'gable', roofs: SHINGLED, pitch: 0.95, ridge: ['timber', SHAKES[1]],
  shutters: null, trim: SASH, rail: ['timber', GREY_OAK], leaf: ['planks', '#7a6250'], stacks: [['redbrick', OLD_BRICK], ['redbrick', STOCK_BRICK]],
  window: [0.52, 0.78], floor: 1.62, signOut: 0.36,
  landmarks: {
    Tavern: { roof: 'gable', pitch: 1.1, jetty: true, beams: true, trim: ['timber', GREY_OAK], landmarkWall: ['plaster', '#eadfc6'] },
    Church: { roof: 'gable', pitch: 1, church: 'steeple', stacks: null, attic: false, landmarkWall: ['paint', '#d9d4c6'], trim: ['paint', '#ece7da'], roofs: [['slate', OLD_SLATE]], window: [0.4, 1.3], floor: 2.3 },
    Cooper: { roof: 'gable', pitch: 0.9, awning: true, sills: SILLS },
    'Dry Goods': { roof: 'gable', pitch: 0.9, awning: true, landmarkWall: TAN_BOARD },
    'Ship Chandler': { roof: 'gable', pitch: 0.95, sills: SILLS, lucarnes: true, roofs: [['slate', OLD_SLATE]], shutters: ['#4c6a52'], landmarkWall: ['redbrick', ROSE_BRICK] },
    Warehouse: { roof: 'gable', pitch: 0.95, sills: SILLS, stacks: null, hoist: true },
    Customs: { roof: 'gable', pitch: 0.8, sills: SILLS, lucarnes: true, roofs: [['slate', BLUE_SLATE]], landmarkWall: ['redbrick', ROSE_BRICK] },
    'Harbor office': { roof: 'gable', pitch: 0.8, lucarnes: true, landmarkWall: OCHRE_BOARD },
    Sailmaker: { roof: 'gable', pitch: 0.8, landmarkWall: BARE_BOARD, hoist: true },
  },
  ground: { road: ['cobble', '#b8ac9c'], paved: ['cobble', '#c4b8a8'], path: ['planks', '#9c8c84'] },
};
// New York around 1900. tenement: flat-roofed houses side by side, whose street fronts and roofs are drawn in period.js. cornices and paintwork (of a shop)
// are lists to pick from, arched windows are round at the top, belts are bands of stone between the floors. gaslight and hoarding (board fences) are for the streets.
const BROWNSTONE = { isColor: true, r: 1.5, g: 1.12, b: 0.98 }, RED_BRICK = { isColor: true, r: 0.78, g: 0.43, b: 0.48 }, SOOT_BRICK = { isColor: true, r: 0.66, g: 0.4, b: 0.46 }, WARM_BRICK = { isColor: true, r: 0.94, g: 0.57, b: 0.62 }, BUFF_BRICK = { isColor: true, r: 1, g: 1.06, b: 1.2 }, GREY_STONE = { isColor: true, r: 1.5, g: 1.5, b: 1.5 };
const SHOP_PAINT = ['#2f4438', '#4a2c24', '#5a3a28', '#26343c', '#6a2e26'];
HOUSES.newyork = [
  { name: 'brick tenement', max: 30, roof: 'flat', walls: [['brick', RED_BRICK], ['brick', SOOT_BRICK]], sills: ['ashlar', LIMESTONE] },
  { name: 'red tenement with brownstone trim', max: 30, roof: 'flat', walls: [['brick', WARM_BRICK], ['brick', RED_BRICK]], sills: ['ashlar', BROWNSTONE], belts: true },
  { name: 'buff tenement with round windows', max: 30, roof: 'flat', walls: [['brick', BUFF_BRICK]], sills: ['ashlar', LIMESTONE], arched: true, belts: true },
  { name: 'brownstone front', max: 30, roof: 'flat', walls: [['ashlar', BROWNSTONE]], sills: ['ashlar', BROWNSTONE], belts: true },
  { name: 'grey stone front', max: 30, roof: 'flat', walls: [['ashlar', GREY_STONE]], sills: ['ashlar', LIMESTONE] },
];
TEMPLATES.newyork = {
  period: true, tenement: true, clearRoof: true, gaslight: true, hoarding: true, lift: 1.4,
  walls: [['brick', RED_BRICK]], landmarkWall: ['brick', RED_BRICK],
  roof: 'flat', roofs: [['asphalt', '#8c8680'], ['asphalt', '#a09488']],
  cornices: ['#3c4c42', '#4e3c32', '#5c5a54', '#6a4436', '#8a7c64'], paintwork: SHOP_PAINT,
  shutters: null, trim: ['paint', '#4a463c'], sills: ['ashlar', LIMESTONE], rail: ['timber', GREY_OAK], leaf: ['planks', '#6a4a3c'],
  window: [0.5, 0.9], floor: 1.6,
  landmarks: {
    Saloon: { roof: 'flat', paintwork: ['#5a3424'], arched: true, sills: ['ashlar', BROWNSTONE] },
    Delicatessen: { roof: 'flat', paintwork: ['#6a2e26'] },
    Tailor: { roof: 'flat', paintwork: ['#2f4438'], landmarkWall: ['brick', WARM_BRICK], belts: true, sills: ['ashlar', BROWNSTONE] },
    'Dry Goods': { roof: 'flat', paintwork: ['#4c4a3c'], landmarkWall: ['ashlar', GREY_STONE] },
    Pharmacy: { roof: 'flat', paintwork: ['#24463c'], landmarkWall: ['brick', BUFF_BRICK], arched: true, belts: true },
    Church: { tenement: false, roof: 'gable', pitch: 1.1, landmarkWall: ['ashlar', BROWNSTONE], roofs: [['slate', OLD_SLATE]], window: [0.5, 1.2], floor: 1.8, max: 2 },
    Cathedral: { tenement: false, roof: 'gable', pitch: 1.1, landmarkWall: ['ashlar', GREY_STONE], roofs: [['slate', BLUE_SLATE]], window: [0.5, 1.2], floor: 1.8 },
    Courthouse: { tenement: false, roof: 'flat', landmarkWall: ['ashlar', LIMESTONE], trim: ['ashlar', LIMESTONE] },
    Police: { tenement: false, roof: 'flat', landmarkWall: ['brick', BUFF_BRICK], trim: ['ashlar', LIMESTONE] },
    'Fire Station': { tenement: false, roof: 'flat', landmarkWall: ['brick', WARM_BRICK], trim: ['ashlar', LIMESTONE] },
  },
  ground: { road: ['cobble', '#b4a594'], paved: ['paving', '#cfc4b4'], path: ['paving', '#c0b4a4'] },
};
// Share of buildings that carry an advertising wrap.
const ADS = { fifties: 0.18, nineties: 0.35, comic: 0.25, toon: 0.2, cel: 0.25 };
const AWNINGS = ['#a83c32', '#2f6b4f', '#2d4f86', '#c58a2a', '#6a3f72'];

// The comic versions of these eras are built the same. Only their tiles are drawn: SWAPS in view3d.js.
for (const era of Object.keys(TEMPLATES)) if (TEMPLATES[era].period) [TEMPLATES['comic' + era], HOUSES['comic' + era]] = [TEMPLATES[era], HOUSES[era]];
