// Word pairs for Odd One Out. Each pair: two related but different things.
window.PAIR_PACKS = [
  { id: 'food', name: 'Food & Drink', pairs: [
    ['coffee', 'tea'], ['pizza', 'burger'], ['rice', 'noodles'], ['cake', 'cookie'], ['apple', 'pear'],
    ['orange', 'grapefruit'], ['lemon', 'lime'], ['strawberry', 'cherry'], ['watermelon', 'pineapple'], ['banana', 'mango'],
    ['grape', 'blueberry'], ['milk', 'juice'], ['cheese', 'butter'], ['ice cream', 'popsicle'], ['soup', 'stew'],
    ['sandwich', 'hot dog'], ['fried chicken', 'roast duck'], ['chocolate', 'candy'], ['honey', 'jam'], ['salt', 'sugar'],
    ['pepper', 'chili'], ['egg', 'tofu'], ['beef', 'pork'], ['shrimp', 'crab'], ['salmon', 'tuna'],
    ['potato', 'carrot'], ['tomato', 'eggplant'], ['onion', 'garlic'], ['pancake', 'waffle'], ['donut', 'muffin'],
    ['popcorn', 'chips'], ['soda', 'lemonade'], ['wine', 'beer'], ['spaghetti', 'lasagna'], ['cereal', 'oatmeal'],
    ['ketchup', 'mayonnaise'], ['broccoli', 'cauliflower'], ['avocado', 'kiwi'], ['steak', 'sausage'], ['peanut', 'almond']
  ] },
  { id: 'animals', name: 'Animals', pairs: [
    ['dog', 'cat'], ['lion', 'tiger'], ['wolf', 'fox'], ['horse', 'donkey'], ['cow', 'buffalo'],
    ['sheep', 'goat'], ['rabbit', 'hamster'], ['rat', 'squirrel'], ['elephant', 'rhino'], ['giraffe', 'zebra'],
    ['monkey', 'gorilla'], ['bear', 'panda'], ['dolphin', 'whale'], ['shark', 'crocodile'], ['frog', 'toad'],
    ['snake', 'eel'], ['chicken', 'duck'], ['eagle', 'owl'], ['parrot', 'pigeon'], ['penguin', 'ostrich'],
    ['butterfly', 'moth'], ['bee', 'wasp'], ['ant', 'termite'], ['mosquito', 'fly'], ['snail', 'slug'],
    ['kangaroo', 'koala'], ['camel', 'llama'], ['deer', 'moose'], ['peacock', 'flamingo'], ['jellyfish', 'starfish'],
    ['bat', 'crow'], ['hippo', 'rhino'], ['hedgehog', 'porcupine'], ['cheetah', 'leopard'], ['swan', 'goose'],
    ['squid', 'octopus'], ['beaver', 'otter'], ['ladybug', 'beetle'], ['dinosaur', 'dragon']
  ] },
  { id: 'home', name: 'Home & Objects', pairs: [
    ['sofa', 'bed'], ['chair', 'stool'], ['table', 'desk'], ['pillow', 'blanket'], ['lamp', 'candle'],
    ['mirror', 'window'], ['door', 'gate'], ['fridge', 'freezer'], ['oven', 'microwave'], ['kettle', 'teapot'],
    ['fork', 'chopsticks'], ['spoon', 'ladle'], ['knife', 'scissors'], ['cup', 'mug'], ['plate', 'bowl'],
    ['bottle', 'jar'], ['towel', 'napkin'], ['soap', 'shampoo'], ['toothbrush', 'comb'], ['broom', 'mop'],
    ['bucket', 'basket'], ['curtain', 'blinds'], ['clock', 'calendar'], ['key', 'lock'], ['carpet', 'wallpaper'],
    ['shelf', 'cabinet'], ['wardrobe', 'drawer'], ['fan', 'air conditioner'], ['washing machine', 'dishwasher'], ['hanger', 'hook'],
    ['battery', 'charger'], ['sponge', 'brush'], ['vase', 'flowerpot'], ['frying pan', 'wok'], ['toilet', 'sink'],
    ['shower', 'bathtub'], ['iron', 'hair dryer']
  ] },
  { id: 'places', name: 'Places', pairs: [
    ['beach', 'pool'], ['park', 'garden'], ['school', 'university'], ['hospital', 'clinic'], ['library', 'bookstore'],
    ['cinema', 'theater'], ['restaurant', 'cafe'], ['supermarket', 'convenience store'], ['bank', 'post office'], ['airport', 'train station'],
    ['hotel', 'hostel'], ['museum', 'gallery'], ['zoo', 'farm'], ['city', 'village'], ['office', 'factory'],
    ['gym', 'stadium'], ['castle', 'palace'], ['bakery', 'candy shop'], ['bridge', 'tunnel'], ['kitchen', 'bathroom'],
    ['bedroom', 'living room'], ['balcony', 'rooftop'], ['attic', 'basement'], ['garage', 'parking lot'], ['amusement park', 'water park'],
    ['playground', 'schoolyard'], ['barber shop', 'beauty salon'], ['police station', 'fire station'], ['gas station', 'car wash'], ['night market', 'shopping mall'],
    ['aquarium', 'zoo'], ['karaoke', 'bowling alley'], ['lighthouse', 'tower'], ['campsite', 'cabin']
  ] },
  { id: 'jobs', name: 'Jobs', pairs: [
    ['doctor', 'nurse'], ['teacher', 'tutor'], ['police officer', 'security guard'], ['firefighter', 'lifeguard'], ['chef', 'baker'],
    ['waiter', 'bartender'], ['pilot', 'flight attendant'], ['taxi driver', 'bus driver'], ['farmer', 'gardener'], ['singer', 'dancer'],
    ['actor', 'model'], ['painter', 'photographer'], ['writer', 'journalist'], ['lawyer', 'judge'], ['dentist', 'surgeon'],
    ['vet', 'zookeeper'], ['engineer', 'architect'], ['programmer', 'web designer'], ['scientist', 'inventor'], ['astronaut', 'pilot'],
    ['soldier', 'knight'], ['cashier', 'receptionist'], ['mechanic', 'plumber'], ['electrician', 'carpenter'], ['hairdresser', 'makeup artist'],
    ['fashion designer', 'tailor'], ['fisherman', 'sailor'], ['postman', 'delivery driver'], ['magician', 'clown'], ['coach', 'referee'],
    ['librarian', 'teacher'], ['streamer', 'influencer'], ['tour guide', 'translator'], ['accountant', 'banker'], ['detective', 'spy'],
    ['babysitter', 'kindergarten teacher']
  ] },
  { id: 'school', name: 'School & Work', pairs: [
    ['pencil', 'crayon'], ['eraser', 'sharpener'], ['notebook', 'diary'], ['textbook', 'dictionary'], ['ruler', 'protractor'],
    ['backpack', 'briefcase'], ['homework', 'project'], ['exam', 'quiz'], ['math', 'physics'], ['chemistry', 'biology'],
    ['history', 'geography'], ['english', 'french'], ['music class', 'art class'], ['classmate', 'roommate'], ['principal', 'professor'],
    ['blackboard', 'whiteboard'], ['chalk', 'marker'], ['stapler', 'paper clip'], ['glue', 'tape'], ['calculator', 'abacus'],
    ['meeting', 'presentation'], ['email', 'letter'], ['salary', 'bonus'], ['interview', 'exam'], ['resume', 'cover letter'],
    ['internship', 'part-time job'], ['boss', 'colleague'], ['printer', 'photocopier'], ['report card', 'certificate'], ['graduation', 'prom'],
    ['recess', 'lunch break'], ['field trip', 'picnic'], ['scholarship', 'loan'], ['folder', 'envelope'], ['sticky note', 'notebook']
  ] },
  { id: 'travel', name: 'Travel & Transport', pairs: [
    ['car', 'taxi'], ['bus', 'tram'], ['train', 'subway'], ['bicycle', 'motorbike'], ['airplane', 'helicopter'],
    ['boat', 'ship'], ['canoe', 'kayak'], ['scooter', 'skateboard'], ['truck', 'van'], ['ambulance', 'fire truck'],
    ['passport', 'visa'], ['suitcase', 'backpack'], ['ticket', 'boarding pass'], ['map', 'compass'], ['tent', 'sleeping bag'],
    ['road trip', 'cruise'], ['tourist', 'backpacker'], ['hot air balloon', 'airship'], ['rocket', 'spaceship'], ['traffic light', 'stop sign'],
    ['souvenir', 'postcard'], ['seat belt', 'helmet'], ['gps', 'map'], ['jet ski', 'speedboat'], ['cable car', 'ferris wheel'],
    ['ferry', 'yacht'], ['raft', 'canoe'], ['sleeper bus', 'night train'], ['motorbike', 'electric bike'], ['hiking', 'camping'],
    ['jet lag', 'seasickness'], ['check-in', 'check-out'], ['harbor', 'airport'], ['wheelchair', 'stroller']
  ] },
  { id: 'sports', name: 'Sports & Games', pairs: [
    ['football', 'basketball'], ['tennis', 'badminton'], ['volleyball', 'handball'], ['swimming', 'diving'], ['running', 'cycling'],
    ['boxing', 'karate'], ['judo', 'wrestling'], ['golf', 'bowling'], ['baseball', 'cricket'], ['chess', 'checkers'],
    ['cards', 'dominoes'], ['hide and seek', 'tag'], ['yoga', 'pilates'], ['skiing', 'snowboarding'], ['surfing', 'skateboarding'],
    ['ice skating', 'roller skating'], ['table tennis', 'badminton'], ['marathon', 'sprint'], ['gold medal', 'trophy'], ['archery', 'darts'],
    ['puzzle', 'crossword'], ['kite', 'frisbee'], ['jump rope', 'hula hoop'], ['tug of war', 'arm wrestling'], ['climbing', 'hiking'],
    ['horse riding', 'cycling'], ['fishing', 'sailing'], ['video game', 'board game'], ['sumo', 'wrestling'], ['rugby', 'hockey'],
    ['water polo', 'rowing'], ['treasure hunt', 'escape room']
  ] },
  { id: 'nature', name: 'Nature & Weather', pairs: [
    ['sun', 'moon'], ['star', 'planet'], ['rain', 'snow'], ['cloud', 'fog'], ['wind', 'storm'],
    ['thunder', 'lightning'], ['rainbow', 'sunset'], ['sunrise', 'sunset'], ['river', 'lake'], ['waterfall', 'fountain'],
    ['mountain', 'hill'], ['volcano', 'mountain'], ['forest', 'jungle'], ['desert', 'beach'], ['island', 'cave'],
    ['flower', 'leaf'], ['rose', 'tulip'], ['sunflower', 'daisy'], ['tree', 'bush'], ['grass', 'moss'],
    ['rock', 'sand'], ['earthquake', 'tsunami'], ['hurricane', 'tornado'], ['spring', 'autumn'], ['summer', 'winter'],
    ['ice', 'snow'], ['mud', 'sand'], ['wave', 'tide'], ['dew', 'frost'], ['cactus', 'bamboo'],
    ['pine tree', 'palm tree'], ['mushroom', 'moss'], ['comet', 'meteor'], ['sky', 'ocean'], ['seed', 'root']
  ] },
  { id: 'body', name: 'Body & Health', pairs: [
    ['eye', 'ear'], ['nose', 'mouth'], ['hand', 'foot'], ['finger', 'toe'], ['arm', 'leg'],
    ['knee', 'elbow'], ['hair', 'beard'], ['tooth', 'tongue'], ['heart', 'lung'], ['stomach', 'liver'],
    ['brain', 'heart'], ['shoulder', 'neck'], ['skin', 'bone'], ['blood', 'sweat'], ['tears', 'sweat'],
    ['cold', 'flu'], ['cough', 'sneeze'], ['headache', 'toothache'], ['medicine', 'vitamin'], ['pill', 'injection'],
    ['bandage', 'cast'], ['doctor', 'pharmacist'], ['crutches', 'wheelchair'], ['glasses', 'contact lens'], ['braces', 'false teeth'],
    ['massage', 'sauna'], ['sleep', 'nap'], ['yawn', 'stretch'], ['diet', 'workout'], ['push-up', 'sit-up'],
    ['freckle', 'mole'], ['eyebrow', 'eyelash'], ['wrist', 'ankle'], ['thumb', 'big toe'], ['fever', 'rash']
  ] },
  { id: 'clothes', name: 'Clothes & Fashion', pairs: [
    ['shirt', 'blouse'], ['t-shirt', 'tank top'], ['jeans', 'shorts'], ['skirt', 'dress'], ['jacket', 'coat'],
    ['sweater', 'hoodie'], ['hat', 'cap'], ['shoes', 'sandals'], ['sneakers', 'boots'], ['socks', 'gloves'],
    ['scarf', 'tie'], ['belt', 'suspenders'], ['watch', 'bracelet'], ['ring', 'necklace'], ['earrings', 'necklace'],
    ['sunglasses', 'goggles'], ['pajamas', 'bathrobe'], ['swimsuit', 'wetsuit'], ['raincoat', 'umbrella'], ['wallet', 'purse'],
    ['handbag', 'tote bag'], ['lipstick', 'nail polish'], ['perfume', 'deodorant'], ['uniform', 'suit'], ['tuxedo', 'suit'],
    ['slippers', 'flip-flops'], ['high heels', 'boots'], ['mask', 'helmet'], ['button', 'zipper'], ['crown', 'tiara'],
    ['vest', 'cardigan'], ['apron', 'bib']
  ] },
  { id: 'tech', name: 'Tech & Media', pairs: [
    ['phone', 'tablet'], ['laptop', 'desktop'], ['keyboard', 'mouse'], ['headphones', 'earbuds'], ['speaker', 'microphone'],
    ['camera', 'webcam'], ['tv', 'radio'], ['photo', 'video'], ['selfie', 'portrait'], ['email', 'text message'],
    ['website', 'app'], ['password', 'pin code'], ['wifi', 'bluetooth'], ['usb stick', 'memory card'], ['charger', 'power bank'],
    ['robot', 'drone'], ['smartwatch', 'fitness band'], ['game console', 'arcade'], ['emoji', 'sticker'], ['podcast', 'audiobook'],
    ['newspaper', 'magazine'], ['blog', 'vlog'], ['video call', 'voice call'], ['like', 'comment'], ['hashtag', 'emoji'],
    ['virus', 'bug'], ['upload', 'download'], ['screen', 'projector'], ['remote control', 'joystick'], ['alarm', 'timer'],
    ['qr code', 'barcode'], ['search engine', 'encyclopedia']
  ] },
  { id: 'fun', name: 'Entertainment & Culture', pairs: [
    ['movie', 'cartoon'], ['cartoon', 'anime'], ['comedy', 'horror'], ['superhero', 'villain'], ['wizard', 'witch'],
    ['ghost', 'zombie'], ['vampire', 'werewolf'], ['pirate', 'ninja'], ['princess', 'queen'], ['king', 'prince'],
    ['prince', 'knight'], ['concert', 'festival'], ['guitar', 'violin'], ['piano', 'keyboard'], ['drum', 'xylophone'],
    ['trumpet', 'saxophone'], ['song', 'poem'], ['novel', 'comic book'], ['fairy tale', 'legend'], ['circus', 'magic show'],
    ['birthday party', 'wedding'], ['halloween', 'costume party'], ['fireworks', 'sparkler'], ['ballet', 'hip hop'], ['rap', 'rock music'],
    ['opera', 'musical'], ['puppet', 'doll'], ['teddy bear', 'doll'], ['building blocks', 'puzzle'], ['karaoke', 'concert'],
    ['painting', 'sculpture'], ['talent show', 'quiz show'], ['mermaid', 'fairy'], ['unicorn', 'pegasus'], ['alien', 'astronaut']
  ] },
  { id: 'actions', name: 'Feelings & Actions', pairs: [
    ['whisper', 'shout'], ['laugh', 'smile'], ['cry', 'scream'], ['happy', 'excited'], ['sad', 'lonely'],
    ['angry', 'annoyed'], ['scared', 'nervous'], ['tired', 'bored'], ['proud', 'confident'], ['shy', 'embarrassed'],
    ['jealous', 'suspicious'], ['surprised', 'confused'], ['calm', 'patient'], ['hungry', 'thirsty'], ['hot', 'cold'],
    ['run', 'walk'], ['jump', 'skip'], ['swim', 'float'], ['push', 'pull'], ['throw', 'catch'],
    ['hug', 'handshake'], ['clap', 'wave'], ['cook', 'bake'], ['read', 'write'], ['fight', 'argue'],
    ['forget', 'lose'], ['borrow', 'rent'], ['buy', 'sell'], ['win', 'lose'], ['love', 'like'],
    ['remember', 'forget'], ['teach', 'learn'], ['build', 'destroy'], ['clean', 'tidy'], ['dream', 'wish']
  ] },
  { id: 'life', name: 'Everyday Life', pairs: [
    ['breakfast', 'brunch'], ['lunch', 'dinner'], ['laundry', 'dishes'], ['grocery list', 'to-do list'], ['rent', 'bill'],
    ['birthday', 'anniversary'], ['weekend', 'holiday'], ['neighbor', 'roommate'], ['cousin', 'sibling'], ['grandpa', 'uncle'],
    ['baby', 'toddler'], ['pet', 'stuffed toy'], ['coins', 'banknotes'], ['credit card', 'cash'], ['gift', 'souvenir'],
    ['queue', 'traffic jam'], ['haircut', 'manicure'], ['coffee break', 'nap'], ['diary', 'photo album'], ['trash', 'recycling'],
    ['vacation', 'business trip'], ['morning', 'evening'], ['noon', 'midnight'], ['today', 'tomorrow'], ['takeout', 'home cooking'],
    ['bedtime story', 'lullaby'], ['toothpaste', 'mouthwash'], ['sunscreen', 'lotion'], ['keys', 'wallet'], ['playlist', 'radio'],
    ['parking ticket', 'speeding ticket'], ['landlord', 'neighbor'], ['piggy bank', 'safe']
  ] },
  { id: 'asia', name: 'Vietnam & Asia', pairs: [
    ['pho', 'bun cha'], ['banh mi', 'sandwich'], ['ao dai', 'kimono'], ['spring roll', 'dumpling'], ['com tam', 'fried rice'],
    ['bun bo hue', 'pho'], ['banh chung', 'banh tet'], ['che', 'bubble tea'], ['ca phe sua da', 'egg coffee'], ['sushi', 'sashimi'],
    ['kimchi', 'pickles'], ['non la', 'straw hat'], ['lantern', 'kite'], ['tet', 'mid-autumn festival'], ['chopsticks', 'spoon'],
    ['xe om', 'cyclo'], ['da nang', 'nha trang'], ['hoi an', 'hue'], ['dragon', 'phoenix'], ['water puppet', 'shadow puppet'],
    ['sticky rice', 'fried rice'], ['fish sauce', 'soy sauce'], ['durian', 'jackfruit'], ['lychee', 'longan'], ['rambutan', 'dragon fruit'],
    ['mooncake', 'banh chung'], ['ramen', 'udon'], ['samurai', 'ninja'], ['rice field', 'tea hill'], ['bamboo', 'lotus'],
    ['street food', 'night market'], ['bun rieu', 'hu tieu'], ['banh xeo', 'pancake'], ['goi cuon', 'spring roll']
  ] }
];
