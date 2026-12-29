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
// Share of buildings that carry an advertising wrap.
const ADS = { fifties: 0.18, nineties: 0.35, comic: 0.25, toon: 0.2, cel: 0.25 };
const AWNINGS = ['#a83c32', '#2f6b4f', '#2d4f86', '#c58a2a', '#6a3f72'];
