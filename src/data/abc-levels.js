/**
 * ABC & 123 Dash — 7 Themed Pre-Reader Worlds (Ages 3-6)
 * Covers Letters A-Z, Uppercase/Lowercase, Numbers 1-20, Visual Counting,
 * Beginning Phonics Sounds, and Missing Sequences!
 */

function makeQuips(name, extra) {
  return [
    ...extra,
    "I like hamburgers! Can you tap the right letter before I catch you?!",
    `Wait up! ${name} wants to play a silly ABC race!`,
    "Hehehe! My fluffy feet are waddling right behind you!",
    "Hold still! Did you drop a giant gummy bear?!",
    "Ready, set, GIGGLE! Let's count and tap together!",
    "Oh boy! I love letters, numbers, and cheeseburgers!",
    "Bet you can't find the right button before I boop you!"
  ];
}

function makeDefeatQuips(name) {
  return [
    `Aww man! You're way too smart and speedy for ${name}!`,
    "Hmph! My little paws got tired—you know your ABCs and 123s!",
    "No fair! You tapped every single one right! I'm pouting now!",
    `Whoa! ${name} needs a snack break after that race!`
  ];
}

const LETTER_ICONS = {
  A: { word: "Apple", icon: "🍎" },
  B: { word: "Bear", icon: "🐻" },
  C: { word: "Cat", icon: "🐱" },
  D: { word: "Duck", icon: "🦆" },
  E: { word: "Elephant", icon: "🐘" },
  F: { word: "Frog", icon: "🐸" },
  G: { word: "Grapes", icon: "🍇" },
  H: { word: "Hamburger", icon: "🍔" },
  I: { word: "Ice Cream", icon: "🍦" },
  J: { word: "Jellyfish", icon: "🪼" },
  K: { word: "Kite", icon: "🪁" },
  L: { word: "Lion", icon: "🦁" },
  M: { word: "Monkey", icon: "🐵" },
  N: { word: "Nest", icon: "🪺" },
  O: { word: "Octopus", icon: "🐙" },
  P: { word: "Pizza", icon: "🍕" },
  Q: { word: "Queen", icon: "👑" },
  R: { word: "Rainbow", icon: "🌈" },
  S: { word: "Star", icon: "⭐" },
  T: { word: "Turtle", icon: "🐢" },
  U: { word: "Umbrella", icon: "☂️" },
  V: { word: "Volcano", icon: "🌋" },
  W: { word: "Whale", icon: "🐋" },
  X: { word: "X-ray", icon: "🩻" },
  Y: { word: "Yarn", icon: "🧶" },
  Z: { word: "Zebra", icon: "🦓" }
};

const COUNT_ICONS = ["⭐", "🍎", "🦆", "🍪", "🐝", "🎈", "🍓"];

function formatCountIcons(icon, n) {
  if (n <= 5) return icon.repeat(n);
  return `${icon.repeat(5)}\n${icon.repeat(n - 5)}`;
}

const PHONICS_ITEMS = Object.entries(LETTER_ICONS).map(([letter, info]) => ({
  letter,
  word: info.word,
  icon: info.icon
}));

function pickDistinct(pool, correct, count = 4) {
  const others = pool.filter((x) => x !== correct);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const choices = [correct, ...others.slice(0, count - 1)];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}

