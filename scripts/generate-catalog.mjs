import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const photoRoot = path.resolve('Zdjęcia');
const output = path.resolve('src/data/catalog.json');

const details = {
  bajki: { name: 'Bajki', icon: 'book-open', color: '#b48cff', group: 'Opowieści' },
  flagi: { name: 'Flagi świata', icon: 'flag', color: '#ff7b82', group: 'Świat' },
  gry: { name: 'Gry', icon: 'gamepad-2', color: '#58d6bb', group: 'Rozrywka' },
  historia: { name: 'Historia', icon: 'landmark', color: '#e5b85c', group: 'Wiedza' },
  internet: { name: 'Internet', icon: 'globe-2', color: '#64b9ff', group: 'Technologia' },
  kosmos: { name: 'Kosmos', icon: 'orbit', color: '#89a1ff', group: 'Wiedza' },
  logo: { name: 'Rozpoznaj logo', icon: 'shapes', color: '#ffb86b', group: 'Rozrywka' },
  matma: { name: 'Matematyka', icon: 'calculator', color: '#75d9e8', group: 'Wiedza' },
  owady: { name: 'Owady', icon: 'bug', color: '#a5d978', group: 'Przyroda' },
  owoce: { name: 'Owoce', icon: 'apple', color: '#ff9d67', group: 'Przyroda' },
  potrawy: { name: 'Jedzenie', icon: 'utensils-crossed', color: '#ff7899', group: 'Smaki' },
  sport: { name: 'Sport', icon: 'trophy', color: '#5bd7c4', group: 'Ruch' },
  warzywa: { name: 'Warzywa', icon: 'carrot', color: '#b5d96c', group: 'Przyroda' },
  youtube: { name: 'YouTube i twórcy', icon: 'youtube', color: '#fa6e79', group: 'Internet' },
  zawody: { name: 'Zawody', icon: 'briefcase-business', color: '#76a9fa', group: 'Ludzie' },
};

