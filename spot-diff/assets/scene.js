// Scenes for Spot the Difference, laid out from a seed so every player gets the same pair. A scene is 240x180 units:
// things in the air (or on a wall), a back row, a middle row and a front row. Some objects carry a difference that
// only shows on the right picture. The drawing itself is in art.js; this file never needs a canvas.
(function () {
  const ART = window.SpotArt;
  const { W, H, SHELVES } = ART;
  const V = 4; // scene version: v1-v3 were the pixel scenes

  // ---------------------------------------------------------------- colours
  const c = { red: '#e8604f', org: '#ffa04a', yel: '#ffd15a', grn: '#5cb565', teal: '#2f9d8f', blu: '#4a8fe0', pur: '#9a78ea', pnk: '#ff8fb1', wht: '#fbf7ee', gry: '#98a4bd', brn: '#a8714a', crm: '#fff0d2', sky: '#a9d8f2', lim: '#b5d65a' };
  const list = s => s.split(' ').map(k => c[k]);
  // what A and B may be; a colour difference picks another one that is easy to tell apart
  const COL = {
    house: ['crm sky pnk lim org', 'red blu pur teal'], tree: ['grn org yel teal'], pine: ['teal grn'], bush: ['grn yel teal'], flower: ['pnk pur wht red yel'],
    mushroom: ['red blu org pur'], cat: ['org gry wht brn'], car: ['yel red blu grn wht'], fence: ['crm brn gry'], dog: ['brn wht yel gry'],
    balloon: ['red pur blu grn', 'yel wht'], kite: ['red blu grn pur', 'yel wht'], oldhouse: ['yel org crm', 'red teal pur'], lantern: ['red yel blu grn pur'],
    cyclo: ['red blu grn yel'], pot: ['yel pnk wht red', 'blu brn teal'], fish: ['org yel red pur', 'wht blu'], jelly: ['pnk pur yel lim'], turtle: ['grn org pur'],
    coral: ['red pur org yel pnk'], weed: ['teal lim red'], chest: ['brn pur teal'], star: ['org red yel pur'], crab: ['red org blu'], shell: ['pnk sky yel pur'],
    barn: ['red teal org blu', 'wht brn'], hay: ['yel org'], windmill: ['wht org sky', 'red blu grn'], scarecrow: ['blu red grn', 'yel pur'], snowpine: ['teal grn pur'],
    mai: ['yel pnk wht'], banhchung: ['grn teal', 'yel wht red'], lixi: ['red org grn'], phao: ['red pnk org'], firework: ['yel pnk sky lim org'], lamp: ['gry teal brn'],
    bench: ['brn red blu grn'], flagpole: ['red blu grn yel', 'wht yel'], building: ['blu pur gry teal red'], tower: ['blu pur gry teal red', 'yel wht red'],
    sign: ['brn blu red grn'], stall: ['red blu grn pur', 'wht yel'], cone: ['org yel blu'], barrel: ['brn teal red'], crate: ['yel brn sky'],
    train: ['red blu grn wht', 'yel pur'], stands: ['gry blu red', 'pur org'], ctower: ['wht org gry', 'red blu grn'], terminal: ['wht gry yel', 'blu red grn'],
    windsock: ['org red blu'], containers: ['red blu grn yel', 'org sky pur lim'], lighthouse: ['red blu grn'], lounger: ['wht yel sky', 'red blu grn'],
    chalet: ['brn org yel', 'red blu teal'], stilt: ['brn yel org', 'yel grn red'], bamboo: ['grn lim teal yel'], deadtree: ['brn gry pur'], dome: ['gry wht org'],
    moonflag: ['red blu grn', 'yel wht'], fridge: ['wht sky red lim', 'blu yel'], stove: ['wht red yel sky'], cupboard: ['yel sky lim org', 'red blu pur'],
    wardrobe: ['brn wht pur', 'yel sky pnk lim'], desk: ['brn wht org', 'red yel blu'], shelf: ['red grn blu', 'org pur teal'], poster: ['wht yel pnk', 'blu red grn pur'],
    rack: ['gry red blu', 'pnk sky pur'], saleflag: ['red blu grn', 'yel wht'], pillow: ['pnk sky yel lim', 'wht red'], kelp: ['teal lim org'],
  };
  Object.keys(COL).forEach(k => (COL[k] = { A: list(COL[k][0]), ...(COL[k][1] && { B: list(COL[k][1]) }) }));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const far = (a, b) => {
    const [x, y] = [rgb(a), rgb(b)];
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) >= 95;
  };
  // painters that look clearly different in a mirror (pack sprites are measured by tools/build-pack.js)
  const FLIP = new Set(['cat', 'car', 'dog', 'fish', 'turtle', 'sign', 'flagpole', 'windsock', 'lounger', 'cyclo', 'desk', 'moonflag', 'shelf', 'train']);
  // never a difference: too thin or too much like the backdrop
  const NO_DIFF = new Set(['bird']);
  const GONE_ONLY = new Set(['cloud', 'sun', 'moon']);

  // ---------------------------------------------------------------- sizes (height in units; painters have their own)
  const TALL = {
    'palm-tree': 54, school: 54, 'department-store': 60, 'office-building': 58, hospital: 56, hotel: 56, 'convenience-store': 40, bank: 46, 'post-office': 54, factory: 50, church: 58,
    'ferris-wheel': 64, 'roller-coaster': 54, 'circus-tent': 58, castle: 64, 'christmas-tree': 56, 'japanese-castle': 60, 'shinto-shrine': 50, 'tokyo-tower': 68, 'derelict-house': 50, hut: 46,
    fountain: 34, 'playground-slide': 40, 'building-construction': 62, volcano: 54, 'snow-capped-mountain': 44, elephant: 46, giraffe: 60, rhinoceros: 36, hippopotamus: 34, zebra: 40, gorilla: 38,
    sauropod: 56, 't-rex': 48, mammoth: 46, dragon: 50, locomotive: 44, 'tram-car': 44, 'railway-car': 44, tram: 46, bus: 36, trolleybus: 36, 'fire-engine': 36, 'articulated-lorry': 38,
    'delivery-truck': 36, ambulance: 34, tent: 38, tractor: 34, rocket: 54, 'satellite-antenna': 46, robot: 36, 'carousel-horse': 46, 'goal-net': 40, 'bed': 34, 'couch-and-lamp': 48, chair: 34,
    bathtub: 40, toilet: 36, television: 34, cactus: 42, tiger: 36, crocodile: 40, whale: 40, 'spouting-whale': 42, shark: 36, dolphin: 32, octopus: 32, squid: 34, 'pine-decoration': 32, sunflower: 46,
    santa: 36, 'santa-claus': 36, helicopter: 32, airplane: 32, 'small-airplane': 30, parachute: 36, 'flying-saucer': 26, 'ringed-planet': 32, 'globe-showing-asia-australia': 30, satellite: 26, comet: 24,
    'passenger-ship': 28, ferry: 28, ship: 28, sailboat: 28, 'motor-boat': 22, 'water-buffalo': 32, camel: 34, 'two-hump-camel': 34, moose: 36, horse: 34, cow: 32, kangaroo: 38, llama: 38,
    computer: 34, umbrella: 34, piata: 36, fuel: 36, 'fuel-pump': 38, window: 36, 'framed-picture': 30, 'mantelpiece-clock': 28, 'alarm-clock': 26, candle: 22, 'baby-chick': 18, egg: 18,
    butterfly: 20, honeybee: 18, 'lady-beetle': 18, bat: 20, ghost: 28, parrot: 26, owl: 28, 'spider-web': 28, spider: 20, 'glowing-star': 22, 'musical-note': 20, 'carp-streamer': 40, 'wind-chime': 30,
    'red-paper-lantern': 28, mirror: 34, bullseye: 28, scissors: 26, 'christmas-bell': 20, bell: 20, sled: 20, anchor: 26, bone: 18, 'full-moon': 26, balloon: 40, flamingo: 34, swan: 26,
  };
  const heightOf = t => ART.height(t) || TALL[t] || 26;

  // ---------------------------------------------------------------- themes
  const s = str => str.split(' ');
  const SKY = { day: ['#7cc8f5', '#c4ebfb', '#fdf6dc'], dusk: ['#6d6fc0', '#f09a8c', '#ffd9a0'], night: ['#1f2a5e', '#3d4a94', '#7b78bf'], pale: ['#a8cdea', '#d5e8f5', '#f5fafd'], warm: ['#7fc4ee', '#d5ebdd', '#ffe6b0'] };
  const GR = { grass: ['#a9dd7c', '#74c069'], deep: ['#8fcf7f', '#4fa06a'], sand: ['#ffe9b5', '#efc983'], snow: ['#ffffff', '#d3e6f5'], pave: ['#d9dde8', '#b3bccf'], night: ['#4f7f8f', '#365f78'], street: ['#b48a92', '#84688a'], asphalt: ['#b7c0d2', '#95a1ba'] };
  const HILL = { green: ['#a3dcc3', '#86cf9c'], far: ['#a9d3e6', '#8cc3cf'], dusk: ['#8d6ba6', '#76588f'], night: ['#3a4a88', '#314074'], snow: ['#c5dcee', '#dcebf6'], autumn: ['#f0c07a', '#e2a05e'], town: ['#b5cde6', '#c8dbee'], nightTown: ['#2c3870', '#35427f'], sand: ['#f0c993', '#e8b777'] };
  const land = (sky, hill, ground, more) => ({ k: 'land', sky: SKY[sky], hill: HILL[hill], ground: GR[ground], tuft: /grass|deep/.test(ground) ? 'rgba(50,130,70,.45)' : '', ...more });
  const room = (wall, floor, pat, more) => ({ k: 'room', wall, floor, pat, ...more });
  const shelf = (wall, wood, pat) => ({ k: 'shelf', wall, wood, pat });
  // bg: backdrop · orb: sun or moon · air: in the sky · hang: on strings · wall: on a wall · back / mid / front: rows (props = mid and front) · all: shelves
  const THEMES = {
    // ---- the 29 kinds of v3
    day: { bg: land('day', 'green', 'grass', { path: '#eed191' }), orb: 'sun', air: s('balloon kite cloud bird butterfly'), back: s('house tree pine house tree windmill'), props: s('fence bush car flower cat mushroom dog sunflower bicycle rabbit tulip sign snail') },
    sunset: { bg: land('dusk', 'dusk', 'deep', { path: '#e8b98a' }), orb: 'sun', air: s('cloud balloon bird kite parachute'), back: s('house tree windmill pine church'), props: s('fence dog ram bush wood flower mushroom motor-scooter sign cat hedgehog ewe') },
    night: { bg: land('night', 'night', 'night', { stars: 1 }), orb: 'moon', air: s('cloud owl bat comet glowing-star'), back: s('house pine house tree lamp tent'), props: s('fence black-cat bush mushroom hedgehog car wood raccoon rock bench lamp owl') },
    beach: { bg: land('day', 'green', 'sand', { hill: 0, sea: ['#5cc4ea', '#3f9fd8'] }), orb: 'sun', air: s('cloud kite parrot bird balloon parachute'), water: s('sailboat motor-boat ship canoe'), back: s('palm-tree lounger palm-tree hut barrel'), props: s('crab star shell volleyball ring-buoy bucket thong-sandal coconut lounger turtle womans-hat ice-cream diving-mask umbrella') },
    tet: { bg: land('night', 'dusk', 'street', { stars: 1, string: 1, pave: 'rgba(70,45,90,.18)' }), hang: s('lantern lantern red-paper-lantern phao'), air: s('firework firework firework'), back: s('mai oldhouse mai oldhouse'), props: s('banhchung lixi watermelon pot phao wrapped-gift teapot rooster pot drum grapes pig pine-decoration bouquet') },
    snow: { bg: land('pale', 'snow', 'snow', { snow: 1 }), orb: 'sun', air: s('cloud bird cloud'), back: s('snowpine house snowpine chalet pine'), props: s('snowman-without-snow wrapped-gift sled skis rabbit fence penguin wood scarf gloves deer hedgehog') },
    autumn: { bg: land('warm', 'autumn', 'grass', { ground: ['#e9c07a', '#cf9352'], tuft: 'rgba(160,90,40,.4)', leaves: 1 }), orb: 'sun', air: s('kite cloud maple-leaf bird fallen-leaf balloon'), back: s('tree house scarecrow tree barn'), props: s('jack-o-lantern maple-leaf hedgehog chipmunk mushroom fence hay basket fallen-leaf wood deer turkey') },
    farm: { bg: land('day', 'green', 'grass'), orb: 'sun', air: s('cloud bird butterfly balloon'), back: s('barn windmill tree tractor scarecrow'), props: s('cow ewe pig rooster hay fence baby-chick goat duck horse basket ear-of-corn sunflower dog bucket') },
    desert: { bg: land('warm', 'sand', 'sand', { dunes: 1 }), orb: 'sun', air: s('cloud bird balloon'), back: s('cactus tent palm-tree camel cactus'), props: s('camel rock barrel lizard cactus two-hump-camel skull snake bone jar amphora sign crate') },
    city: { bg: land('night', 'nightTown', 'asphalt', { stars: 1, skyline: 1, road: 1, flat: 1 }), orb: 'moon', air: s('cloud helicopter airplane'), back: s('building tower hotel building tower department-store'), mid: s('car bus taxi motor-scooter trolleybus police-car ambulance automobile'), front: s('bench lamp dog bicycle vertical-traffic-light cat potted-plant kick-scooter cone') },
    market: { bg: land('warm', 'far', 'pave', { ground: ['#f0c9a0', '#dba67c'], pave: 'rgba(120,70,50,.16)' }), orb: 'sun', air: s('balloon cloud bird kite'), back: s('stall stall mai stall'), props: s('watermelon pot pineapple basket rooster ear-of-corn bouquet leafy-green broccoli crate bicycle hot-pepper duck motor-scooter tangerine') },
    school: { bg: land('day', 'green', 'grass', { path: '#eed191' }), orb: 'sun', air: s('cloud kite bird small-airplane balloon'), back: s('school tree flagpole tree'), props: s('backpack bus soccer-ball bicycle bench books skateboard basketball pencil fence kick-scooter dog bell') },
    park: { bg: land('day', 'far', 'grass', { path: '#f0d9a8' }), orb: 'sun', air: s('kite balloon cloud bird butterfly'), back: s('tree fountain playground-slide tree lamp'), props: s('bench dog cat bush tulip soccer-ball swan duck bicycle flower roller-skate ice-cream hot-dog') },
    ocean: { bg: { k: 'sea', sky: ['#7fe0ea', '#3da9d8', '#2b6fb8'], hill: ['#2f7fbe'], ground: ['#ffe9b5', '#efc983'] }, swim: s('fish fish jelly turtle dolphin octopus tropical-fish shark squid blowfish whale'), back: s('weed coral kelp weed coral'), front: s('chest star crab shell spiral-shell lobster anchor shrimp rock') },
    forest: { bg: land('day', 'green', 'deep', { sky: ['#a8dcd0', '#d8f0cf', '#f7f7d8'] }), orb: 'sun', air: s('butterfly bird owl honeybee parrot'), back: s('tree pine tree pine tent tree'), props: s('mushroom deer rabbit hedgehog wood bush owl beaver badger raccoon chipmunk snail nest-with-eggs flower axe') },
    space: { bg: { k: 'space', sky: ['#171c44', '#2f2f72', '#5a478f'], ground: ['#c9cfe6', '#98a0c4'] }, air: s('ringed-planet flying-saucer satellite globe-showing-asia-australia comet full-moon glowing-star'), back: s('rocket dome satellite-antenna dome rocket'), props: s('astronaut moonflag robot alien alien-monster rock telescope crate gem-stone toolbox') },
    kitchen: { bg: room('#a9dbe8', '#d9b48c', 'tile', { tiles: 0 }), wall: s('window shelf mantelpiece-clock framed-picture poster'), back: s('fridge stove cupboard cupboard stove'), props: s('pot-of-food teapot cat basket chair bucket broom cooking jar dog pineapple hot-beverage bread') },
    station: { bg: land('day', 'town', 'pave', { rail: 1, flat: 1, pave: 'rgba(80,90,130,.14)' }), orb: 'sun', air: s('cloud bird cloud helicopter'), back: s('train locomotive railway-car tram-car'), props: s('luggage bench lamp vertical-traffic-light sign bicycle cat backpack handbag potted-plant umbrella guitar hot-beverage') },
    stadium: { bg: land('day', 'far', 'grass', { pitch: 1, flat: 1 }), orb: 'sun', air: s('cloud balloon bird small-airplane'), back: s('stands goal-net flagpole stands'), props: s('soccer-ball cone running-shirt trophy cup-with-straw cone gloves drum bench bullseye bucket') },
    bedroom: { bg: room('#ffd9a8', '#c08a62', 'dot', { rug: '#8fb8e8' }), wall: s('window poster framed-picture shelf mantelpiece-clock'), back: s('bed wardrobe desk couch-and-lamp'), props: s('teddy-bear thong-sandal books potted-plant cat pillow guitar backpack socks yo-yo alarm-clock telephone video-game') },
    pool: { bg: land('day', 'green', 'pave', { pool: 1, flat: 1, ground: ['#f3e8d6', '#e3d3b8'] }), orb: 'sun', air: s('cloud parrot balloon bird'), back: s('palm-tree lounger palm-tree lounger hut'), props: s('ring-buoy duck volleyball turtle flamingo swan ring-buoy fish crocodile'), float: 1 },
    alps: { bg: land('pale', 'snow', 'snow', { peaks: 1, hill: ['#8fa6cc', '#b9cbe4'] }), orb: 'sun', air: s('cloud bird parachute balloon'), back: s('chalet snowpine pine snowpine'), props: s('sled skis snowman-without-snow deer goat wood ice-skate fence rabbit hiking-boot backpack ram') },
    rice: { bg: land('day', 'green', 'grass', { rows: 1 }), orb: 'sun', air: s('kite cloud bird butterfly'), back: s('stilt bamboo palm-tree bamboo hut'), props: s('water-buffalo duck sheaf-of-rice basket frog bicycle scarecrow womans-hat snail turtle lotus rooster') },
    hoian: { bg: land('dusk', 'dusk', 'street', { sky: ['#2f3a78', '#7a5298', '#f09a83'], stars: 1, string: 1, pave: 'rgba(70,45,90,.18)' }), orb: 'moon', hang: s('lantern lantern lantern red-paper-lantern'), back: s('oldhouse oldhouse tree oldhouse'), props: s('cyclo cat pot dog bicycle motor-scooter lotus teapot womans-hat potted-plant bench jar') },
    castle: { bg: land('day', 'green', 'grass', { path: '#eed191' }), orb: 'sun', air: s('dragon cloud bird balloon'), back: s('castle tree flagpole pine'), props: s('horse shield crown chest crossed-swords bush barrel jar rose swan old-key trophy fence scroll') },
    spooky: { bg: land('night', 'night', 'night', { sky: ['#241f4d', '#4a3a80', '#8d62a0'], ground: ['#5b5a86', '#3e3d68'], stars: 1, fog: 1, tuft: '' }), orb: 'moon', air: s('bat ghost bat spider cloud'), back: s('derelict-house deadtree church deadtree'), props: s('headstone jack-o-lantern coffin black-cat candle skull fence crystal-ball spider owl candy bone broom') },
    airport: { bg: land('day', 'town', 'asphalt', { flat: 1, pave: 'rgba(255,255,255,.35)' }), orb: 'sun', air: s('airplane small-airplane helicopter cloud parachute'), back: s('ctower terminal windsock terminal'), props: s('luggage cone delivery-truck bus backpack fuel-pump crate handbag globe-with-meridians camera fire-engine') },
    supermarket: { bg: room('#ffeec2', '#cdd6e4', 'stripe', { tiles: 1 }), hang: s('saleflag saleflag'), wall: s('poster mantelpiece-clock framed-picture'), back: s('rack fridge rack'), props: s('shopping-cart basket crate watermelon bread pineapple cheese-wedge handbag jar roll-of-paper leafy-green lotion-bottle chocolate-bar') },
    harbor: { bg: land('day', 'far', 'pave', { hill: 0, sea: ['#5cb4e0', '#3b86c4'] }), orb: 'sun', air: s('cloud bird helicopter'), water: s('ship ferry passenger-ship sailboat motor-boat'), back: s('building-construction containers lighthouse containers'), props: s('crate anchor barrel ring-buoy oil-drum fish lobster delivery-truck rock cone cat toolbox') },
    // ---- new in v4
    safari: { bg: land('warm', 'sand', 'grass', { ground: ['#f0d98a', '#d9b65e'], tuft: 'rgba(150,110,40,.5)' }), orb: 'sun', air: s('cloud bird parrot balloon'), back: s('giraffe tree elephant rhinoceros tree zebra'), props: s('tiger leopard zebra hippopotamus kangaroo crocodile rock monkey snake turtle flamingo gorilla') },
    jungle: { bg: land('day', 'green', 'deep', { sky: ['#8fd6c8', '#c8ecc0', '#f0f5c8'] }), orb: 'sun', air: s('parrot butterfly honeybee bird'), back: s('palm-tree bamboo gorilla tree hut palm-tree'), props: s('monkey tiger snake frog peacock sloth lizard hibiscus banana crocodile mushroom beetle coconut parrot') },
    dino: { bg: land('warm', 'far', 'deep', { sky: ['#f5b58c', '#fbdcae', '#fdf3d2'] }), orb: 'sun', air: s('cloud bird comet'), back: s('volcano sauropod palm-tree t-rex mammoth'), props: s('nest-with-eggs egg bone lizard dodo rock mushroom hatching-chick turtle snail seedling cactus skull') },
    arctic: { bg: land('pale', 'snow', 'snow', { peaks: 1, hill: ['#9cc4e4', '#d3e6f5'], sky: ['#8f9fe0', '#a9dbe8', '#e5f7f2'] }), orb: 'moon', air: s('cloud bird cloud'), back: s('snowpine spouting-whale tent snowpine hut'), props: s('penguin seal sled fish penguin snowman-without-snow skis scarf ice-skate gloves canoe') },
    noel: { bg: land('night', 'night', 'snow', { stars: 1, snow: 1 }), orb: 'moon', air: s('glowing-star cloud'), back: s('christmas-tree house snowpine chalet church'), props: s('wrapped-gift santa-claus snowman-without-snow sled deer socks candle teddy-bear wrapped-gift bell cookie nesting-dolls scarf') },
    funfair: { bg: land('dusk', 'dusk', 'pave', { ground: ['#f0c9b0', '#d59f94'], pave: 'rgba(120,60,80,.14)' }), air: s('balloon cloud firework parachute balloon'), back: s('ferris-wheel circus-tent roller-coaster carousel-horse stall'), props: s('popcorn lollipop ice-cream teddy-bear bullseye piata cup-with-straw candy trumpet bench drum hot-dog') },
    picnic: { bg: land('day', 'green', 'grass'), orb: 'sun', air: s('butterfly cloud kite honeybee bird'), back: s('tree tent tree bush sunflower'), props: s('basket sandwich watermelon pie cup-with-straw guitar pancakes grapes dog cheese-wedge croissant soccer-ball strawberry umbrella') },
    garden: { bg: land('day', 'green', 'grass', { path: '#eed191' }), orb: 'sun', air: s('butterfly honeybee butterfly bird'), back: s('sunflower house sunflower tree fountain'), props: s('tulip rose hyacinth lady-beetle snail bug beetle hedgehog bucket fence hibiscus frog cricket potted-plant blossom') },
    roadworks: { bg: land('day', 'town', 'pave', { road: 1, flat: 1, skyline: 1 }), orb: 'sun', air: s('cloud helicopter bird'), back: s('building-construction factory building hospital bank'), mid: s('delivery-truck articulated-lorry tractor fire-engine motorcycle bus ambulance'), front: s('cone toolbox hammer crate cone bucket oil-drum fuel-pump barrel ladder') },
    town: { bg: land('day', 'town', 'asphalt', { road: 1, flat: 1, skyline: 1 }), orb: 'sun', air: s('cloud balloon airplane bird'), back: s('hotel convenience-store post-office bank hospital house'), mid: s('racing-car taxi bus automobile motorcycle motor-scooter police-car trolleybus'), front: s('bench dog kick-scooter lamp potted-plant bicycle umbrella vertical-traffic-light cat telephone') },
    japan: { bg: land('dusk', 'far', 'grass', { sky: ['#f5a9b8', '#fbd3d0', '#fff3e0'], peaks: 1, hill: ['#8d9bd0', '#c5b9e0'] }), orb: 'sun', air: s('cloud bird kite'), back: s('japanese-castle shinto-shrine mai tokyo-tower bamboo'), props: s('pine-decoration sushi rice-ball cat kimono steaming-bowl teapot carp-streamer lotus fish wind-chime red-paper-lantern') },
    bathroom: { bg: room('#a5e0dc', '#dfe6f0', 'tile', { tiles: 1, rug: '#ffb3c4' }), wall: s('mirror window shelf mirror framed-picture'), back: s('bathtub toilet cupboard bathtub'), props: s('duck soap sponge bucket lotion-bottle roll-of-paper toothbrush thong-sandal potted-plant broom cat umbrella') },
    living: { bg: room('#bfe0c4', '#c79a6c', 'stripe', { rug: '#f0a48a' }), wall: s('window framed-picture poster shelf mantelpiece-clock'), back: s('couch-and-lamp television cupboard desk chair'), props: s('cat dog potted-plant books radio hot-beverage game-die guitar pillow video-game teddy-bear umbrella telephone') },
    toys: { bg: shelf('#ffd3dc', '#d99a6c', 'dot'), all: s('teddy-bear robot yo-yo piata nesting-dolls game-die puzzle-piece kite video-game joystick soccer-ball duck rocket train racing-car drum sauropod t-rex balloon fire-engine helicopter crystal-ball') },
    candy: { bg: shelf('#c9ecf5', '#e8b98f', 'stripe'), all: s('lollipop candy doughnut cupcake shortcake cookie chocolate-bar custard birthday-cake pie ice-cream soft-ice-cream popcorn pancakes bubble-tea croissant moon-cake') },
    fruit: { bg: shelf('#ffe9b0', '#b9835a', 'dot'), all: s('red-apple banana grapes strawberry pineapple pear peach mango cherries lemon tangerine coconut kiwi-fruit melon watermelon carrot ear-of-corn tomato eggplant broccoli bell-pepper onion garlic leafy-green cucumber potato hot-pepper') },
    music: { bg: shelf('#d8ccf5', '#a8714a', 'stripe'), all: s('guitar violin drum trumpet saxophone accordion banjo maracas musical-keyboard long-drum microphone studio-microphone radio headphone bell musical-note') },
    lab: { bg: shelf('#bfe6e0', '#8fa0bd', 'tile'), all: s('microscope test-tube alembic petri-dish dna magnet telescope light-bulb laptop globe-showing-asia-australia robot jar books television rocket notebook gem-stone alarm-clock') },
    workshop: { bg: shelf('#f5d6a8', '#9a6a48', 'stripe'), all: s('hammer wrench toolbox carpentry-saw axe screwdriver paintbrush bucket ladder magnet light-bulb broom crate barrel gloves scissors alarm-clock oil-drum') },
    fashion: { bg: shelf('#f7dce8', '#c79a7c', 'stripe'), all: s('womans-hat billed-cap top-hat scarf gloves coat dress kimono high-heeled-shoe handbag hiking-boot socks running-shirt umbrella backpack mirror roller-skate crown') },
    desk: { bg: shelf('#cfe0fa', '#c08a62', 'dot'), all: s('books pencil crayon scissors abacus notebook open-book backpack globe-showing-asia-australia graduation-cap alarm-clock laptop desktop-computer camera telephone paintbrush trophy light-bulb potted-plant') },
    cafe: { bg: shelf('#f3dcc0', '#8a5a3c', 'tile'), all: s('hot-beverage teapot bread baguette-bread croissant pretzel cheese-wedge hamburger pizza french-fries hot-dog taco sushi steaming-bowl rice-ball cooked-rice cup-with-straw bubble-tea pancakes cooking pot-of-food') },
  };
  const NAMES = Object.keys(THEMES);
  const known = t => ART.ratio(t) > 0;
  // a name without a drawing is dropped here (and reported by the test)
  const unknown = new Set();
  NAMES.forEach(n => {
    const th = THEMES[n];
    ['air', 'water', 'hang', 'wall', 'swim', 'back', 'props', 'mid', 'front', 'all'].forEach(k => {
      if (!th[k]) return;
      th[k].forEach(t => known(t) || unknown.add(t));
      th[k] = th[k].filter(known);
    });
  });

  // ---------------------------------------------------------------- layout
  const hit = (a, b, pad) => a.x - pad < b.x + b.w && b.x - pad < a.x + a.w && a.y - pad < b.y + b.h && b.y - pad < a.y + a.h;
  const lap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  function make(seed, nDiffs) {
    const R = window.F4TKit.rng(seed);
    const rint = (a, b) => a + Math.floor(R() * (b - a + 1));
    const pick = a => a[Math.floor(R() * a.length)];
    const theme = NAMES[(seed >>> 0) % NAMES.length];
    const th = THEMES[theme];
    const deco = Array.from({ length: 8 }, () => rint(0, 99));
    const objs = [];
    const size = (type, cap) => {
      const h = Math.min(heightOf(type), cap);
      return [h * ART.ratio(type), h];
    };
    const add = (type, x, base, h, at) => {
      const cols = {};
      Object.entries(COL[type] || {}).forEach(([k, l]) => (cols[k] = pick(l)));
      const w = h * ART.ratio(type);
      const o = { type, x, y: base - h, w, h, cols, hue: pick(ART.hues(type)), flip: canFlip(type) && R() < 0.5, at };
      objs.push(o);
      return o;
    };
    const canFlip = t => FLIP.has(t) || ART.flips(t);
    // a shuffled bag per list: every kind of thing comes once before any comes back
    const bags = new Map();
    const deal = (l, fits) => {
      for (let tries = 0; tries < 2; tries++) {
        const bag = bags.get(l) || [];
        const i = bag.findIndex(fits);
        if (i >= 0) return bag.splice(i, 1)[0];
        bags.set(l, window.F4TKit.shuffle(l.slice(), R));
      }
      return null;
    };
    const row = (l, base, cap, gap, at, jitter) => {
      let x = rint(3, 9);
      const got = [];
      while (x < W - 16) {
        const type = deal(l, t => x + size(t, cap)[0] <= W - 3);
        if (!type) break;
        const [w, h] = size(type, cap);
        got.push(add(type, x, base + (jitter ? rint(-jitter, jitter) : 0), h, at));
        x += w + rint(gap[0], gap[1]);
      }
      // spread what is left at the end over the gaps, so rows never lean to the left
      const rest = W - 4 - got.reduce((m, o) => Math.max(m, o.x + o.w), 0);
      if (got.length > 1) got.forEach((o, i) => (o.x += (rest * i) / (got.length - 1)));
      else if (got.length) got[0].x += rest / 2;
    };
    // things in the air: free places only
    const scatter = (l, n, y0, y1, cap, at, pad = 5) => {
      for (let i = 0; i < n; i++) {
        const type = Array.isArray(l) ? deal(l, () => true) : l;
        const [w, h] = size(type, cap);
        for (let k = 0; k < 24; k++) {
          const o = { x: rint(4, Math.floor(W - w - 4)), y: rint(y0, Math.max(y0, Math.floor(y1 - h))), w, h };
          if (objs.some(b => hit(o, b, pad))) continue;
          add(type, o.x, o.y + h, h, at);
          break;
        }
      }
    };

    if (th.all) {
      SHELVES.forEach((y, i) => row(th.all, y - 2, i ? 42 : 40, [5, 12], 'land'));
    } else if (th.swim) {
      row(th.back, 148, 46, [10, 26], 'land', 3);
      row(th.front, 174, 25, [8, 20], 'land', 2);
      scatter(th.swim, 9, 6, 116, 36, 'air');
    } else {
      const road = th.bg.road;
      row(th.back, th.bg.rail ? 126 : th.bg.pool ? 128 : 123, 72, [5, 16], 'land', th.bg.rail || th.bg.pool || road ? 0 : 2);
      const at = th.float ? 'air' : 'land';
      row(th.mid || th.props, road ? 151 : th.float ? 155 : 147, road ? 26 : 22, [9, 22], at, road ? 0 : 1);
      row(th.front || th.props, 176, road ? 21 : 24, [8, 20], at, 1);
      if (th.water) scatter(th.water, 2, 82, 111, 26, 'air', 2);
      if (th.wall) {
        scatter(th.wall, 4, 6, 62, 40, 'wall', 5);
      }
      if (th.hang) {
        for (let x = rint(6, 16); x < W - 24; x += rint(30, 44)) {
          const type = pick(th.hang);
          const [w, h] = size(type, 26);
          if (x + w > W - 4) break;
          const o = { x, y: rint(8, 14), w, h };
          if (!objs.some(b => hit(o, b, 2))) add(type, x, o.y + h, h, 'hang');
          x += w - 16;
        }
      }
      if (th.orb) scatter(th.orb, 1, 5, 40, 24, 'air');
      if (th.air) scatter(th.air, 5, 4, 78, 40, 'air');
    }

    // differences: things that later things do not cover
    const cands = window.F4TKit.shuffle(
      objs.filter((o, i) => {
        if (NO_DIFF.has(o.type) || o.w * o.h < 170) return false;
        const cover = objs.reduce((m, b, j) => m + (j > i ? lap(o, b) : 0), 0);
        return cover < o.w * o.h * 0.1;
      }),
      R
    );
    const diffs = [];
    const used = { gone: 0, extra: 0, size: 0, flip: 0, color: 0 };
    for (const o of cands) {
      if (diffs.length >= nDiffs) break;
      if (diffs.some(d => hit({ x: d.box[0], y: d.box[1], w: d.box[2], h: d.box[3] }, o, 5))) continue; // keep them apart
      const kinds = ['gone', 'extra'];
      const recolor = COL[o.type] ? COL[o.type].A.filter(x => far(x, o.cols.A)) : []; // A is the main colour
      const hues = ART.hues(o.type).filter(h => h !== o.hue);
      if (!GONE_ONLY.has(o.type)) {
        kinds.push('size');
        if (recolor.length || hues.length) kinds.push('color', 'color');
        if (canFlip(o.type)) kinds.push('flip', 'flip');
      }
      // a mix of kinds: the ones this scene has least of
      const least = Math.min(...kinds.map(k => used[k]));
      const kind = pick(kinds.filter(k => used[k] === least));
      if (kind === 'color') {
        o.alt = recolor.length ? { A: pick(recolor) } : { hue: pick(hues) };
      }
      used[kind]++;
      o.diff = kind;
      diffs.push({ kind, box: [o.x, o.y, o.w, o.h] });
    }
    return { W, H, theme, th, objs, deco, diffs };
  }

  // seedFor: a random seed whose scene has this theme (the owner deals themes from a shuffled bag)
  const seedFor = (theme, rnd = Math.random) => {
    const n = NAMES.length;
    return Math.floor(rnd() * Math.floor(2 ** 31 / n)) * n + Math.max(0, NAMES.indexOf(theme));
  };
  window.SpotScene = { make, seedFor, W, H, V, THEMES: NAMES, unknown: [...unknown], COL };
})();