const _abcBags = new Map();
const _abcLast = new Map();
function drawAbcItem(bagKey, pool) {
  let bag = _abcBags.get(bagKey);
  if (!bag || bag.length === 0) {
    bag = [...pool];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const prev = _abcLast.get(bagKey);
    if (bag.length > 1 && bag[bag.length - 1] === prev) {
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    _abcBags.set(bagKey, bag);
  }
  const item = bag.pop();
  _abcLast.set(bagKey, item);
  return item;
}

export function generateAbcQuestion(levelId) {
  if (levelId === "nursery") {
    const useNum = Math.random() < 0.45;
    if (useNum) {
      const pool = ["1", "2", "3", "4", "5"];
      const ans = drawAbcItem("nursery_num", pool);
      const icon = drawAbcItem("count_icon", COUNT_ICONS);
      return {
        prompt: `Count & tap the number!`,
        spoken: `Count them! Tap the number ${ans}!`,
        visual: formatCountIcons(icon, Number(ans)),
        answer: ans,
        choices: pickDistinct(pool, ans, 4)
      };
    }
    const pool = ["A", "B", "C", "D", "E"];
    const ch = drawAbcItem("nursery_let", pool);
    const info = LETTER_ICONS[ch];
    return {
      prompt: `Find the letter for this picture!`,
      spoken: `Tap the letter ${ch}, like ${info.word}!`,
      visual: info.icon,
      answer: ch,
      choices: pickDistinct(pool, ch, 4)
    };
  }

  if (levelId === "toybox") {
    const useNum = Math.random() < 0.45;
    if (useNum) {
      const pool = ["6", "7", "8", "9", "10"];
      const ans = drawAbcItem("toybox_num", pool);
      const icon = drawAbcItem("count_icon", COUNT_ICONS);
      return {
        prompt: `Count & tap the number!`,
        spoken: `Count them! Find the number ${ans}!`,
        visual: formatCountIcons(icon, Number(ans)),
        answer: ans,
        choices: pickDistinct(pool, ans, 4)
      };
    }
    const pool = ["F", "G", "H", "I", "J", "K", "L", "M"];
    const ans = drawAbcItem("toybox_let", pool);
    const info = LETTER_ICONS[ans];
    return {
      prompt: `Find the letter for this picture!`,
      spoken: `Tap the letter ${ans}, like ${info.word}!`,
      visual: info.icon,
      answer: ans,
      choices: pickDistinct(pool, ans, 4)
    };
  }

  if (levelId === "playground") {
    const pool = ["N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];
    const ans = drawAbcItem("playground_let", pool);
    const info = LETTER_ICONS[ans];
    return {
      prompt: `Find the letter for this picture!`,
      spoken: `Tap the letter ${ans}, like ${info.word}!`,
      visual: info.icon,
      answer: ans,
      choices: pickDistinct(pool, ans, 4)
    };
  }

  if (levelId === "classroom") {
    const letters = "ABCDEFGHJKLMNPQRSTWYZ".split("");
    const upper = drawAbcItem("classroom_let", letters);
    const lower = upper.toLowerCase();
    const info = LETTER_ICONS[upper];
    return {
      prompt: `Match big ${upper} to its little letter!`,
      spoken: `Match big ${upper}, like ${info.word}, to its little letter!`,
      visual: `${info.icon}  ${upper}  →  ?`,
      answer: lower,
      choices: pickDistinct(letters.map((l) => l.toLowerCase()), lower, 4)
    };
  }

  if (levelId === "snacks") {
    const count = drawAbcItem("snacks_cnt", [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const icon = drawAbcItem("snacks_icon", ["🍔", "⭐", "🦆", "🍎", "🍪", "🍓", "🎈"]);
    const pool = Array.from({ length: 14 }, (_, i) => String(i + 1));
    return {
      prompt: `Count them! How many?`,
      spoken: `Count the pictures! How many do you see?`,
      visual: count <= 6 ? icon.repeat(count) : `${icon.repeat(6)}\n${icon.repeat(count - 6)}`,
      answer: String(count),
      choices: pickDistinct(pool, String(count), 4)
    };
  }

  if (levelId === "forest") {
    const item = drawAbcItem("forest_phonics", PHONICS_ITEMS);
    return {
      prompt: `Which letter starts this picture?`,
      spoken: `Which letter starts ${item.word}?`,
      visual: item.icon,
      answer: item.letter,
      choices: pickDistinct(PHONICS_ITEMS.map((p) => p.letter), item.letter, 4)
    };
  }

  // Level 7: Alphabet Castle (missing sequence)
  const useNum = drawAbcItem("castle_mode", [true, false]);
  if (useNum) {
    const starts = Array.from({ length: 15 }, (_, i) => i + 2);
    const start = drawAbcItem("castle_num_start", starts);
    const ans = String(start + 2);
    const pool = Array.from({ length: 20 }, (_, i) => String(i + 1));
    return {
      prompt: `What number is missing?`,
      spoken: `What number comes next? ${start}, ${start + 1}, blank, ${start + 3}!`,
      visual: `${start}, ${start + 1}, [ ? ], ${start + 3}`,
      answer: ans,
      choices: pickDistinct(pool, ans, 4)
    };
  }
  const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const indices = Array.from({ length: alpha.length - 4 }, (_, i) => i);
  const idx = drawAbcItem("castle_alpha_idx", indices);
  const ans = alpha[idx + 2];
  return {
    prompt: `What letter is missing?`,
    spoken: `What letter is missing? ${alpha[idx]}, ${alpha[idx + 1]}, blank, ${alpha[idx + 3]}!`,
    visual: `${alpha[idx]}, ${alpha[idx + 1]}, [ ? ], ${alpha[idx + 3]}`,
    answer: ans,
    choices: pickDistinct(alpha, ans, 4)
  };
}

export const LEVELS = [
  {
    id: "nursery", index: 0, number: 1, name: "Nursery Blocks", subtitle: "A–E & 1–5",
    focus: "Letters A–E & Numbers 1–5", speedLabel: "Super Gentle", questionsNeeded: 5, paceSec: 36,
    mazeW: 13, mazeH: 11, monsterCount: 3,
    tileset: "./assets/tiles/nursery_tiles.png", bgm: "./assets/music/nursery.mp3",
    palette: { floor: "#fdf4e3", floorAlt: "#f6e7cc", wall: "#f5a7b8", wallAlt: "#8fd3c8", wallTop: "#ffe08a", wallStroke: "#4a3b52", propPrimary: "#7ec8e3", propSecondary: "#ffd166", trackBg: "#fff6e8", trackStripe: "#fde6d2", trackFloor: "#e3c598", trackCurb: "#c99e6b", badgeBg: "#ff8fab" },
    monsters: [
      { id: "sleepy-teddy", name: "Sleepy Teddy", sprite: "./assets/sprites/monsters/sleepy-teddy.png", color: "#a86b3e", accent: "#5e9ed6", pitch: 240, caughtLabel: "BEAR HUG!", quips: makeQuips("Sleepy Teddy", ["A is for Apple, B is for Bear Hug!", "One, two, three—let's play!", "My nightcap loves ABCs!"]), defeatQuips: makeDefeatQuips("Sleepy Teddy") },
      { id: "bouncy-duck", name: "Bouncy Duckling", color: "#ffd43b", accent: "#ff8800", pitch: 520, caughtLabel: "QUACK!", quips: makeQuips("Bouncy Duckling", ["Quack! D is for Duckling!", "Count my feathers: 1, 2, 3!", "Waddle race!"]), defeatQuips: makeDefeatQuips("Bouncy Duckling") }
    ],
    boss: { id: "milk-boss", name: "Captain Milk Bottle", sprite: "./assets/sprites/monsters/giant-milk-bottle.png", color: "#eef6ff", accent: "#6ec1e4", pitch: 200, isBoss: true, caughtLabel: "NAP TIME!", quips: makeQuips("Captain Milk Bottle", ["Glug-glug! Show me A through E!", "Count to 5 to escape the Nursery!", "Super milk speed!"]), defeatQuips: makeDefeatQuips("Captain Milk Bottle") }
  },
  {
    id: "toybox", index: 1, number: 2, name: "Toybox Hall", subtitle: "F–M & 6–10",
    focus: "Letters F–M & Numbers 6–10", speedLabel: "Gentle", questionsNeeded: 5, paceSec: 34,
    mazeW: 15, mazeH: 11, monsterCount: 3,
    tileset: "./assets/tiles/elementary_tiles.png", bgm: "./assets/music/elementary.mp3",
    palette: { floor: "#f5f7fa", floorAlt: "#e9eff5", wall: "#63b3ed", wallAlt: "#f6ad55", wallTop: "#fbd38d", wallStroke: "#2b4263", propPrimary: "#f687b3", propSecondary: "#68d391", trackBg: "#ebf8ff", trackStripe: "#d6eeff", trackFloor: "#d9d2c5", trackCurb: "#9e9689", badgeBg: "#4299e1" },
    monsters: [
      { id: "crayon-imp", name: "Crayon Gremlin", color: "#ff6b6b", accent: "#ffd93d", pitch: 460, caughtLabel: "DOODLED!", quips: makeQuips("Crayon Gremlin", ["G is for Green Crayon!", "Can you find number 8?!", "Let's color and race!"]), defeatQuips: makeDefeatQuips("Crayon Gremlin") },
      { id: "hamster", name: "Hall Hamster", color: "#e6a15c", accent: "#fff1d0", pitch: 560, caughtLabel: "SQUEAK!", quips: makeQuips("Hall Hamster", ["H is for Hamster and Hamburger!", "Squeak! 6, 7, 8, 9, 10!", "Wheel turbo mode!"]), defeatQuips: makeDefeatQuips("Hall Hamster") }
    ],
    boss: { id: "backpack-boss", name: "Backpack Mimic", sprite: "./assets/sprites/monsters/backpack-mimic.png", color: "#e53e3e", accent: "#ecc94b", pitch: 280, isBoss: true, caughtLabel: "ZIPPED!", quips: makeQuips("Backpack Mimic", ["Zip-zip! Show me F through M!", "I packed 10 giant crayons!", "Bouncy backpack race!"]), defeatQuips: makeDefeatQuips("Backpack Mimic") }
  },
  {
    id: "playground", index: 2, number: 3, name: "Playground Maze", subtitle: "N–Z Letters",
    focus: "Letters N–Z (Full Alphabet)", speedLabel: "Steady", questionsNeeded: 6, paceSec: 34,
    mazeW: 17, mazeH: 13, monsterCount: 3,
    tileset: "./assets/tiles/highschool_tiles.png", bgm: "./assets/music/nursery.mp3",
    palette: { floor: "#f0f4f8", floorAlt: "#dfe7ef", wall: "#38b2ac", wallAlt: "#319795", wallTop: "#81e6d9", wallStroke: "#1d4044", propPrimary: "#f6ad55", propSecondary: "#fc8181", trackBg: "#e6fffa", trackStripe: "#c6f6d5", trackFloor: "#cbd5e0", trackCurb: "#718096", badgeBg: "#319795" },
    monsters: [
      { id: "taco", name: "Silly Taco", color: "#f6e05e", accent: "#e53e3e", pitch: 440, caughtLabel: "CRUNCHY!", quips: makeQuips("Silly Taco", ["T is for Taco Tuesday!", "Z is for Zooming!", "Extra salsa speed!"]), defeatQuips: makeDefeatQuips("Silly Taco") },
      { id: "ghost", name: "Swing Ghost", color: "#b2f5ea", accent: "#319795", pitch: 350, caughtLabel: "BOO!", quips: makeQuips("Swing Ghost", ["Oooooh! O is for Owl!", "Tag, you're IT!", "Floaty letter race!"]), defeatQuips: makeDefeatQuips("Swing Ghost") }
    ],
    boss: { id: "owl-boss", name: "Pop-Quiz Owl", sprite: "./assets/sprites/monsters/pop-quiz-owl.png", color: "#805ad5", accent: "#ecc94b", pitch: 270, isBoss: true, caughtLabel: "HOOT!", quips: makeQuips("Pop-Quiz Owl", ["Hoot! Show me N all the way to Z!", "My big glasses spot every letter!", "Flap-flap!"]), defeatQuips: makeDefeatQuips("Pop-Quiz Owl") }
  },
  {
    id: "classroom", index: 3, number: 4, name: "Big-Kid Classroom", subtitle: "Big & Little Letters",
    focus: "Uppercase ↔ Lowercase Matching", speedLabel: "Steady", questionsNeeded: 6, paceSec: 32,
    mazeW: 19, mazeH: 15, monsterCount: 4,
    tileset: "./assets/tiles/college_tiles.png", bgm: "./assets/music/elementary.mp3",
    palette: { floor: "#f5efe6", floorAlt: "#e8dfd1", wall: "#8c5a3c", wallAlt: "#6b4226", wallTop: "#c49a6c", wallStroke: "#3b2314", propPrimary: "#48bb78", propSecondary: "#ed8936", trackBg: "#fefcbf", trackStripe: "#faf089", trackFloor: "#cbb89d", trackCurb: "#8c6d46", badgeBg: "#b7791f" },
    monsters: [
      { id: "moth", name: "Lamp Moth", color: "#d6bcfa", accent: "#fbd38d", pitch: 480, caughtLabel: "FLUTTER!", quips: makeQuips("Lamp Moth", ["Big A, little a! Let's match!", "Ooh, shiny letters!", "Flutter race!"]), defeatQuips: makeDefeatQuips("Lamp Moth") },
      { id: "slime", name: "Noodle Slime", color: "#f6ad55", accent: "#fc8181", pitch: 350, caughtLabel: "SLURP!", quips: makeQuips("Noodle Slime", ["Can you match big B to little b?!", "Wiggly noodle race!", "Slurp-boing!"]), defeatQuips: makeDefeatQuips("Noodle Slime") }
    ],
    boss: { id: "espresso-boss", name: "Cocoa Cup Imp", sprite: "./assets/sprites/monsters/espresso-imp.png", color: "#744210", accent: "#f6e05e", pitch: 540, isBoss: true, caughtLabel: "COCOA ZOOM!", quips: makeQuips("Cocoa Cup Imp", ["Match those big and little letters!", "Warm cocoa turbo speed!", "Zoom-zoom!"]), defeatQuips: makeDefeatQuips("Cocoa Cup Imp") }
  },
  {
    id: "snacks", index: 4, number: 5, name: "Snack Counter", subtitle: "Count the Treats!",
    focus: "Visual Counting (1–14)", speedLabel: "Brisk", questionsNeeded: 6, paceSec: 32,
    mazeW: 21, mazeH: 15, monsterCount: 4,
    tileset: "./assets/tiles/workplace_tiles.png", bgm: "./assets/music/nursery.mp3",
    palette: { floor: "#edf2f7", floorAlt: "#e2e8f0", wall: "#667eea", wallAlt: "#5a67d8", wallTop: "#a3bffa", wallStroke: "#2c365e", propPrimary: "#48bb78", propSecondary: "#ecc94b", trackBg: "#e2e8f0", trackStripe: "#cbd5e0", trackFloor: "#a0aec0", trackCurb: "#4a5568", badgeBg: "#5a67d8" },
    monsters: [
      { id: "donut-bat", name: "Donut Bat", color: "#6b46c1", accent: "#f6ad55", pitch: 500, caughtLabel: "DONUT!", quips: makeQuips("Donut Bat", ["Count all the hamburgers before I eat them!", "Flap-flap! How many stars?!", "Snack counting time!"]), defeatQuips: makeDefeatQuips("Donut Bat") },
      { id: "jelly", name: "Jelly Blob", color: "#4fd1c5", accent: "#285e61", pitch: 340, caughtLabel: "BOING!", quips: makeQuips("Jelly Blob", ["Count fast—I'm bouncing!", "1, 2, 3, 4, 5 apples!", "Wiggle-count!"]), defeatQuips: makeDefeatQuips("Jelly Blob") }
    ],
    boss: { id: "goblin-boss", name: "Sticker Goblin", sprite: "./assets/sprites/monsters/printer-goblin.png", color: "#38a169", accent: "#e53e3e", pitch: 260, isBoss: true, caughtLabel: "STICKERED!", quips: makeQuips("Sticker Goblin", ["Count every single treat to beat me!", "I printed 100 shiny stars!", "Go-go-go!"]), defeatQuips: makeDefeatQuips("Sticker Goblin") }
  },
  {
    id: "forest", index: 5, number: 6, name: "Phonics Cavern", subtitle: "Beginning Sounds",
    focus: "Beginning Letter Sounds (A–Z)", speedLabel: "Brisk", questionsNeeded: 6, paceSec: 30,
    mazeW: 23, mazeH: 17, monsterCount: 4,
    tileset: "./assets/tiles/dungeon_tiles.png", bgm: "./assets/music/elementary.mp3",
    palette: { floor: "#d8d4cb", floorAlt: "#c9c4b8", wall: "#6b7280", wallAlt: "#4b5563", wallTop: "#9ca3af", wallStroke: "#1f2937", propPrimary: "#f59e0b", propSecondary: "#10b981", trackBg: "#374151", trackStripe: "#4b5563", trackFloor: "#9ca3af", trackCurb: "#6b7280", badgeBg: "#d97706" },
    monsters: [
      { id: "cheese-goblin", name: "Cheese Goblin", color: "#68d391", accent: "#ecc94b", pitch: 380, caughtLabel: "CHEESED!", quips: makeQuips("Cheese Goblin", ["Listen to the first sound of each word!", "C-C-Cheese! H-H-Hamburger!", "Sound it out!"]), defeatQuips: makeDefeatQuips("Cheese Goblin") },
      { id: "skeleton", name: "Polite Skeleton", color: "#f7fafc", accent: "#a0aec0", pitch: 410, caughtLabel: "RATTLED!", quips: makeQuips("Polite Skeleton", ["Pardon me, what letter starts Pizza?!", "Clack-clack! Listen closely!", "Splendid phonics!"]), defeatQuips: makeDefeatQuips("Polite Skeleton") }
    ],
    boss: { id: "dragon-boss", name: "Barnaby Dragon", sprite: "./assets/sprites/monsters/chubby-dragon.png", color: "#2f855a", accent: "#f6ad55", pitch: 180, isBoss: true, caughtLabel: "TOASTY HUG!", quips: makeQuips("Barnaby Dragon", ["RAWR! D is for Dragon!", "Listen to the starting sound and tap fast!", "Flame-grilled hamburgers!"]), defeatQuips: makeDefeatQuips("Barnaby Dragon") }
  },
  {
    id: "castle", index: 6, number: 7, name: "Alphabet Castle", subtitle: "Missing Sequences!",
    focus: "Missing Letters & Numbers (1–20 & A–Z)", speedLabel: "Champion", questionsNeeded: 7, paceSec: 30,
    mazeW: 25, mazeH: 19, monsterCount: 4,
    tileset: "./assets/tiles/vampire_tiles.png", bgm: "./assets/music/nursery.mp3",
    palette: { floor: "#3b2338", floorAlt: "#4a2c46", wall: "#742a4a", wallAlt: "#551e36", wallTop: "#b8326a", wallStroke: "#1a0b16", propPrimary: "#f6e05e", propSecondary: "#fc8181", trackBg: "#25142b", trackStripe: "#381d42", trackFloor: "#6b2d48", trackCurb: "#431a2d", badgeBg: "#c53030" },
    monsters: [
      { id: "velvet-bat", name: "Velvet Bat", color: "#553c9a", accent: "#fc8181", pitch: 560, caughtLabel: "FLAP!", quips: makeQuips("Velvet Bat", ["What comes next? 1, 2, 3, ...?!", "Squeak! Fill in the missing letter!", "Midnight ABCs!"]), defeatQuips: makeDefeatQuips("Velvet Bat") },
      { id: "butler", name: "Spooky Butler", color: "#2d3748", accent: "#edf2f7", pitch: 230, caughtLabel: "COCOA!", quips: makeQuips("Spooky Butler", ["A, B, blank, D—can you solve it?!", "Right this way, clever champion!", "Midnight pancakes!"]), defeatQuips: makeDefeatQuips("Spooky Butler") }
    ],
    boss: { id: "snackula-boss", name: "Count Snackula", sprite: "./assets/sprites/monsters/count-snackula.png", color: "#9b2c2c", accent: "#1a202c", pitch: 170, isBoss: true, caughtLabel: "SNACK TIME!", quips: makeQuips("Count Snackula", ["BWAHAHA! One, two, three—ah ah ah!", "Fill in the missing letters & numbers to win!", "I love counting hamburgers!"]), defeatQuips: makeDefeatQuips("Count Snackula") }
  }
];

export const LEVEL_MAP = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
export function getLevel(id) {
  return LEVEL_MAP[id] || LEVELS[0];
}