const polishAnswers = {
  bajki: {
    little_red_riding_hood: 'Czerwony Kapturek', hansel_and_gretel: 'Jaś i Małgosia',
    sleeping_beauty: 'Śpiąca Królewna', the_three_little_pigs: 'Trzy małe świnki',
    the_ugly_duckling: 'Brzydkie kaczątko', the_little_mermaid: 'Mała Syrenka',
    alice_s_adventures_in_wonderland: 'Alicja w Krainie Czarów',
    the_wonderful_wizard_of_oz: 'Czarnoksiężnik z Krainy Oz', puss_in_boots: 'Kot w butach',
    the_frog_prince: 'Żabi król', beauty_and_the_beast: 'Piękna i Bestia',
    the_nutcracker: 'Dziadek do orzechów', winnie_the_pooh: 'Kubuś Puchatek',
    robin_hood: 'Robin Hood', the_tortoise_and_the_hare: 'Żółw i zając',
    rumpelstiltskin: 'Karzełek Rumpelsztyk', the_princess_and_the_pea: 'Księżniczka na ziarnku grochu',
    the_little_red_hen: 'Mała czerwona kurka', the_velveteen_rabbit: 'Pluszowy królik',
    the_wind_in_the_willows: 'O czym szumią wierzby', the_wonderful_adventures_of_nils: 'Cudowna podróż',
    cinderella: 'Kopciuszek', snow_white: 'Królewna Śnieżka', rapunzel: 'Roszpunka',
    goldilocks_and_the_three_bears: 'Złotowłosa i trzy misie', fairy_tale: 'Baśń',
    fable: 'Bajka z morałem', bluebeard: 'Sinobrody', the_goose_girl: 'Gęsiareczka',
  },
  flagi: {
    flag_of_poland: 'Polska', flag_of_the_united_states: 'Stany Zjednoczone',
    flag_of_france: 'Francja', flag_of_germany: 'Niemcy', flag_of_italy: 'Włochy',
    flag_of_spain: 'Hiszpania', flag_of_japan: 'Japonia', flag_of_china: 'Chiny',
    flag_of_brazil: 'Brazylia', flag_of_canada: 'Kanada', flag_of_mexico: 'Meksyk',
    flag_of_australia: 'Australia', flag_of_india: 'Indie', flag_of_russia: 'Rosja',
    flag_of_ukraine: 'Ukraina', flag_of_switzerland: 'Szwajcaria', flag_of_greece: 'Grecja',
    flag_of_sweden: 'Szwecja', flag_of_the_netherlands: 'Holandia', flag_of_turkey: 'Turcja',
    flag_of_egypt: 'Egipt', flag_of_south_africa: 'Republika Południowej Afryki',
    flag_of_argentina: 'Argentyna', flag_of_south_korea: 'Korea Południowa',
    flag_of_north_korea: 'Korea Północna', flag_of_saudi_arabia: 'Arabia Saudyjska',
    flag_of_israel: 'Izrael', flag_of_portugal: 'Portugalia', flag_of_ireland: 'Irlandia',
    flag_of_norway: 'Norwegia',
  },
  gry: {
    chess: 'Szachy', poker: 'Poker', playing_card: 'Karta do gry', tic_tac_toe: 'Kółko i krzyżyk',
    go_game: 'Go', backgammon: 'Tryktrak', dominoes: 'Domino', mahjong: 'Mahjong',
    scrabble: 'Scrabble', monopoly_game: 'Monopoly', jigsaw_puzzle: 'Puzzle', crossword: 'Krzyżówka',
    sudoku: 'Sudoku', bowling: 'Kręgle', hopscotch: 'Gra w klasy', hide_and_seek: 'Chowany',
    tag_game: 'Berek', checkers: 'Warcaby', cribbage: 'Cribbage', rummy: 'Remik',
    solitaire: 'Pasjans', dice: 'Kości', darts: 'Rzutki', battleship_game: 'Okręty',
    rubik_s_cube: 'Kostka Rubika', video_game_console: 'Konsola do gier',
    game_controller: 'Pad do gry', arcade_game: 'Automat do gier', pinball: 'Pinball', lego: 'LEGO',
  },
  historia: {
    ancient_egypt: 'Starożytny Egipt', great_wall_of_china: 'Wielki Mur Chiński',
    colosseum: 'Koloseum', roman_empire: 'Cesarstwo Rzymskie', mona_lisa: 'Mona Lisa',
    renaissance: 'Renesans', napoleon: 'Napoleon', julius_caesar: 'Juliusz Cezar',
    cleopatra: 'Kleopatra', vikings: 'Wikingowie', samurai: 'Samurajowie',
    world_war_i: 'I wojna światowa', world_war_ii: 'II wojna światowa',
    berlin_wall: 'Mur Berliński', statue_of_liberty: 'Statua Wolności',
    eiffel_tower: 'Wieża Eiffla', taj_mahal: 'Tadź Mahal', machu_picchu: 'Machu Picchu',
    acropolis_of_athens: 'Akropol w Atenach', stonehenge: 'Stonehenge',
    terracotta_army: 'Armia terakotowa', american_civil_war: 'Wojna secesyjna',
    french_revolution: 'Rewolucja francuska', maya_civilization: 'Cywilizacja Majów',
    aztec_empire: 'Imperium Azteków', knight: 'Rycerz', leonardo_da_vinci: 'Leonardo da Vinci',
    queen_victoria: 'Królowa Wiktoria', printing_press: 'Prasa drukarska',
    great_fire_of_london: 'Wielki pożar Londynu',
  },
  internet: {
    internet: 'Internet', world_wide_web: 'World Wide Web', website: 'Strona internetowa',
    web_browser: 'Przeglądarka internetowa', google_search: 'Wyszukiwarka Google',
    wi_fi: 'Wi-Fi', ethernet: 'Ethernet', modem: 'Modem', wireless_router: 'Router Wi-Fi',
    laptop: 'Laptop', smartphone: 'Smartfon', email: 'E-mail', social_media: 'Media społecznościowe',
    search_engine: 'Wyszukiwarka', google_chrome: 'Google Chrome', wikipedia: 'Wikipedia',
    instagram: 'Instagram', qr_code: 'Kod QR', cloud_computing: 'Chmura obliczeniowa',
    data_center: 'Centrum danych', webcam: 'Kamera internetowa', computer_keyboard: 'Klawiatura',
    fiber_optic_communication: 'Światłowód', http: 'HTTP', usb_flash_drive: 'Pendrive',
    web_hosting_service: 'Hosting stron', computer_mouse: 'Mysz komputerowa',
    computer_network: 'Sieć komputerowa', internet_service_provider: 'Dostawca internetu',
    web_server: 'Serwer WWW',
  },
  kosmos: {
    solar_system: 'Układ Słoneczny', sun: 'Słońce', moon: 'Księżyc', mars: 'Mars',
    jupiter: 'Jowisz', saturn: 'Saturn', venus: 'Wenus', mercury_planet: 'Merkury',
    uranus: 'Uran', neptune: 'Neptun', pluto: 'Pluton', milky_way: 'Droga Mleczna',
    andromeda_galaxy: 'Galaktyka Andromedy', nebula: 'Mgławica', black_hole: 'Czarna dziura',
    space_shuttle: 'Wahadłowiec kosmiczny', hubble_space_telescope: 'Teleskop Hubble’a',
    james_webb_space_telescope: 'Kosmiczny Teleskop Jamesa Webba',
    international_space_station: 'Międzynarodowa Stacja Kosmiczna', apollo_11: 'Apollo 11',
    saturn_v: 'Rakieta Saturn V', astronaut: 'Astronauta', rocket: 'Rakieta',
    comet: 'Kometa', asteroid: 'Asteroida', solar_eclipse: 'Zaćmienie Słońca',
    aurora: 'Zorza polarna', meteor_shower: 'Rój meteorów', galaxy: 'Galaktyka', exoplanet: 'Egzoplaneta',
  },
  logo: {
    apple: 'Apple', chrome: 'Chrome', mcdonalds: 'McDonald’s', mercedes: 'Mercedes-Benz',
    adidas: 'Adidas', android: 'Android', firefox: 'Firefox', linux: 'Linux', windows: 'Windows',
    facebook: 'Facebook', instagram: 'Instagram', mastercard: 'Mastercard', puma: 'Puma',
    target: 'Target', playstation: 'PlayStation', spotify: 'Spotify', telegram: 'Telegram',
    tiktok: 'TikTok', whatsapp: 'WhatsApp', audi: 'Audi', mitsubishi: 'Mitsubishi',
    shell: 'Shell', toyota: 'Toyota', youtube: 'YouTube', edge: 'Microsoft Edge', nike: 'Nike',
    pinterest: 'Pinterest', snapchat: 'Snapchat', reddit: 'Reddit', chevrolet: 'Chevrolet',
    bmw: 'BMW', volkswagen: 'Volkswagen', discord: 'Discord', twitch: 'Twitch',
    googleplay: 'Google Play', gmail: 'Gmail', twitter: 'Twitter / X', dominos: 'Domino’s',
    pepsi: 'Pepsi', olympicrings: 'Koła olimpijskie', paramount: 'Paramount', nasa: 'NASA',
    bluetooth: 'Bluetooth', wifi: 'Wi-Fi', starbucks: 'Starbucks', googleg: 'Google',
    wordpress: 'WordPress', skype: 'Skype', duolingo: 'Duolingo', walmart: 'Walmart',
  },
  matma: {
    abacus: 'Liczydło', calculator: 'Kalkulator', ruler: 'Linijka', infinity: 'Nieskończoność',
    golden_ratio: 'Złota proporcja', fractal: 'Fraktal', triangle: 'Trójkąt', square: 'Kwadrat',
    circle: 'Koło', cube: 'Sześcian', sphere: 'Kula', tetrahedron: 'Czworościan',
    pythagorean_theorem: 'Twierdzenie Pitagorasa', graph_of_a_function: 'Wykres funkcji',
    cartesian_coordinate_system: 'Układ współrzędnych', fraction: 'Ułamek',
    fibonacci_sequence: 'Ciąg Fibonacciego', prime_number: 'Liczba pierwsza',
    probability: 'Prawdopodobieństwo', dice: 'Kostki do gry', clock_face: 'Tarcza zegara',
    multiplication_table: 'Tabliczka mnożenia', möbius_strip: 'Wstęga Möbiusa',
    klein_bottle: 'Butelka Kleina', tessellation: 'Mozaika matematyczna', venn_diagram: 'Diagram Venna',
    symmetry: 'Symetria', sine_wave: 'Sinusoida', parabola: 'Parabola',
    napier_s_bones: 'Pałeczki Napiera',
  },
  owady: {
    honey_bee: 'Pszczoła miodna', monarch_butterfly: 'Monarcha', dragonfly: 'Ważka',
    grasshopper: 'Konik polny', ant: 'Mrówka', housefly: 'Mucha domowa', mosquito: 'Komar',
    cockroach: 'Karaluch', beetle: 'Chrząszcz', firefly: 'Świetlik', wasp: 'Osa',
    hornet: 'Szerszeń', moth: 'Ćma', caterpillar: 'Gąsienica', cicada: 'Cykada',
    cricket_insect: 'Świerszcz', termite: 'Termit', flea: 'Pchła', bed_bug: 'Pluskwa',
    dung_beetle: 'Żuk gnojowy', bumblebee: 'Trzmiel', butterfly: 'Motyl',
    weevil: 'Ryjkowiec', aphid: 'Mszyca', earwig: 'Skorek', mayfly: 'Jętka',
    walking_stick: 'Patyczak', hercules_beetle: 'Herkules', paper_wasp: 'Osa papierowa',
    tsetse_fly: 'Mucha tse-tse',
  },
  potrawy: {
    pizza: 'Pizza', hamburger: 'Hamburger', sushi: 'Sushi', french_fries: 'Frytki',
    taco: 'Taco', spaghetti: 'Spaghetti', lasagna: 'Lasagne', paella: 'Paella',
    curry: 'Curry', fried_chicken: 'Smażony kurczak', hot_dog: 'Hot dog',
    pancake: 'Naleśnik', waffle: 'Gofr', ice_cream: 'Lody', chocolate_cake: 'Ciasto czekoladowe',
    doughnut: 'Pączek', croissant: 'Croissant', sandwich: 'Kanapka', dumpling: 'Pierożek',
    ramen: 'Ramen', pho: 'Zupa pho', borscht: 'Barszcz', pierogi: 'Pierogi',
    fish_and_chips: 'Ryba z frytkami', kebab: 'Kebab', falafel: 'Falafel',
    hummus: 'Hummus', salad: 'Sałatka', omelette: 'Omlet', steak: 'Stek',
  },
  sport: {
    association_football: 'Piłka nożna', basketball: 'Koszykówka', tennis: 'Tenis',
    volleyball: 'Siatkówka', baseball: 'Baseball', cricket: 'Krykiet', rugby_union: 'Rugby',
    golf: 'Golf', boxing: 'Boks', ice_hockey: 'Hokej na lodzie',
    road_bicycle_racing: 'Kolarstwo szosowe', gymnastics: 'Gimnastyka',
    skateboarding: 'Jazda na deskorolce', surfing: 'Surfing', badminton: 'Badminton',
    table_tennis: 'Tenis stołowy', wrestling: 'Zapasy', judo: 'Judo', karate: 'Karate',
    archery: 'Łucznictwo', fencing: 'Szermierka', rowing_sport: 'Wioślarstwo',
    american_football: 'Futbol amerykański', formula_one: 'Formuła 1',
    horse_racing: 'Wyścigi konne', marathon: 'Maraton', basketball_court: 'Boisko do koszykówki',
    olympic_games: 'Igrzyska olimpijskie', cycling: 'Kolarstwo', diving_sport: 'Skoki do wody',
  },
  youtube: {
    youtube: 'YouTube', mrbeast: 'MrBeast', mark_rober: 'Mark Rober', dude_perfect: 'Dude Perfect',
    marques_brownlee: 'Marques Brownlee', smosh: 'Smosh', vsauce: 'Vsauce',
    casey_neistat: 'Casey Neistat', logan_paul: 'Logan Paul', ksi: 'KSI',
    emma_chamberlain: 'Emma Chamberlain', lilly_singh: 'Lilly Singh',
    james_charles: 'James Charles', zach_king: 'Zach King', rebecca_black: 'Rebecca Black',
    pewdiepie: 'PewDiePie', david_dobrik: 'David Dobrik', philip_defranco: 'Philip DeFranco',
    markiplier: 'Markiplier', jacksepticeye: 'Jacksepticeye', dantdm: 'DanTDM',
    dream_youtuber: 'Dream', technoblade: 'Technoblade', michelle_phan: 'Michelle Phan',
    ishowspeed: 'IShowSpeed', keyboard_cat: 'Kot klawiszowy',
    double_rainbow_viral_video: 'Podwójna tęcza', grumpy_cat: 'Marudny kot',
    rick_astley: 'Rick Astley', krzysztof_gonciarz: 'Krzysztof Gonciarz',
    blowek: 'Blowek', wersow: 'Wersow', sylwester_wardęga: 'Sylwester Wardęga',
    boxdel: 'Boxdel', young_multi: 'Young Multi', young_leosia: 'Young Leosia',
    ewa_grzelakowska_kostoglu: 'Ewa Grzelakowska-Kostoglu', wojciech_gola: 'Wojciech Gola',
    radosław_kotarski: 'Radosław Kotarski', karolina_czarnecka: 'Karolina Czarnecka',
    tvn: 'TVN', fame_mma: 'FAME MMA', high_league: 'High League',
    prime_show_mma: 'Prime Show MMA', friz: 'Friz', stuu: 'Stuu',
    mini_majk: 'Mini Majk', łatwogang: 'Łatwogang', ekipa_friza: 'Ekipa Friza',
  },
  zawody: {
    police_officer: 'Policjant', firefighter: 'Strażak', teacher: 'Nauczyciel',
    chef: 'Kucharz', farmer: 'Rolnik', astronaut: 'Astronauta',
    construction_worker: 'Pracownik budowlany', auto_mechanic: 'Mechanik samochodowy',
    baker: 'Piekarz', artist: 'Artysta', musician: 'Muzyk', scientist: 'Naukowiec',
    engineer: 'Inżynier', dentist: 'Dentysta', veterinarian: 'Weterynarz',
    judge: 'Sędzia', soldier: 'Żołnierz', paramedic: 'Ratownik medyczny',
    electrician: 'Elektryk', plumber: 'Hydraulik', hairdresser: 'Fryzjer',
    photographer: 'Fotograf', bus_driver: 'Kierowca autobusu', fisherman: 'Rybak',
    mail_carrier: 'Listonosz', librarian: 'Bibliotekarz', cashier: 'Kasjer',
    programmer: 'Programista', architect: 'Architekt', barber: 'Barber',
  },
  owoce: {
    apple: 'Jabłko', banana: 'Banan', orange_fruit: 'Pomarańcza', strawberry: 'Truskawka',
    grape: 'Winogrona', watermelon: 'Arbuz', pineapple: 'Ananas', mango: 'Mango',
    pear: 'Gruszka', peach: 'Brzoskwinia', cherry: 'Wiśnie', lemon: 'Cytryna',
    lime_fruit: 'Limonka', blueberry: 'Borówka amerykańska', raspberry: 'Malina',
    blackberry: 'Jeżyna', coconut: 'Kokos', avocado: 'Awokado', papaya: 'Papaja',
    pomegranate: 'Granat', plum: 'Śliwka', apricot: 'Morela', grapefruit: 'Grejpfrut',
    mandarin_orange: 'Mandarynka', cantaloupe: 'Kantalupa', fig: 'Figa', guava: 'Guawa',
    dragon_fruit: 'Smoczy owoc', lychee: 'Liczi', cranberry: 'Żurawina', persimmon: 'Persymona',
    jackfruit: 'Jackfruit', kumquat: 'Kumkwat', durian: 'Durian', olive: 'Oliwka',
    gooseberry: 'Agrest', blackcurrant: 'Czarna porzeczka', redcurrant: 'Czerwona porzeczka',
    quince: 'Pigwa', breadfruit: 'Chlebowiec', loquat: 'Nieśplik', clementine: 'Klementynka',
    soursop: 'Flaszowiec miękkociernisty', longan: 'Longan', bilberry: 'Borówka czarna',
    kiwifruit: 'Kiwi', mangosteen: 'Mangostan', jujube: 'Głożyna', feijoa: 'Fijoa',
    rambutan: 'Rambutan',
  },
  warzywa: {
    potato: 'Ziemniak', tomato: 'Pomidor', cucumber: 'Ogórek', carrot: 'Marchew',
    broccoli: 'Brokuł', cauliflower: 'Kalafior', onion: 'Cebula', garlic: 'Czosnek',
    cabbage: 'Kapusta', lettuce: 'Sałata', spinach: 'Szpinak', bell_pepper: 'Papryka',
    chili_pepper: 'Papryczka chili', eggplant: 'Bakłażan', zucchini: 'Cukinia',
    pumpkin: 'Dynia', sweet_corn: 'Kukurydza', pea: 'Groszek', green_bean: 'Fasolka szparagowa',
    radish: 'Rzodkiewka', beetroot: 'Burak', turnip: 'Rzepa', celery: 'Seler',
    leek: 'Por', sweet_potato: 'Batata', artichoke: 'Karczoch', kale: 'Jarmuż',
    brussels_sprout: 'Brukselka', okra: 'Okra', ginger: 'Imbir', mushroom: 'Grzyb',
    parsnip: 'Pasternak', fennel: 'Koper włoski', bok_choy: 'Pak choi', watercress: 'Rukiew wodna',
    shallot: 'Szalotka', celeriac: 'Seler korzeniowy', kohlrabi: 'Kalarepa', chayote: 'Kolczoch',
    yam_vegetable: 'Ignam',
  },
};

function answerFor(category, file) {
  const stem = path.basename(file, path.extname(file)).replace(/^\d+_/, '');
  const key = stem.toLowerCase();
  const translated = polishAnswers[category]?.[key];
  if (translated) return translated;
  const words = stem.replaceAll('_', ' ').replaceAll("'s", '’s').trim();
  if (/^flag of /i.test(words)) return 'Flaga ' + words.replace(/^flag of /i, '');
  return words ? words[0].toLocaleUpperCase('pl-PL') + words.slice(1).replace(/ ([a-z])/g, (_, c) => ' ' + c.toLocaleUpperCase('pl-PL')) : file;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ',') {
      row.push(cell);
      cell = '';
    } else if (character === '\n') {
      row.push(cell.replace(/\r$/, ''));
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ''));
    if (row.some(Boolean)) rows.push(row);
  }
  if (!rows.length) return new Map();
  const headers = rows.shift().map((header) => header.replace(/^\uFEFF/, ''));
  return new Map(rows.map((values) => [values[1]?.replaceAll('\\', '/'), Object.fromEntries(headers.map((header, index) => [header, values[index] || '']))]));
}

const creditsByFile = parseCsv(await readFile(path.join(photoRoot, 'attribution.csv'), 'utf8'));
const safeUrl = (value) => /^https?:\/\//i.test(String(value || '').trim()) ? String(value).trim().slice(0, 500) : '';

await mkdir(path.dirname(output), { recursive: true });

const entries = [];
for (const category of Object.keys(details)) {
  const files = (await readdir(path.join(photoRoot, category), { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(jpe?g|png|webp|gif)$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const info = details[category];
  entries.push({
    id: category,
    name: info.name,
    icon: info.icon,
    color: info.color,
    group: info.group,
    count: files.length,
    items: files.map((file, index) => {
      const source = creditsByFile.get(category + '/' + file) || {};
      return {
        id: category + '-' + index.toString(36) + '-' + file.replace(/\W/g, '').slice(0, 10),
        filename: file,
        answer: answerFor(category, file),
        image: category + '/' + file,
        credit: {
          artist: String(source.Artist || '').trim().slice(0, 180),
          license: String(source.License || '').trim().slice(0, 100),
          licenseUrl: safeUrl(source.LicenseUrl),
          sourcePage: safeUrl(source.SourcePage),
          commonsFile: safeUrl(source.CommonsFile),
        },
      };
    }),
  });
}

await writeFile(output, JSON.stringify(entries, null, 2) + '\n', 'utf8');
console.log('Catalog prepared: ' + entries.length + ' categories, ' + entries.reduce((sum, item) => sum + item.items.length, 0) + ' images.');
