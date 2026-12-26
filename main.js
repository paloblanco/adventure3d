// DELIVERY DOG: a small 3D platformer about picking things up, and delivering one of them.
//
// Controls: arrows / d-pad move, Z or space (O, button 4) jumps, X (button 5) spins.
//   Spin next to an object to lift it over your head. Press X again to throw it:
//   holding a direction tosses it that way; no direction slams it down under you and pops you up.
//   A spin in mid-air gives a small lift once per jump.
//
// How the code is laid out:
//   1. tuning numbers          5. collectibles: Star, Mailbox
//   2. asset numbers           6. objects: GameObject, Box, Package, PackageSpawn, Spring, Rock, Chicken, Heli, Gecko, Turtle, Bomb, Rocket, Launcher,
//                                 Button, Key, Lock
//   3. levels, cameras, signs  7. scenery: Door, Signpost, Decor, Puff
//   4. Entity and Player       8. physics, dust, camera, game flow, save data, _init/_update/_draw
//
// Everything in a level is an Entity in the `entities` list. Each frame calls updateEarly() on
// all of them, then update(), then updateLate(), then draw(): see _update and _draw at the bottom.
//
// Levels are scenes (Scene tab). Each scene places one map and vox markers; loadScene turns each
// marker into an entity by its vox number (see spawn()). Move a marker in the Scene tab to move the
// thing; add a marker to add one. Markers with no class of their own are drawn as scenery.

// ---------------------------------------------------------------- 1. tuning
// PACE scales how fast you (and what you throw) move, sideways and up and down. Gravity goes with
// its square, so jumps and throws keep their heights and distances: they just take longer.
// 1 is the original, quicker feel. CAM_SCALE brings every camera setting closer (1 = as written).
const PACE = 0.7
const CAM_SCALE = 0.7
const MOVE_SPEED = 0.09 * PACE // blocks per frame
const JUMP = 0.2 * PACE        // takeoff speed
const GRAVITY = 0.01 * PACE * PACE
const MAX_FALL = 0.35 * PACE
const GLIDE_FALL = 0.035 * PACE   // fastest fall while gliding with a chicken
const SPIN_FRAMES = 20
const SPIN_BOOST = 0.12 * PACE // upward speed from the first mid-air spin
const HIGH_JUMP = 0.26 * PACE  // takeoff speed of a jump started while spinning on the ground (clears 3 blocks)
const HIGH_JUMP_AIR = 0.5      // share of your normal sideways speed during a high jump
const SPIN_RING = 1.0          // how far out the spin's ring of sparkles reaches
const THROW_POP = 0.2 * PACE   // upward speed from slamming a held object down
const PICK_RANGE = 1.5         // how close (center to center) a spin reaches
const HURT_FRAMES = 60         // blinking, unhurtable time after a hit
const HURT_STUN_FRAMES = 20    // the beat after a hit, everything frozen but you scrambling, before you go back
const FALL_OUT_Y = -3          // below this you (or an object) are lost
const CHICKEN_SPEED = 0.04
const HELI_SPEED = 0.04         // a helicopter's patrol speed
const HELI_RANGE = 6           // how far it patrols from home
const HELI_FLOAT = 0.5         // how high above its marker's floor it flies
const GECKO_SPEED = 0.03        // a gecko's patrol speed along its wall
const GECKO_RANGE = 6          // how far it patrols from home
const CLIMB_SPEED = 0.06 * PACE   // climbing speed on a wall, holding a gecko
const CLIMB_POP = 0.16 * PACE  // upward speed when you climb over the top of a wall
const TURTLE_SPEED = 0.03       // a turtle's walking speed
const SHELL_SPEED = 0.16 * PACE   // a thrown shell's sliding speed
const SHELL_FRAMES = 6 * 60    // how long a thrown shell slides before the turtle climbs out
const BOMB_SPEED = 0.025       // a bomb's walking speed
const FUSE_FRAMES = 4 * 60     // a bomb blows up this long after you pick it up
const BOMB_RETURN = 2 * 60     // a blown-up bomb walks back in at its marker after this long
const SPRING_HEIGHT = 8.5      // landing on a spring throws your feet this high over its top (clears an 8-block wall)
const SPRING_SPEED = sqrt(2 * GRAVITY * SPRING_HEIGHT)   // (the takeoff speed that reaches it)
const SPRING_FRAMES = 30       // how long the spring wobbles after a bounce
const BLAST_RADIUS = 1.8        // what a blast (bomb or rocket) reaches: cracked blocks, enemies, you
const BLAST_FREEZE = 6         // an explosion freezes everything else this many frames...
const BLAST_BLACK = 2          // ...showing a black ball the size of the blast for this many frames, then a white one,
const BLAST_FLASH = 10         // ...which shrinks away by this frame (then the smoke)
const DIZZY_FRAMES = 90        // a thrown chicken is harmless this long after landing
const FADE_FRAMES = 20         // scene changes: this long to black, and this long back
const DONE_MIN_FRAMES = 15     // the "level complete" screen shows at least this long before X/O continues
const GRAB_FRAMES = 30         // picking something up: it hops off the floor, arcs over you and lands on your head
const SLAM_FRAMES = 15         // after a throw down: you tip forward SLAM_TILT and come back upright over this long...
const SLAM_POSE_FRAMES = 10    // ...in the throw-down pose for this long
const SLAM_TILT = 0.125        // (turns: 45 degrees)
const GRAB_ARC = 1.1           // how far over your head (in blocks) it goes at the top of its arc
const TALK_NEAR = 1.5          // a sign starts talking when you come this close...
const TALK_FAR = 3             // ...and stops when you go this far away
const ROCKET_SPEED = 0.08      // a rocket's flying speed (blocks per frame)
const ROCKET_THROW_SPEED = 0.16 * PACE
const ROCKET_LIFE = 7 * 60     // frames a rocket flies before it blows up
const LAUNCH_EVERY = 180       // frames between a launcher's rockets
const LAUNCH_RANGE = 18        // launchers only fire with you this close
const PAD_H = 1.25 / 8          // the package spawn pad's height (one voxel of its model, drawn at 1.25)
const GEM_COLORS = [[11, 3], [12, 1], [14, 2], [10, 9]]   // gem sets by id (0 green, 1 blue, 2 pink, 3 yellow): body, shade
const RESPAWN_FRAMES = 3 * 60  // a knocked-out (or lost) enemy comes back at its marker after this long
const CHECKPOINT_REACH = 1.0   // touch a checkpoint flag this close to make it yours (or your package's)
const TOTAL_STARS = 107        // every star in the game: 3 in each of the 29 levels before the last, 20 in the hub
const PROMPT_FRAMES = 60       // how long a prompt like "2 of 5" stays up
const MAILBOX_SCALE = 1.5      // the mailbox's size (its model is 8 voxels: 1.5 blocks tall)
const MAILBOX_REACH = 1.2      // the package this close to the mailbox (across the ground, and no higher than just over it) goes in; you this close finish the level
const MAILBOX_FLAG_FRAMES = 30 // the flag takes this long to swing up
const KEY_REACH = 1.0          // a loose key this close to a lock's keyhole (across the ground) goes in
const MOVE_MAP_FRAMES = 60     // frames a moving map (drawbridge, door) takes to open or close
const CAM_EASE = 0.08          // how quickly the camera turns to a new setting (share of the way per frame)

// ---------------------------------------------------------------- 2. asset numbers
const V = {                    // vox models (also the scene markers' numbers)
  HERO: 0, HERO_STEP_A: 1, HERO_STEP_B: 2, CHICKEN_A: 3, CHICKEN_B: 4,
  STAR: 5, MAILBOX: 6, DOOR: 7, TREE: 8, BOX: 9, ROCK: 10, SHADOW: 11, SIGN: 12,
  ROCKET: 13, LAUNCHER: 14, BUTTON: 15, KEY: 16, LOCK: 17, HELI: 18, PROPELLER: 19,
  GECKO: 20, GECKO_B: 21, GECKO_FLOOR: 22, GECKO_FLOOR_B: 23,   // on a wall (crawl frames a, b), and lying flat
  BUTTON_STAY: 24, BUTTON_TOGGLE: 25, BUTTON_TIMED: 26, TURTLE: 27, TURTLE_B: 28, SHELL: 29, BOMB: 30, BOMB_B: 31,
  HERO_CARRY: 32, HERO_CARRY_A: 33, HERO_CARRY_B: 34,   // the dog with its arms up (standing, steps a, b)
  HERO_THROW_DOWN: 35, SPRING: 36, MAILBOX_FLAG: 37, PACKAGE_SPAWN: 38, PACKAGE: 39, GEM: 40, CHECKPOINT: 41, CHECKPOINT_ON: 42, MASTER: 43,
}
const S = {                    // sounds (8-12 are the song)
  JUMP: 0, COIN: 1, HIT: 2, STEP: 3, START: 4, WIN: 5, LOSE: 6, POWERUP: 7,
  SPIN: 13, GRAB: 14, THROW: 15, CLUCK: 16, POOF: 17, STAR: 18, FLAP: 19, DOOR: 20, BLIP: 21,
  LAUNCH: 22, BOOM: 23, CLICK: 24, BRIDGE: 25, UNLOCK: 26, KEY_OUT: 27, PROPELLER: 28, CLING: 29, SWITCH: 30, TICK: 31, FUSE: 32, CATCH: 33, BOING: 34, GEM: 35, FLAP_JUMP: 36,
}
const T = { WATER: 7, LAVA: 10, BOUNCE: 15, CRACKED: 19 }   // tiles with an effect (cracked: blasts break it)
const WATER_FRAMES = [T.WATER, 20, 21], LAVA_FRAMES = [T.LAVA, 22, 23]   // spare tiles: the animation frames (see _draw)
const HURTS = [T.WATER, T.LAVA]                  // tiles that send you (or an object) back

// ---------------------------------------------------------------- 3. levels
// The hub is scene 0. Its door markers are the levels, in marker order: the first door is LEVELS[0].
// A level can have an init() that runs after its scene loads: set its cameras there (see below).
// A level opens once the level before it (skipping bonus levels) is beaten. A bonus level has
// `bonus: n`: it opens once you have n stars, and nothing waits on it.
const HUB_SCENE = 0
const HUB_CENTER = [48, 4, 44]   // what the title screen circles
// >>> levels
const LEVELS = [
  { name: 'first delivery', scene: 1 },
  { name: 'box steps', scene: 2, init() {
    moveMap('gate 1', { pos: [7, 2, 12] }, { pos: [7, 6, 12] }, () => signal(1))
    moveMap('gate 2', { pos: [7, 6, 34] }, { pos: [7, 10, 34] }, () => signal(2))
  } },
  { name: 'chicken run', scene: 3 },
  { name: 'button up', scene: 4, init() {
    moveMap('gate 1', { pos: [8, 2, 12] }, { pos: [8, 6, 12] }, () => signal(1))
    moveMap('gate 2', { pos: [8, 2, 22] }, { pos: [8, 6, 22] }, () => signal(2))
    moveMap('closet', { pos: [16, 2, 15] }, { pos: [16, 6, 15] }, () => signal(3))
    moveMap('gate 3', { pos: [8, 4, 42] }, { pos: [8, 8, 42] }, () => signal(4))
    moveMap('gate 4', { pos: [8, 4, 61] }, { pos: [8, 8, 61] }, () => signal(5))
  } },
  { name: 'lock and key', scene: 5, init() {
    moveMap('gate 1', { pos: [8, 2, 12] }, { pos: [8, 6, 12] }, () => signal(1))
    moveMap('gate 2', { pos: [7, 2, 22] }, { pos: [7, 6, 22] }, () => signal(2))
    moveMap('gate 3', { pos: [8, 4, 46] }, { pos: [8, 8, 46] }, () => signal(3))
    moveMap('gate 4', { pos: [8, 2, 68] }, { pos: [8, 6, 68] }, () => signal(5) && signal(6))
    moveMap('closet', { pos: [16, 2, 74] }, { pos: [16, 6, 74] }, () => signal(4))
  } },
  { name: 'rocket alley', scene: 6 },
  { name: 'moving parts', scene: 7, init() {
    moveMap('lift 1', { pos: [9, 1, 12] }, { pos: [9, 7, 12] }, () => ticks % 360 >= 180)
    spinMap('log', [0, 0, 0.06])
    spinMap('cube 1', [0, 0.1, 0])
    spinMap('cube 2', [0.5, 0, 0], 90)
    spinMap('cube 3', [0, 0, 0.5], 120)
    moveMap('lift 2', { pos: [9, 7, 70] }, { pos: [9, 1, 70] }, () => ticks % 360 >= 180)
  } },
  { name: 'on the clock', scene: 8, init() {
    moveMap('gate 1', { pos: [9, 2, 12] }, { pos: [9, 6, 12] }, () => signal(1))
    moveMap('gate 2', { pos: [9, 2, 30] }, { pos: [9, 6, 30] }, () => signal(2))
    moveMap('door a', { pos: [9, 2, 48] }, { pos: [9, 6, 48] }, () => signal(3))
    moveMap('door b', { pos: [9, 2, 56] }, { pos: [9, 6, 56] }, () => !signal(3))
    moveMap('relay 1', { pos: [9, 2, 66] }, { pos: [9, 6, 66] }, () => signal(5))
    moveMap('relay 2', { pos: [9, 2, 76] }, { pos: [9, 6, 76] }, () => signal(6))
    moveMap('relay 3', { pos: [9, 4, 84] }, { pos: [9, 8, 84] }, () => signal(7))
    moveMap('star door', { pos: [17, 4, 91] }, { pos: [17, 8, 91] }, () => signal(8))
  } },
  { name: 'flip flop', scene: 9, init() {
    onOffMap('red', () => signal(1))
    onOffMap('blue', () => !signal(1))
  } },
  { name: 'shell beach', scene: 10, init() {
    onOffMap('bridge 1', () => signal(1))
    onOffMap('bridge 2', () => signal(2))
  } },
  { name: 'bombs away', scene: 11, init() {
    moveMap('gate 1', { pos: [8, 2, 46] }, { pos: [8, 6, 46] }, () => signal(1))
  } },
  { name: 'rotor coast', scene: 12, init() {
    onOffMap('bridge', () => signal(1))
  } },
  { name: 'cliff climber', scene: 13, init() {
    moveMap('lift 1', { pos: [9, 1, 12] }, { pos: [9, 7, 12] }, () => ticks % 360 >= 180 && signal(1))
    moveMap('lift 2', { pos: [9, 7, 26] }, { pos: [9, 13, 26] }, () => ticks % 360 >= 180 && signal(2))
  } },
  { name: 'spring peaks', scene: 14 },
  { name: 'gem caves', scene: 15, init() {
    moveMap('green door', { pos: [10, 2, 14] }, { pos: [10, 6, 14] }, () => signal(0))
    moveMap('blue door', { pos: [10, 2, 48] }, { pos: [10, 6, 48] }, () => signal(1))
    moveMap('pink door', { pos: [17, 2, 64] }, { pos: [17, 6, 64] }, () => signal(2))
  } },
  { name: 'the long throw', scene: 16 },
  { name: 'clockwork keep', scene: 17, init() {
    onOffMap('bridge', () => signal(1))
    onOffMap('red', () => signal(3))
    onOffMap('blue', () => !signal(3))
    moveMap('lift', { pos: [9, 1, 30] }, { pos: [9, 7, 30] }, () => ticks % 360 >= 180)
    moveMap('relay 1', { pos: [9, 8, 67] }, { pos: [9, 12, 67] }, () => signal(4))
    moveMap('relay 2', { pos: [9, 8, 75] }, { pos: [9, 12, 75] }, () => signal(5))
  } },
  { name: 'shell shock', scene: 18, init() {
    onOffMap('bridge 1', () => signal(1))
    onOffMap('bridge 2', () => signal(2))
    onOffMap('bridge 3', () => signal(3))
  } },
  { name: 'demolition', scene: 19 },
  { name: 'the last mile', scene: 20, ending: 'normal', init() {
    moveMap('gate 1', { pos: [9, 3, 25] }, { pos: [9, 7, 25] }, () => signal(1))
    moveMap('gate 2', { pos: [9, 3, 35] }, { pos: [9, 7, 35] }, () => signal(2))
    moveMap('lift', { pos: [9, 2, 43] }, { pos: [9, 8, 43] }, () => ticks % 360 >= 180 && signal(3))
  } },
  { name: 'sky steps', scene: 21, bonus: 5 },
  { name: 'chicken dash', scene: 22, bonus: 12 },
  { name: 'hot potato', scene: 23, bonus: 20, init() {
    moveMap('gate 1', { pos: [9, 2, 34] }, { pos: [9, 6, 34] }, () => signal(1))
  } },
  { name: 'rocket rider', scene: 24, bonus: 28 },
  { name: 'shell slalom', scene: 25, bonus: 36, init() {
    onOffMap('bridge 1', () => signal(1))
    onOffMap('bridge 2', () => signal(2))
    onOffMap('bridge 3', () => signal(3))
  } },
  { name: 'rotor ruins', scene: 26, bonus: 45, init() {
    onOffMap('bridge 1', () => signal(1))
    onOffMap('bridge 2', () => signal(2))
    moveMap('door', { pos: [12, 5, 34] }, { pos: [12, 9, 34] }, () => signal(2))
  } },
  { name: 'gecko gauntlet', scene: 27, bonus: 55, init() {
    moveMap('lift 1', { pos: [5, 1, 12] }, { pos: [5, 13, 12] }, () => ticks % 480 >= 240 && signal(1))
    moveMap('lift 2', { pos: [5, 13, 25] }, { pos: [5, 23, 25] }, () => ticks % 480 >= 240 && signal(2))
  } },
  { name: 'spring storm', scene: 28, bonus: 65 },
  { name: 'gem rush', scene: 29, bonus: 75, init() {
    moveMap('green door', { pos: [11, 2, 16] }, { pos: [11, 6, 16] }, () => signal(0))
    moveMap('blue door', { pos: [11, 2, 54] }, { pos: [11, 6, 54] }, () => signal(1))
  } },
  { name: 'special delivery', scene: 30, ending: 'special', final: true, init() {
    onOffMap('bridge', () => signal(2))
    moveMap('relay', { pos: [10, 6, 53] }, { pos: [10, 10, 53] }, () => signal(1))
    moveMap('lift', { pos: [10, 5, 61] }, { pos: [10, 15, 61] }, () => ticks % 480 >= 240 && signal(3))
  } },
]
// <<< levels

// Cameras. A camera setting says where the camera sits, relative to the player:
//   yaw     the way it looks, in turns (0 looks along +z, 0.25 along +x)
//   height  how far above the player it sits
//   dist    how far back from the player it sits
//   ahead   how far past the player it looks
//   around  [x, z]: a revolving camera. It ignores yaw and always looks past the player at this point
//           (good for climbing round a mountain).
// Anything left out comes from CAM_DEFAULT. The stick always moves you relative to the camera.
// In a level's init(): cameraDefault(setting) for the whole level, and cameraZone(from, to, setting)
// for a box [x, y, z] to [x, y, z] where a different camera takes over (the last zone listed wins).
const CAM_DEFAULT = { yaw: 0, height: 4, dist: 4, ahead: 3 }

// Switches and moving maps, also for a level's init():
//   signal(id)   true while any button with that id is pressed, or any lock with that id holds a key
//                (a button's or lock's marker yaw is its id)
//   moveMap(name, from, to, when)   the scene's map placement called `name` (name it in the Scene
//     tab) moves from the pose `from` to `to` while when() is true, and back while it isn't, over
//     MOVE_MAP_FRAMES. A pose is { pos: [x, y, z], angle: [pitch, yaw, roll] }; leave either out to
//     keep it where the scene put it. Make `from` match where the scene places it.
//   spinMap(name, rate, pause)   the named placement keeps turning at `rate` ([pitch, yaw, roll] in
//     turns per second), about its map's origin (set the origin to its middle to spin in place).
//     With a pause (frames), it turns a quarter turn at a time and rests that long between turns.
//     Place it unturned in the scene.
// shows `text` in colour c in the middle of the screen for PROMPT_FRAMES (e.g. "2 of 5")
function showPrompt(text, c) { prompt = { text, c, t: PROMPT_FRAMES } }

// The hub changes as levels are beaten. Each event waits for level `after` (an index into LEVELS):
//   show: a named map placement in the hub scene that's only a see-through ghost until then (a bridge)
//   hide: a named placement that's there until then and gone after (a gate)
//   spawn: [vox, x, y, z, yaw]: a thing that only appears after (a chicken to cross a gap with)
// >>> hub events
const HUB_EVENTS = [
  {after: 3, hide: "town gate"},
  {after: 7, show: "beach bridge"},
  {after: 11, spawn: [3, 80.5, 1, 74.5, 0.5]},
  {after: 15, hide: "castle gate"},
  {after: 19, show: "tower stairs"},
]
// <<< hub events
function applyHubEvents() {
  for (let ev of HUB_EVENTS) {
    let done = beaten(ev.after)
    if (ev.show && !done) { let m = namedMap(ev.show); ghostMaps.add(m) }
    if (ev.hide && done) hiddenMaps.add(namedMap(ev.hide))
    if (ev.spawn && done) {
      let [v, x, y, z, yaw] = ev.spawn, e = spawn(v, x, y, z, yaw ?? 0)
      e.marker = { v, x, y, z, yaw: yaw ?? 0 }
      entities.push(e)
    }
  }
  solidMaps = levelMaps.filter(m => !ghostMaps.has(m) && !hiddenMaps.has(m))
  if (newPaths) { showPrompt('a new path opened!', 10); newPaths = false }
}

// The intro and the endings: pages of text under a little scene (`show`: what stands on the stage).
// A page's text can be a function (for numbers that change).
const INTRO = [
  { show: ['dog'], text: "This is Zoe. Zoe is a delivery dog!" },
  { show: ['master', 'dog'], text: "Zoe's master runs the little post office at the edge of town, and lately the packages have been piling up." },
  { show: ['dog', 'package'], text: "Some of these mailboxes are in very strange places. Only a very good dog can reach them all." },
  { show: ['dog', 'package'], text: "Spin with X to pick things up, and press X again to throw them. Jump with O. Spin in mid-air for a little lift!" },
  { show: ['package', 'mailbox'], text: "In every level, get the package into the mailbox, then touch the mailbox yourself. Stars are hidden everywhere, too!" },
  { show: ['master', 'dog'], text: "Good luck, Zoe!" },
]
const NORMAL_ENDING = [
  { show: ['package', 'mailbox'], text: "The last package of the day drops into its mailbox. Every letter in town has been delivered!" },
  { show: ['master', 'dog'], text: "Zoe's master hangs up the empty mail bag. \"Good girl, Zoe. I couldn't have done it without you.\"" },
  { show: ['dog'], text: () => `But there are still gold doors in the hills, and stars to find (${totalStars()} of ${TOTAL_STARS}). Zoe's ears perk up...` },
  { show: ['dog'], text: "Find every star and beat every level, and the very last door will open. THE END (for now)" },
]
const SPECIAL_ENDING = [
  { show: ['package'], text: "The very last package. Zoe sniffs the label... it's addressed to her!" },
  { show: ['master', 'dog', 'package'], text: "Inside: a shiny new collar, and a note. \"To the best delivery dog in the whole world. Love, your master.\"" },
  { show: ['master', 'dog'], text: () => `Every star found, every package delivered. You did it! Total best times: ${totalBest().toFixed(1)} seconds.` },
  { show: ['dog'], text: "Thank you for playing Delivery Dog!   THE END" },
]
const CAM_STORY_YAW = 0.5, CAM_STORY_PITCH = 0.04
function showStory(pages, then) { story = { pages, page: 0, t: 0, then }; mode = 'story'; menuitem(1); menuitem(2) }
function storyText() { let t = story.pages[story.page].text; return typeof t == 'function' ? t() : t }
function updateStory() {
  story.t++
  if (!(btnp(4) || btnp(5))) return
  let text = storyText()
  if (story.t < text.length) { story.t = text.length; return }   // first press: show the whole page
  sfx(S.BLIP)
  if (story.page + 1 < story.pages.length) { story.page++; story.t = 0; return }
  let then = story.then
  changeScene(() => { story = null; then() })
}
function drawStory() {
  bg(12)
  cam_orbit([0, 0.45, 0], CAM_STORY_YAW + 0.04 * sin(time() / 4), CAM_STORY_PITCH, 3.4)
  let show = story.pages[story.page].show, n = show.length
  show.forEach((what, i) => {
    let x = (i - (n - 1) / 2) * 1.6, bob = 0.05 * sin(time() * 2 + i)
    vox(V.SHADOW, x, 0.01, 0, 0, 0, 0, 1.2)
    if (what == 'dog') { outline(1); vox(V.HERO, x, 0.5 + bob, 0, 0, 0.08 * sin(time()), 0); outline(0) }
    if (what == 'master') vox(V.MASTER, x, 0, 0, 0, 0, 0, 1.3)
    if (what == 'package') vox(V.PACKAGE, x, abs(bob) * 3, 0, 0, time() / 3, 0)
    if (what == 'mailbox') vox(V.MAILBOX, x, 0, 0, 0, 0, 0, MAILBOX_SCALE)
  })
  let text = storyText()
  drawTextBox('delivery dog', text, min(text.length, story.t), 7)
  if (story.t >= text.length && time() % 1 < 0.6) print('x', 240, 240, 10, 0)
}
function totalBest() { let t = 0; for (let k in progress.best) t += progress.best[k]; return t }

// beaten: delivered at least once (it has a best time)
function beaten(i) { return progress.best[LEVELS[i].scene] != null }
// open: a bonus level once you have its stars; any other level once the last non-bonus level before it is beaten
function levelOpen(i) {
  let lv = LEVELS[i]
  if (!lv) return false
  if (lv.final) return totalStars() >= TOTAL_STARS && LEVELS.every((l, j) => j == i || beaten(j))   // everything else first
  if (lv.bonus != null) return totalStars() >= lv.bonus
  for (let j = i - 1; j >= 0; j--) if (LEVELS[j].bonus == null) return beaten(j)
  return true                                          // the first level
}

// What the signposts say. A sign marker's yaw (in the Scene tab) picks its line: yaw 0 says the
// first, yaw 1 the second, and so on. Words wrap to fit the box.
// >>> signs
const SIGN_LINES = [
  "Welcome to the post office, Zoe! Walk into a door to deliver its package. Beat a level to open the next one.",
  "Press X to spin. Spin next to something to lift it, then press X again to throw it. Jump with O.",
  "Hi Zoe! Spin with X right next to the package to pick it up, then carry it to the mailbox at the end.",
  "Jump with O. With empty paws, spin in mid-air (X) for a little extra lift!",
  "Touch a flag: if you fall (or your package does), you start again from it.",
  "Watch out for water! Jump over it.",
  "A box! Stand on it to reach higher. Press X with no direction to set it down right under you.",
  "Blue buttons stay down once pressed. Put the box by the ledge, climb up and spin-jump!",
  "Hold a chicken to double jump, and hold O to glide. You can only carry one thing, so throw the package across first!",
  "To throw far, jump and throw at the top of your jump.",
  "A red button works only while something sits on it. Rocks are heavy, but they stay put!",
  "Blue buttons stay down for good.",
  "A lock! Throw the key at its keyhole to open the door: walking it in won't work. Spin at a lock to take its key back.",
  "This lock sits in the wall: it has a keyhole on each side.",
  "Two locks, two keys. Both doors need both!",
  "Rockets fly straight until they hit something. Don't touch one... unless you're spinning. Then you can grab it!",
  "Cracked walls! Grab a rocket and throw it at one.",
  "Rockets come down this lane. Duck into the side spots!",
  "Spin right next to the lane as a rocket goes by to grab it.",
  "Some floors move. Ride them! Wait for the lift to come down, then hop on.",
  "Walk across the rolling log. Lean against the roll, or it'll tip you off!",
  "These cubes tip over now and then. Hop across while they rest!",
  "An orange button stays down for a few seconds, ticking. Hurry through!",
  "This one's far from its door. Carry the package with you and run!",
  "Purple buttons flip a door each time they're pressed: this one opens one door and shuts the other.",
  "A relay! Each button opens the next door for just a moment.",
  "Purple buttons flip the red and blue blocks. See-through blocks aren't really there!",
  "Stand somewhere solid before you flip!",
  "Grab a turtle and it hides in its shell. Throw it: the shell slides, bounces off walls and even skims over water!",
  "A blue button over there... a sliding shell can press it.",
  "Knock turtles out with a shell. They come back a little later!",
  "Pick up a bomb to light it, then throw it! Blasts break cracked blocks... and packages, so keep yours clear.",
  "No way over that wall. Maybe there's a way under?",
  "That button's caged. Blow the cage open, then press it.",
  "A helicopter! Spin to grab it, then hold O past the top of a jump to hover as long as you like.",
  "Can't hover with the package... jump and throw it over to the island first!",
  "Hover out to the button on that far island to bring up the bridge.",
  "A gecko! Hold one and walk into a wall to climb it. Push away to climb down, or jump to let go.",
  "That button starts the lift. Now go back down for the package!",
  "Springs! Land on one to fly high. Set it down by the cliff, then bring the package and bounce!",
  "Bounce across the gap: a spring's high jump goes far too.",
  "Gems come in sets of five. Find all five of a colour and something opens!",
  "Sometimes the package has to fly! Jump and throw at the top of your jump to toss it higher and farther.",
  "Throw it over the wall, then take the long way round on the right.",
  "A gap and a step up: too much while you carry something. Throw first, then spin-jump!",
  "The mailbox is fenced in! Throw the package over the fence... and find your own way in.",
  "Welcome to the keep! That orange button makes a bridge over the lava... for six seconds.",
  "Red and blue again: flip them to cross.",
  "Shells skim over lava too! Slide one across to the button on the other side.",
  "This button only holds for a few seconds. Throw the shell, grab the package, run!",
  "Time to knock some walls down. Bombs, rockets, and a spring for the way back up.",
  "Down in the cellar. A spring! Bounce back up through the open roof ahead.",
  "The last mile! Everything you've learned, one last time. Good luck, Zoe!",
  "Nearly there!",
  "Bonus level! Spin, then jump right away for a high jump: it clears three blocks.",
  "Glide from pad to pad over the lava. Throw the package ahead of you each time!",
  "Bombs light when you grab them, and you only get four seconds. The walls are far away... run!",
  "Holding a rocket makes you fast: fast enough to jump a five-block gap!",
  "Grab a rocket from the launcher behind you and leap!",
  "Bank shots! Shells bounce off walls. That button's hiding behind a rock: throw at an angle.",
  "That orange button out there makes the bridge, for eight seconds. Hover over, press, hover back, then run with the package!",
  "Hover through the window. The button on the far side opens the door for the package.",
  "A tall climb with geckos patrolling the wall. Climb sideways round them!",
  "Island to island by spring. Set the spring at the edge, then bounce across carrying the package!",
  "Five green gems open the first door, five blue the second. They're in tricky places!",
  "The very last package. It's addressed to you, Zoe! Everything you've got, all at once.",
]
// <<< signs

// game state
let entities = []      // everything in the current scene, the player first
let player = null
let levelMaps = []     // the scene's maps: drawn, and the ground everything stands on
let level = -1         // index into LEVELS, or -1 in the hub
let mode = 'title'     // 'title', 'play', 'done' while the level-complete screen shows, or 'story' (the intro, endings)
let ticks = 0          // frames since the level started
let doneTimer = 0      // frames the level-complete screen has been up
let menu = 0           // on the title, with a game saved: 0 continue, 1 new game
let talker = null      // the signpost talking now
let talkT = 0          // frames since it started: its words appear a letter a frame
let fade = 0           // 0 = clear, 1 = black: how far the screen is covered (see fadeOut/fadeIn)
let result = null      // { secs, best, newBest } for the level-complete screen
let cam = { x: 0, y: 0, z: 0, ...CAM_DEFAULT }   // the point it follows (easing after the player) and its setting now
let camDefault = CAM_DEFAULT   // this scene's camera (see cameraDefault)
let camZones = []              // this scene's camera zones: { from, to, cam }
let namedMaps = {}             // this scene's named map placements: { name: map number }
let solidMaps = []             // the maps you collide with: levelMaps less any switched off (see onOffMap)
let ghostMaps = new Set()      // maps switched off: drawn see-through, not solid
let toggles = {}               // toggle buttons' state, by id (all toggle buttons with an id share it)
let gemsTotal = {}, gemsGot = {} // gems in the level and picked up, by set id (see Gem)
let prompt = null              // a short message in the middle of the screen: { text, c, t } (see showPrompt)
let bits = []                  // dust and smoke: { x, y, z, vx, vy, vz, c, s, life, g, drag }
let progress = { stars: {}, best: {} }   // saved: stars found and best times, by scene number; last: the last level beaten
let hiddenMaps = new Set()     // maps not there at all (hub events: see HUB_EVENTS)
let newPaths = false           // the level just beaten changed the hub: say so on the way back
let story = null               // the intro or an ending: { pages, page, then } (see showStory)

// ---------------------------------------------------------------- 4. Entity and Player
// The base of everything in a level. Override any of these.
class Entity {
  constructor(x, y, z) {
    this.x = x; this.y = y; this.z = z   // the bottom middle (feet), in blocks
    this.dead = false                    // set to remove it at the end of the frame
  }
  updateEarly() {}   // before anyone moves
  update() {}        // move and act
  updateLate() {}    // after everyone moved (things that follow others)
  draw() {}          // 3D drawing
  drawHud() {}       // screen text, drawn over the 3D view
}

class Player extends Entity {
  constructor(x, y, z, yaw) {
    super(x, y, z)
    this.r = 0.4                   // collision ball radius (its bottom is at y)
    this.height = 0.9              // where a held object sits
    this.vx = 0; this.vy = 0; this.vz = 0
    this.grounded = false
    this.held = null               // the GameObject over your head
    this.spin = 0                  // spin frames left
    this.slam = 0                  // frames left of the throw-down animation (see draw)
    this.grabTurn = 0              // picking up: how far into the spin you were when you grabbed it (turns)
    this.airSpinUsed = false
    this.airJumps = 0              // extra jumps used since leaving the ground
    this.highJump = false          // in a high jump (spin, then jump): slower sideways, no spin lift
    this.hovering = false          // holding a helicopter and holding jump, past the top of a jump
    this.climb = null              // while climbing a wall (holding a gecko): the wall's outward normal [nx, nz]
    this.hurtTimer = 0
    this.stunned = false           // in the beat after a hit (see hurt)
    this.start = [x, y, z, yaw]
    // animation only
    this.facing = yaw; this.walk = 0; this.lean = 0
    this.sqY = 0; this.sqV = 0; this.vyPre = 0
  }

  get spinning() { return this.spin > 0 }
  // picking something up: the GRAB_FRAMES while it's on its way onto your head (see GameObject.updateLate)
  get grabbing() { return this.held != null && this.held.grabT < GRAB_FRAMES }
  // how far you've turned since the spin started: a spin turns 0.1 a frame; picking up carries the spin on,
  // slowing down, to end facing where you face (a whole number of turns), as the object lands
  get turn() {
    if (this.spinning) return 0.1 * (SPIN_FRAMES - this.spin)
    if (!this.grabbing) return 0
    let u = this.held.grabT / GRAB_FRAMES, t0 = this.grabTurn
    let left = 2 - (t0 % 1)                              // to the next whole turn but one: about 1.5 turns
    return t0 + left * (1 - (1 - u) * (1 - u))           // starts at the spin's speed, eases to a stop
  }
  // what the held object does to you (see GameObject.holdMods)
  get mods() { return this.held ? this.held.holdMods : NO_MODS }
  center() { return { x: this.x, y: this.y + this.r, z: this.z } }

  update() {
    if (this.stunned) this.backToStart()                 // (another freeze cut the hit's beat short)
    if (this.hurtTimer > 0) this.hurtTimer--
    if (this.slam > 0) this.slam--
    if (this.climb) {
      this.climbing()
      this.spinInput()                                   // throwing the gecko lets go of the wall
    } else {
      this.walkInput()
      this.jumpInput()
      this.spinInput()
      this.physics()
    }
    this.checkFloor()
    this.squashSpring()
  }

  walkInput() {
    let d = stickDir()                                   // relative to the camera
    let speed = MOVE_SPEED * this.mods.speed * (this.highJump ? HIGH_JUMP_AIR : 1)
    this.vx = d ? d[0] * speed : 0
    this.vz = d ? d[1] * speed : 0

    this.lean *= 0.9
    if (d) {
      let want = yaw_to(this.vx, this.vz)       // turn the model's front (+z) toward the movement
      let newLean = 0.15 * angdiff(this.facing, want)
      if (abs(newLean) > abs(this.lean)) this.lean = newLean
      this.facing += 0.3 * angdiff(this.facing, want)
      this.walk++
      if (this.grounded && this.walk % 12 == 0) { sfx(S.STEP); kickDust(this.x, this.y, this.z, this.facing) }
    } else {
      this.walk = 0
      this.lean = 0
    }
  }

  jumpInput() {
    if (!btnp(4)) return
    let m = this.mods
    if (this.grounded) {
      this.highJump = this.spinning                      // jumping out of a spin: a high jump
      this.vy = (this.highJump ? HIGH_JUMP : JUMP) * m.jump
      if (this.highJump) this.airSpinUsed = true         // a spin in the air won't lift you further
      sfx(this.highJump ? S.POWERUP : S.JUMP)
      this.sqV += this.highJump ? 0.2 : 0.12             // takeoff pop
      dustRing(this.x, this.y, this.z, 0.3, this.highJump ? 16 : 10, this.highJump ? 0.08 : 0.05)
    } else if (this.airJumps < m.airJumps) {             // a double jump (holding a chicken)
      this.airJumps++
      this.vy = JUMP * m.jump * 0.9
      sfx(S.FLAP_JUMP)
      this.sqV += 0.12
      featherPuff(this.x, this.y, this.z)
    }
  }

  spinInput() {
    if (btnp(5)) {
      if (this.held) { if (!this.grabbing) this.throwHeld() }   // (it has to land on your head first)
      else if (!this.spinning) this.startSpin()
    }
    if (this.spinning) {
      this.spin--
      if (!this.held) this.tryPickUp()
      if (this.spin % 2 == 0) {                          // a trail of sparkles flung off the spin
        let [dx, , dz] = dir3(rnd(1))
        bits.push({ x: this.x + dx * 0.7, y: this.y + 0.2 + rnd(0.8), z: this.z + dz * 0.7,
          vx: dx * 0.04, vy: 0.02, vz: dz * 0.04, c: 7, s: 0.1, life: 20, g: 0 })
      }
    }
  }

  startSpin() {
    this.spin = SPIN_FRAMES
    sfx(S.SPIN)
    if (!this.grounded && !this.airSpinUsed) {           // one little lift per jump
      this.airSpinUsed = true
      this.vy = max(this.vy, SPIN_BOOST)
    }
  }

  tryPickUp() {
    let best = null, bestD = PICK_RANGE
    for (let e of entities) {
      if (!(e instanceof GameObject) || !e.canPickUp()) continue
      let d = dist((e.lock ?? e).center(), this.center())   // (a key in a lock: spin at the lock, from either side)
      if (d < bestD) { best = e; bestD = d }
    }
    if (best) {
      this.grabTurn = this.turn                          // the spin carries on into the pick-up (see turn)
      this.spin = 0
      this.held = best
      best.pickUp(this)
      sfx(S.GRAB)
      dustRing(best.x, best.y, best.z, best.hw, 12, 0.05)   // a puff where it was...
      sparkleBurst(best.x, best.y + best.h / 2, best.z, 8, 0.05)   // ...and a few sparkles as it hops up
      // everything else stands still while it flies onto your head: only it, your turn, your squash and
      // the sparkles move (the last frame lands it: see caught)
      freeze(GRAB_FRAMES, () => {
        if (this.held) this.held.updateLate()
        this.squashSpring()
        updateBits()
      })
    }
  }

  // the held object has just landed on your head: a squash, a catch sound and a burst of sparkles
  caught(obj) {
    this.sqV -= 0.25
    sfx(S.CATCH)
    sparkleBurst(obj.x, obj.y + obj.h / 2, obj.z, 12, 0.07)
  }

  throwHeld() {
    let obj = this.held
    this.held = null
    this.spin = 0
    this.climb = null
    let d = stickDir()
    if (d) obj.throwToward(d[0], d[1])                   // toss it the way you're pushing
    else {                                               // slam it down and pop up off it
      obj.throwDown(this)
      this.vy = THROW_POP
    }
    this.sqV -= 0.2                                      // either way: a squash as you throw it...
    this.slam = SLAM_FRAMES                              // ...tipping forward in the throw-down pose (see draw)
    sfx(S.THROW)
  }

  physics() {
    this.vy = max(this.vy - GRAVITY, -MAX_FALL)
    if (this.mods.glide && btn(4) && this.vy < -GLIDE_FALL) this.vy = -GLIDE_FALL
    // hovering: from the top of a jump on, holding jump holds your height (only with air under you:
    // standing still on a floor isn't hovering, and holding jump there mustn't stop you jumping)
    let floor = groundBelow(this.x, this.y + 0.1, this.z)
    let inAir = !this.grounded && (floor == null || this.y - floor > 0.05)
    this.hovering = this.mods.hover && btn(4) && inAir && this.vy <= 0
    if (this.hovering) {
      this.vy = 0
      if (ticks % 8 == 0) sfx(S.PROPELLER)
    }
    this.vyPre = this.vy
    let was = this.grounded
    this.grounded = moveBody(this).grounded
    if (this.grounded) { this.airSpinUsed = false; this.airJumps = 0; this.highJump = false }
    if (this.grounded && !was && this.vyPre < -0.05 * PACE) {
      this.land(-this.vyPre / PACE)                      // (land and the squash work in the original pace)
      if (this.groundObj instanceof Spring) { this.groundObj.bounce(this); this.grounded = false }
    }
    if (this.mods.climb && !this.grabbing) this.tryClimb()
  }

  // ---- climbing (holding a gecko)
  // is there a wall block just behind you (opposite the normal n), h above your feet?
  wallBehind(n, h) {
    return tileAt(this.x - n[0] * (this.r + 0.3), this.y + h, this.z - n[1] * (this.r + 0.3)) != 0
  }

  // walking into a wall (one at least 2 blocks tall, not a step) grabs onto it
  tryClimb() {
    let d = stickDir()
    if (!d) return
    let n = abs(d[0]) > abs(d[1]) ? [-Math.sign(d[0]), 0] : [0, -Math.sign(d[1])]   // the wall faces back at you
    if (!this.wallBehind(n, this.r) || !this.wallBehind(n, this.r + 1)) return
    this.climb = n
    this.climbDir = [0, 1]
    this.vx = this.vy = this.vz = 0
    this.highJump = false
    sfx(S.CLING)
  }

  // On the wall: pushing toward it climbs, away goes down, sideways moves along it (all as the
  // camera sees it). Jump lets go. At the top you pop up over the edge; at a side edge you fall.
  climbing() {
    let n = this.climb, t = [-n[1], n[0]]               // out of the wall, and along it
    let d = stickDir(), up = 0, side = 0
    if (d) { up = -(d[0] * n[0] + d[1] * n[1]); side = d[0] * t[0] + d[1] * t[1] }
    if (d) this.climbDir = [side, up]                    // the way you last climbed (the gecko's head points there)
    this.vx = t[0] * side * CLIMB_SPEED - n[0] * 0.02  // a little press into the wall keeps you on it
    this.vz = t[1] * side * CLIMB_SPEED - n[1] * 0.02
    this.vy = up * CLIMB_SPEED
    this.facing = yaw_to(-n[0], -n[1])
    let grounded = moveBody(this).grounded
    this.walk = d ? this.walk + 1 : 0
    if (this.walk > 0 && this.walk % 16 == 0) sfx(S.STEP)

    if (btnp(4)) {                                       // jump off
      this.climb = null
      this.vy = JUMP * 0.8
      sfx(S.JUMP)
      return
    }
    if (!this.wallBehind(n, this.r)) {                   // the wall ends at chest height...
      this.climb = null
      if (up > 0 && this.wallBehind(n, -0.1)) {          // ...at the top: pop up over the edge
        this.vy = CLIMB_POP
        this.x -= n[0] * 0.1; this.z -= n[1] * 0.1
        sfx(S.JUMP)
      }
      return
    }
    if (grounded && up < 0) this.climb = null           // climbed back down to the floor
    this.grounded = false
  }

  // touching down at a fall speed: a squash and a ring of dust, both bigger for harder landings
  land(speed) {
    this.sqV -= min(0.3, speed * 1.3)
    dustRing(this.x, this.y, this.z, 0.35, 10 + flr(speed * 40), 0.03 + speed * 0.25)
  }

  checkFloor() {
    let t = tileAt(this.x, this.y - 0.1, this.z)
    if (this.grounded && HURTS.includes(t)) return this.hurt()
    if (this.grounded && t == T.BOUNCE) { this.vy = 0.32 * PACE; sfx(S.POWERUP) }
    if (this.y < FALL_OUT_Y) this.hurt()
    // in the hub a fall takes you back to the last block you stood on, not all the way to the start
    if (level < 0 && this.grounded && t && !HURTS.includes(t) && !this.groundObj && this.groundMap >= 0)
      this.start = [flr(this.x) + 0.5, this.y, flr(this.z) + 0.5, this.facing]
  }

  // hit by an enemy, lava or a fall: drop what you hold and go back to the level's start
  // hit: a beat of stillness (everything frozen but you, legs going at triple speed as if stung, and any
  // blast and dust), then back to the start, blinking and unhurtable for a while
  hurt() {
    if (this.stunned || this.hurtTimer > 0 && this.y > FALL_OUT_Y) return
    if (this.held) { this.held.release(); this.held = null }
    this.climb = null
    sfx(S.HIT)
    this.vx = this.vy = this.vz = 0
    this.spin = 0
    this.hurtTimer = HURT_FRAMES
    this.stunned = true
    let i = 0
    freeze(HURT_STUN_FRAMES, () => {
      this.walk += 3
      for (let e of entities) if (e instanceof Blast && e.t < BLAST_FREEZE) e.t++   // (a blast that hurt you keeps flashing)
      updateBits()
      if (++i == HURT_STUN_FRAMES) this.backToStart()
    })
  }
  backToStart() {
    this.stunned = false
    this.walk = 0
    ;[this.x, this.y, this.z, this.facing] = this.start
    this.vx = this.vy = this.vz = 0
    snapCamera()
  }

  // squash and stretch: a damped spring, kicked at takeoff and landing (see land) (animation only)
  squashSpring() {
    let target = this.grounded ? 0 : min(0.35, abs(this.vyPre / PACE) * 1.5)
    this.sqV += (target - this.sqY) * 0.3                // stiffness
    this.sqV *= 0.65                                     // damping
    this.sqY += this.sqV
  }

  draw() {                                             // the dog, outlined in dark blue so he stands out
    outline(1)
    this.drawBody()
    outline(0)
  }
  drawBody() {
    drawShadow(this.x, this.y, this.z, 0.8)
    if (this.hurtTimer > 0 && !this.stunned && flr(this.hurtTimer / 4) % 2 == 0) return   // blink
    let cy = this.y + this.r                             // the model's pivot is its middle
    if (this.grabbing) {                                 // still turning while it flies onto your head
      let sq = max(0.5, 1 + this.sqY)
      let sqw = 1 / sqrt(sq)
      vox(V.HERO_STEP_A, this.x, cy, this.z, 0, this.facing + this.turn, 0, sqw, sq, sqw)
      return
    }
    if (this.spinning) {
      let t = SPIN_FRAMES - this.spin
      let sq = 1 - 2 * this.spin * t / (SPIN_FRAMES * SPIN_FRAMES)
      let sqw = 1 / sqrt(sq)
      vox(V.HERO_STEP_A, this.x, cy, this.z, 0, this.facing + this.turn, 0, sqw, sq, sqw)
      // five sparkles circle you the way you turn, a bit slower than you do
      let f = t / SPIN_FRAMES, r = sparkleRadius(f)
      for (let i = 0; i < 5; i++) {
        let [dx, , dz] = dir3(i / 5 + this.facing + 0.08 * t)
        cube(this.x + dx * r, cy + 0.1 + 0.15 * sin(i / 5 + f), this.z + dz * r, 0.16 * min(1, r / 0.5 + 0.2), 7)
      }
      return
    }
    // walk cycle 1, 0, 2, 0 with a little hop, sway and squash (see gait); arms up while carrying
    let freq = 6
    let [stand, stepA, stepB] = this.held ? [V.HERO_CARRY, V.HERO_CARRY_A, V.HERO_CARRY_B] : [V.HERO, V.HERO_STEP_A, V.HERO_STEP_B]
    let frame = !this.grounded ? stepA
      : this.walk == 0 ? stand : [stepA, stand, stepB, stand][flr(this.walk / freq) % 4]
    let tilt = 0
    if (this.slam > 0) {                                 // just threw down: tipped forward, easing back upright
      let u = this.slam / SLAM_FRAMES
      tilt = SLAM_TILT * u * u * (3 - 2 * u)
      if (SLAM_FRAMES - this.slam < SLAM_POSE_FRAMES) frame = V.HERO_THROW_DOWN
    }
    let g = this.grounded ? gait(this.walk, freq) : STILL
    let sq = max(0.5, g.sq + this.sqY)
    let sqw = 1 / sqrt(sq)                               // keep the volume
    vox(frame, this.x, cy + g.hop, this.z, -tilt, this.facing + g.sway, -this.lean, sqw, sq, sqw)
  }
}

// How far the spin's sparkles are from you, f from 0 (spin starts) to 1 (ends): they burst out,
// overshoot a little and settle, hold there, then zip back in (the observatory's spin ring).
function sparkleRadius(f) {
  const OUT = 0.4, IN = 0.72
  if (f < OUT) {
    let t = f / OUT - 1, c = 2.2
    return SPIN_RING * (1 + (c + 1) * t * t * t + c * t * t)
  }
  if (f < IN) return SPIN_RING
  let t = (f - IN) / (1 - IN)
  return SPIN_RING * (1 - t * t * t)
}

// A walk cycle, shared by the hero and the chicken. From a step counter (frames spent walking) and
// the frames per step: how far to sway the yaw, how high to hop, and the vertical squash (1 = none).
function gait(walk, freq) {
  if (walk == 0) return STILL
  let u = (walk % (freq * 2)) / (freq * 2)               // 0 to 1 through each pair of steps
  let cycle = u * (1 - u)
  return {
    sway: 0.05 * sin(walk / (4 * freq)),
    hop: 0.5 * cycle,
    sq: 1 + 0.1 * cycle - 0.1 * Math.exp(-u * 9),       // a quick squash as each foot lands
  }
}
const STILL = { sway: 0, hop: 0, sq: 1 }

// ---------------------------------------------------------------- 5. collectibles
// Things you touch to collect. Subclasses decide what collecting does.
class Collectible extends Entity {
  constructor(x, y, z, model) {
    super(x, y, z)
    this.model = model
    this.reach = 0.7                                     // touch distance (plus the player's radius)
  }
  center() { return { x: this.x, y: this.y, z: this.z } }
  update() {
    if (dist(this.center(), player.center()) < this.reach + player.r) this.collect()
  }
  collect() { this.dead = true }
  draw() { vox(this.model, this.x, this.y + 0.1 * sin(time()), this.z, 0, time() / 2, 0) }
}

// A hidden star. Found stars are saved by the star's position, so moving one makes it a new star.
class Star extends Collectible {
  constructor(x, y, z) {
    super(x, y + 0.6, z, V.STAR)                         // the marker is the floor; the star floats
    this.key = `${x},${y},${z}`
    this.found = levelStars().includes(this.key)
  }
  collect() {                                          // stays as a ghost once found
    if (this.found) return
    this.found = true
    sfx(S.STAR)
    levelStars().push(this.key)
    saveProgress()
  }
  draw() {
    if (this.found) fillp(0.5, -1)                       // already found: a ghost
    super.draw()
    fillp()
  }
}

// A gem. Gems come in sets (a set is the gems with the same id: the marker's yaw, which also picks its
// colour from GEM_COLORS). Each one picked up (by you or a thrown thing) shows "n of 5"; once a whole set
// is picked up, signal(id) is on for good, like a stay button: a door can open for it (moveMap) or blocks
// appear (onOffMap). Sets are counted when the level loads (gemsTotal) and aren't saved.
class Gem extends Collectible {
  constructor(x, y, z, id) {
    super(x, y + 0.4, z, V.GEM)
    this.id = id
    gemsTotal[id] = (gemsTotal[id] ?? 0) + 1
  }
  collect() {
    this.dead = true
    let got = gemsGot[this.id] = (gemsGot[this.id] ?? 0) + 1, all = gemsTotal[this.id]
    let [c] = GEM_COLORS[this.id % GEM_COLORS.length]
    sparkleBurst(this.x, this.y + 0.3, this.z, 10, 0.06)
    if (got < all) { sfx(S.GEM); showPrompt(`${got} of ${all}`, c) }
    else { sfx(S.POWERUP); showPrompt(`${got} of ${all}!`, c) }
  }
  draw() {
    let [c, shade] = GEM_COLORS[this.id % GEM_COLORS.length]
    pal(11, c); pal(3, shade)
    vox(this.model, this.x, this.y + 0.1 * sin(time()), this.z, 0, time() / 2, 0, 0.8)
    pal()
  }
}

// The mailbox at the end of a level. Get the package into it (carried up to it or thrown in):
// the flag goes up and it sparkles. Then touch it yourself to finish the level.
class Mailbox extends Entity {
  constructor(x, y, z, yaw) {
    super(x, y, z)
    this.yaw = yaw
    this.full = false                                    // the package is in
    this.flagT = 0                                       // frames since the flag started going up
    this.done = false
    this.near = false
  }
  // where the package goes in: the middle of the box on the post
  get slot() { return { x: this.x, y: this.y + 0.85 * MAILBOX_SCALE, z: this.z } }
  // something at (x, y, z) (its feet) is at the mailbox: close across the ground, from its foot to just over its top
  reaches(x, y, z) {
    return dist([x, z], [this.x, this.z]) < MAILBOX_REACH && y > this.y - 0.5 && y < this.y + MAILBOX_SCALE + 0.5
  }
  update() {
    this.near = dist([player.x, player.z], [this.x, this.z]) < MAILBOX_REACH + 1 && abs(player.y - this.y) < 2
    if (!this.full) {                                    // the package in your arms or flying past both count
      let pkg = entities.find(e => e instanceof Package && !e.dead)
      if (pkg && this.reaches(pkg.x, pkg.held ? pkg.carrier.y : pkg.y, pkg.z)) this.deliver(pkg)
      return
    }
    this.flagT++
    if (ticks % 5 == 0) sparkleBurst(this.x + rnd(1.2) - 0.6, this.y + rnd(1.6) + 0.2, this.z + rnd(1.2) - 0.6, 1, 0.02)
    if (!this.done && this.flagT >= MAILBOX_FLAG_FRAMES && this.reaches(player.x, player.y, player.z)) {
      this.done = true
      finishLevel()
    }
  }
  deliver(pkg) {
    if (pkg.held) { pkg.carrier.held = null; pkg.release() }
    pkg.dead = true
    this.full = true
    sfx(S.COIN)
    let s = this.slot
    sparkleBurst(s.x, s.y, s.z, 20, 0.08)
  }
  draw() {
    drawShadow(this.x, this.y, this.z, 0.6)
    vox(V.MAILBOX, this.x, this.y, this.z, 0, this.yaw, 0, MAILBOX_SCALE)
    // the flag on its right side: lying along the box, swinging up (with a little overshoot) once it's full
    let u = min(1, this.flagT / MAILBOX_FLAG_FRAMES)
    let up = this.full ? 0.25 * (1 - (1 - u) ** 3 + 0.25 * sin(u * 0.5) * (1 - u)) : 0
    let [fx, , fz] = dir3(this.yaw), k = MAILBOX_SCALE / 8
    let side = 7 * k - 4 * k, back = -3 * k              // the hinge: just off the right side, toward the back
    let hx = this.x + fz * side + fx * back, hz = this.z - fx * side + fz * back
    vox(V.MAILBOX_FLAG, hx, this.y + 5.5 * k, hz, up, this.yaw, 0, MAILBOX_SCALE)
  }
  drawHud() {
    if (this.near && !this.full) printc('bring the package here!', 200, 7, 0)
  }
}

// ---------------------------------------------------------------- 6. objects
// Things you can pick up and throw. x, y, z is the bottom middle.
const NO_MODS = { speed: 1, jump: 1, airJumps: 0, glide: false, hover: false, climb: false }

class GameObject extends Entity {
  constructor(x, y, z, model) {
    super(x, y, z)
    this.model = model
    this.spawn = [x, y, z]
    this.vx = 0; this.vy = 0; this.vz = 0
    this.r = 0.4            // collision ball radius against the level
    this.hw = 0.4           // half its width, for standing on it and for hits
    this.h = 0.8            // its height
    this.scale = 1          // draw scale
    this.yaw = 0
    this.solid = false      // can be stood on
    this.enemy = false      // hurts you; knocked out by thrown things
    this.throwSpeed = 0.16 * PACE   // sideways speed when tossed
    this.throwLift = 0.14 * PACE    // upward speed when tossed
    this.carrier = null     // who is holding it
    this.thrown = false     // in flight from a throw: it knocks out enemies it hits
    this.grounded = false
  }

  get held() { return this.carrier != null }
  // what holding it does to the carrier: speed and jump multipliers, extra air jumps, gliding,
  // hovering (start from NO_MODS and change what's different)
  get holdMods() { return NO_MODS }
  canPickUp() { return !this.held }
  center() { return { x: this.x, y: this.y + this.h / 2, z: this.z } }
  get top() { return this.y + this.h }

  pickUp(carrier) {
    this.carrier = carrier
    this.thrown = false
    this.vx = this.vy = this.vz = 0
    // it flies from here (kept relative to the carrier, turning with them) onto their head (see updateLate)
    this.grabFrom = [this.x - carrier.x, this.y - carrier.y, this.z - carrier.z]
    this.grabYaw = angdiff(carrier.facing + carrier.turn, this.yaw)   // its own turn, eased away on the way
    this.grabT = 0
  }
  release() { this.carrier = null }

  throwToward(dx, dz) {
    this.release()
    this.vx = dx * this.throwSpeed
    this.vz = dz * this.throwSpeed
    this.vy = this.throwLift
    this.yaw = yaw_to(dx, dz)
    this.thrown = true
  }

  // the "empty" throw: on the ground, set it down under the carrier and lift them on top;
  // in the air, slam it straight down from under their feet
  throwDown(p) {
    this.release()
    this.x = p.x; this.z = p.z
    this.vx = this.vz = 0
    if (p.grounded) {
      this.y = p.y
      this.vy = 0
      p.y += this.h
      this.landDust(0.25)                                // as if it had dropped from up high
    } else {
      this.y = p.y - this.h
      this.vy = -0.2 * PACE
    }
    this.thrown = true
  }

  land() { this.thrown = false }   // a throw just ended

  // a puff of dust round it, bigger for a harder landing (speed: how fast it was falling)
  landDust(speed) { dustRing(this.x, this.y, this.z, this.hw, 10 + flr(speed * 20), 0.03 + speed * 0.2) }

  // knocked out (enemies) or lost: subclasses decide
  defeat() {}
  // knocked out by a throw (or, for enemies, lost off the level): gone, and a fresh one appears at its
  // marker RESPAWN_FRAMES later (see Respawner)
  knockOut() {
    if (this.dead) return
    this.dead = true
    if (this.held) { this.carrier.held = null; this.release() }
    sfx(S.POOF)
    entities.push(new Puff(this.x, this.y, this.z))
    if (this.marker) entities.push(new Respawner(this.marker))
  }
  respawn() {
    if (this.enemy && this.marker) return this.knockOut()   // enemies come back fresh, a little later
    entities.push(new Puff(this.x, this.y, this.z))
    ;[this.x, this.y, this.z] = this.spawn
    this.vx = this.vy = this.vz = 0
    this.thrown = false
  }

  update() {
    if (this.held) return
    this.vy = max(this.vy - GRAVITY, -MAX_FALL)
    let was = this.grounded, fall = this.vy
    this.grounded = moveBody(this).grounded
    if (this.grounded && !was && fall < -0.06 * PACE) this.landDust(-fall / PACE)
    if (this.grounded) {
      if (this.thrown) this.land()
      this.vx *= 0.7; this.vz *= 0.7                     // friction
    }
    if (this.thrown) { this.hitEnemies(); this.collectStars() }
    let sunk = this.grounded && HURTS.includes(tileAt(this.x, this.y - 0.1, this.z))
    if (this.y < FALL_OUT_Y || sunk) this.respawn()
  }

  // walk the way it faces at `speed`, turning around at walls and ledges (chickens, geckos on the floor)
  walkFloor(speed) {
    let [dx, , dz] = dir3(this.yaw)
    let ax = this.x + dx * 0.6, az = this.z + dz * 0.6  // just ahead
    let wall = tileAt(ax, this.y + 0.3, az) != 0
    let ground = groundBelow(ax, this.y + 0.3, az)
    let harm = ground != null && HURTS.includes(tileAt(ax, ground - 0.1, az))   // (lava or water ahead)
    if (wall || ground == null || ground < this.y - 0.6 || harm) {
      this.yaw = (this.yaw + 0.5) % 1
      return
    }
    this.vx = dx * speed
    this.vz = dz * speed
  }

  // knock out any enemy it's touching (while thrown); true if it hit one
  hitEnemies(bounce = true) {
    let hit = false
    for (let e of entities) {
      if (e == this || !e.enemy || e.held || e.dead) continue
      if (dist(e.center(), this.center()) < this.hw + e.hw) {
        e.defeat()
        if (bounce) { this.vx *= -0.3; this.vz *= -0.3 }   // bounce off (a sliding shell plows on)
        hit = true
      }
    }
    return hit
  }

  // a thrown thing picks up any star it flies through
  collectStars() {
    for (let e of entities)
      if ((e instanceof Star && !e.found || e instanceof Gem && !e.dead) && dist(e.center(), this.center()) < e.reach + this.hw) e.collect()
  }

  // for enemies: hurt the player on touch, unless they're spinning (that's how they grab it)
  touchHurts() {
    if (player.spinning || player.hurtTimer > 0) return
    if (dist(this.center(), player.center()) < this.hw + player.r) player.hurt()
  }

  updateLate() {
    if (!this.held) return
    let c = this.carrier                                 // ride on the carrier's head...
    this.x = c.x; this.y = c.y + c.height; this.z = c.z
    this.yaw = c.facing
    if (this.grabT < GRAB_FRAMES) {                      // ...after flying there over GRAB_FRAMES
      let u = ++this.grabT / GRAB_FRAMES, ease = u * u * (3 - 2 * u)
      let [fx, fy, fz] = this.grabFrom
      // sideways: it circles in toward you, turning with your spin
      let a = yaw_to(fx, fz) + c.turn - c.grabTurn, d = dist([fx, fz], [0, 0]) * (1 - ease)
      let [dx, , dz] = dir3(a)
      this.x += dx * d; this.z += dz * d
      // up and down: a hop off the floor, over your head and down onto it (a parabola GRAB_ARC over the head)
      this.y = c.y + fy + (c.height - fy) * u + 4 * GRAB_ARC * u * (1 - u)
      this.yaw = c.facing + c.turn + this.grabYaw * (1 - ease)
      if (this.grabT == GRAB_FRAMES) c.caught?.(this)
    }
  }

  draw() {
    if (!this.held) drawShadow(this.x, this.y, this.z, this.hw * 2)
    vox(this.model, this.x, this.y, this.z, 0, this.yaw, 0, this.scale)
  }
}

// A wooden crate: stand on it, carry it, toss it in an arc.
class Box extends GameObject {
  constructor(x, y, z) {
    super(x, y, z, V.BOX)
    this.scale = 0.9
    this.hw = 0.45; this.h = 0.9; this.r = 0.45
    this.solid = true
  }
}

// The package: carried, thrown and stood on like a box. Every level has one, appearing on its spawn
// pad (PackageSpawn) and coming back there if it's lost: off the edge, into lava or water, or blown up.
// Get it into the mailbox to finish the level (see Mailbox).
class Package extends GameObject {
  constructor(x, y, z) {
    super(x, y, z, V.PACKAGE)
    this.hw = 0.375; this.h = 0.75; this.r = 0.375
    this.solid = true
  }
  respawn() {
    super.respawn()
    sfx(S.POOF)
    sparkleBurst(this.x, this.y + 0.4, this.z, 10, 0.05)
  }
}

// The package's spawn pad: a marker on the floor (it can't be picked up) that puts the package there
// at the start, and again whenever it's lost.
class PackageSpawn extends Entity {
  constructor(x, y, z) {
    super(x, y, z)
    this.solid = true                                    // the package (and you) stand on it
    this.hw = 0.625; this.h = PAD_H
  }
  get top() { return this.y + this.h }
  draw() { vox(V.PACKAGE_SPAWN, this.x, this.y, this.z, 0, 0, 0, 1.25) }
}

// A spring: carried, thrown and stood on like the box, but land on it from a jump (or a fall) and it
// throws you SPRING_HEIGHT up (see Player.physics), with a stretch and a wobble.
class Spring extends GameObject {
  constructor(x, y, z) {
    super(x, y, z, V.SPRING)
    this.scale = 0.9
    this.hw = 0.45; this.h = 0.9; this.r = 0.45
    this.solid = true
    this.boing = 0                                       // frames left of the wobble
  }
  bounce(body) {
    body.vy = SPRING_SPEED
    this.boing = SPRING_FRAMES
    sfx(S.BOING)
    dustRing(this.x, this.y + this.h, this.z, 0.45, 12, 0.05)
  }
  update() {
    super.update()
    if (this.boing > 0) this.boing--
  }
  draw() {
    let u = this.boing / SPRING_FRAMES                   // stretched tall, wobbling down to still
    let sy = 1 + 0.45 * u * cos((1 - u) * 2.5), sxz = 1 / sqrt(sy)
    vox(this.model, this.x, this.y, this.z, 0, this.yaw, 0, this.scale * sxz, this.scale * sy, this.scale * sxz)
  }
}

// A heavy rock: slows you down and shortens your jump while you carry it. Thrown low and short.
class Rock extends GameObject {
  constructor(x, y, z) {
    super(x, y, z, V.ROCK)
    this.scale = 1.2
    this.hw = 0.45; this.h = 0.75; this.r = 0.375
    this.solid = true
    this.throwSpeed = 0.1 * PACE
    this.throwLift = 0.06 * PACE
  }
  get holdMods() { return { ...NO_MODS, speed: 0.6, jump: 0.7 } }
  land() { super.land(); sfx(S.STEP) }
}

// An enemy that walks back and forth, turning at walls and ledges. Touching it hurts, unless you
// spin into it: then you're holding it, and it gives you a double jump and a glide (hold jump).
class Chicken extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.CHICKEN_A)
    this.yaw = yaw                                       // it walks the way its marker faces
    this.hw = 0.35; this.h = 0.9; this.r = 0.35
    this.enemy = true
    this.throwLift = 0.12 * PACE
    this.dizzy = 0
    this.walk = 0                                        // walk-cycle counter, for the animation
  }
  get holdMods() { return { ...NO_MODS, airJumps: 1, glide: true } }

  pickUp(carrier) { super.pickUp(carrier); this.dizzy = 0; sfx(S.CLUCK) }
  land() { super.land(); this.dizzy = DIZZY_FRAMES }
  defeat() { this.knockOut() }

  update() {
    if (this.held) return
    let walking = this.dizzy == 0 && this.grounded && !this.thrown
    if (this.dizzy > 0) this.dizzy--
    if (walking) this.patrol()
    this.walk = walking ? this.walk + 1 : 0
    super.update()
    if (this.dizzy == 0 && !this.thrown) this.touchHurts()
  }

  patrol() { this.walkFloor(CHICKEN_SPEED) }

  draw() {
    if (!this.held) drawShadow(this.x, this.y, this.z, 0.7)
    let freq = 5
    let g = gait(this.walk, freq)                        // sway, hop and squash like the hero
    let frame = this.walk > 0 ? V.CHICKEN_A + flr(this.walk / freq) % 2 : V.CHICKEN_A
    let yaw = this.yaw + g.sway, sq = g.sq
    if (this.held) {                                     // struggling to get away: wobbly squash, wriggling
      sq = 1 + 0.12 * sin(time() * 5) + 0.05 * sin(time() * 13)
      yaw += 0.04 * sin(time() * 7)
    }
    if (this.held ? !player.grounded : !this.grounded) frame = V.CHICKEN_A + flr(time() * 8) % 2   // flapping
    if (this.dizzy > 0) yaw = this.yaw + time() * 2
    let w = this.scale / sqrt(sq)                        // keep the volume
    vox(frame, this.x, this.y + g.hop * 0.6, this.z, 0, yaw, 0, w, this.scale * sq, w)
  }
}

// A helicopter: floats HELI_FLOAT above the floor, patrolling HELI_RANGE blocks the way its marker
// faces (or up to a wall) and back home again. Touching it hurts, unless you spin into it. Held, it
// lets you hover: past the top of a jump, hold jump to stay at that height (let go and hold again to
// hover again). Thrown, it falls in an arc, lands dizzy, then floats back up and patrols from there.
class Heli extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.HELI)
    this.yaw = yaw
    this.hw = 0.35; this.h = 0.65; this.r = 0.33
    this.enemy = true
    this.throwLift = 0.12 * PACE
    this.dizzy = 0
    this.setHome()
  }
  get holdMods() { return { ...NO_MODS, hover: true } }

  // patrol from where it is now: out along its yaw, then back here
  setHome() {
    this.home = [this.x, this.z]
    this.floatY = this.y + HELI_FLOAT
    this.out = true
  }
  pickUp(carrier) { super.pickUp(carrier); this.dizzy = 0 }
  land() { super.land(); this.dizzy = DIZZY_FRAMES }
  defeat() { this.knockOut() }

  update() {
    if (this.held) return
    if (this.thrown || this.dizzy > 0) {                 // falling from a throw, or dizzy on the floor
      super.update()
      if (this.dizzy > 0 && --this.dizzy == 0) this.setHome()   // patrol from here
      return
    }
    this.patrol()
    this.touchHurts()
  }

  patrol() {
    this.vy = (this.floatY - this.y) * 0.1                // ease to its flying height
    let [dx, , dz] = dir3(this.yaw), sign = this.out ? 1 : -1
    let gone = dist([this.x, this.z], this.home)
    let ahead = tileAt(this.x + dx * sign * 0.6, this.y + 0.3, this.z + dz * sign * 0.6) != 0
    if (this.out && (gone >= HELI_RANGE || ahead)) { this.out = false; sign = -1 }
    else if (!this.out && (gone < HELI_SPEED * 2 || ahead)) { this.out = true; sign = 1 }
    this.vx = dx * sign * HELI_SPEED
    this.vz = dz * sign * HELI_SPEED
    moveBody(this)                                       // no gravity
    this.grounded = false
  }

  draw() {
    let flying = !this.held && !this.thrown && this.dizzy == 0
    if (!this.held) drawShadow(this.x, this.y, this.z, 0.7)
    let bob = flying ? 0.06 * sin(time() * 1.5) : 0
    let yaw = this.dizzy > 0 ? this.yaw + time() * 2 : this.yaw
    vox(this.model, this.x, this.y + bob, this.z, 0, yaw, 0)
    // the propeller: spinning while it flies or while you hover, still otherwise
    let spinning = flying || (this.held && player.hovering)
    vox(V.PROPELLER, this.x, this.y + bob + 0.85, this.z, 0, spinning ? time() * 4 : yaw, 0)
  }
}

// A gecko. It starts on a wall: its marker sits on the wall's face, its yaw the way it faces (out of
// the wall), and it crawls GECKO_RANGE blocks along the wall and back, head first, turning where the
// wall ends. Touching it hurts, unless you spin into it. Held, it lets you climb walls (see
// Player.climbing); while you climb, it crawls on the wall above your head, belly to the wall. Thrown
// or dropped, it falls, lies dizzy a while, then walks the floor like a chicken.
class Gecko extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.GECKO)
    this.yaw = yaw
    this.hw = 0.3; this.h = 0.9; this.r = 0.3
    this.enemy = true
    this.throwLift = 0.12 * PACE
    this.dizzy = 0
    this.state = 'wall'                                  // 'wall', 'loose' (falling or dizzy) or 'floor'
    this.home = [x, z]
    this.out = true
    this.walk = 0
  }
  get holdMods() { return { ...NO_MODS, climb: true } }

  pickUp(carrier) { super.pickUp(carrier); this.state = 'loose'; this.dizzy = 0; this.h = 0.4; this.walk = 0 }
  release() { super.release(); this.state = 'loose' }
  land() { super.land(); this.dizzy = DIZZY_FRAMES }
  defeat() { this.knockOut() }

  update() {
    if (this.held) return
    if (this.state == 'wall') {
      this.crawlWall()
      this.touchHurts()
      return
    }
    if (this.state == 'floor' && this.grounded) {
      this.walkFloor(GECKO_SPEED * 1.3)
      this.walk++
    }
    super.update()                                       // physics, off the wall
    if (this.state == 'loose' && this.grounded && !this.thrown && this.dizzy == 0) this.dizzy = DIZZY_FRAMES
    if (this.dizzy > 0 && --this.dizzy == 0) this.state = 'floor'   // up again: off it walks
    if (this.state == 'floor') this.touchHurts()
  }

  // along the wall and back home, turning where the wall ends or something's in the way
  crawlWall() {
    let [nx, , nz] = dir3(this.yaw), t = [-nz, nx], sign = this.out ? 1 : -1
    let ax = this.x + t[0] * sign * 0.5, az = this.z + t[1] * sign * 0.5   // just ahead along the wall
    let wallGoes = tileAt(ax - nx * 0.2, this.y + this.h / 2, az - nz * 0.2) != 0
    let blocked = tileAt(ax + nx * 0.2, this.y + this.h / 2, az + nz * 0.2) != 0
    let gone = dist([this.x, this.z], this.home)
    if (this.out && (gone >= GECKO_RANGE || !wallGoes || blocked)) { this.out = false; return }
    if (!this.out && (gone < GECKO_SPEED * 2 || !wallGoes || blocked)) { this.out = true; return }
    this.x += t[0] * sign * GECKO_SPEED
    this.z += t[1] * sign * GECKO_SPEED
    this.walk++
  }

  updateLate() {
    let c = this.carrier
    if (c && !c.climb) this.walk++                       // on your head: legs paddling, trying to get away
    if (!c || !c.climb) return super.updateLate()
    let n = c.climb                                      // on the wall above your head: its belly on the wall's face
    this.x = c.x - n[0] * c.r; this.y = c.y + 0.8; this.z = c.z - n[1] * c.r
    this.yaw = yaw_to(n[0], n[1])
    this.grabT = GRAB_FRAMES
  }

  draw() {
    let c = this.carrier
    if (this.state == 'wall' || (c && c.climb)) {
      // on a wall: turned about the wall's normal (roll) so the head points the way it crawls
      let walk = c ? c.walk : this.walk
      let dir = c ? c.climbDir : [this.out ? 1 : -1, 0]   // [along the wall, up]
      let frame = walk > 0 ? [V.GECKO, V.GECKO_B][flr(walk / 8) % 2] : V.GECKO
      let roll = Math.atan2(dir[0], dir[1]) / (2 * Math.PI)   // head up is roll 0; along the wall is a quarter turn
      if (walk > 0) roll += gait(walk, 8).sway           // the walk cycle's sway, turning about the wall
      let cy = c ? c.y + 1.25 : this.y + this.h / 2      // the wall model's pivot is its middle; held, above your head
      vox(frame, this.x, cy, this.z, 0, this.yaw, roll)
      return
    }
    // on the floor, flying, or on your head: lying flat, head the way it faces
    if (!this.held) drawShadow(this.x, this.y, this.z, 0.6)
    let moving = this.walk > 0 && (this.state == 'floor' || this.held)   // walking, or paddling on your head
    let frame = moving ? [V.GECKO_FLOOR, V.GECKO_FLOOR_B][flr(this.walk / 6) % 2] : V.GECKO_FLOOR
    let yaw = this.yaw + (moving ? gait(this.walk, 6).sway : 0)   // the walk cycle's sway
    if (this.dizzy > 0) yaw = this.yaw + time() * 2
    vox(frame, this.x, this.y, this.z, 0, yaw, 0)
  }
}

// A turtle: walks like a chicken, and touching it hurts unless you spin into it. Picked up, it
// hides in its shell. Thrown straight down (no direction), it lies stunned, then walks off again.
// Thrown in a direction, the shell slides along the floor for SHELL_FRAMES, bouncing off walls,
// knocking out enemies, pressing buttons, picking up stars and skimming over lava and water, then
// the turtle climbs out (and sinks, if it's on lava or water).
class Turtle extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.TURTLE)
    this.yaw = yaw
    this.hw = 0.4; this.h = 0.6; this.r = 0.3
    this.enemy = true
    this.state = 'walk'                                  // 'walk', 'shell' (held, stunned or falling) or 'slide'
    this.dizzy = 0
    this.slideT = 0
    this.walk = 0
  }

  pickUp(carrier) { super.pickUp(carrier); this.state = 'shell'; this.dizzy = 0 }
  release() { super.release(); this.state = 'shell' }
  throwToward(dx, dz) {                                // off it slides
    super.throwToward(dx, dz)
    this.vx = dx * SHELL_SPEED; this.vz = dz * SHELL_SPEED; this.vy = 0
    this.state = 'slide'
    this.slideT = SHELL_FRAMES
  }
  land() { super.land(); this.dizzy = DIZZY_FRAMES }
  respawn() { super.respawn(); this.state = 'walk'; this.dizzy = 0 }
  defeat() { this.knockOut() }

  update() {
    if (this.held) return
    if (this.state == 'slide') return this.slide()
    if (this.state == 'walk' && this.grounded) { this.walkFloor(TURTLE_SPEED); this.walk++ }
    super.update()
    if (this.state == 'shell' && this.grounded && !this.thrown && this.dizzy == 0) this.dizzy = DIZZY_FRAMES
    if (this.dizzy > 0 && --this.dizzy == 0) this.state = 'walk'   // out it comes
    if (this.state == 'walk') this.touchHurts()
  }

  slide() {
    let vx = this.vx, vz = this.vz
    this.vy = max(this.vy - GRAVITY, -MAX_FALL)
    this.grounded = moveBody(this).grounded
    if (abs(this.vx) < abs(vx) * 0.5) { this.vx = -vx; sfx(S.STEP) }   // a wall: bounce back
    if (abs(this.vz) < abs(vz) * 0.5) { this.vz = -vz; sfx(S.STEP) }
    this.hitEnemies(false)
    this.collectStars()
    if (this.grounded && this.slideT % 6 == 0) dustRing(this.x, this.y, this.z, 0.3, 2, 0.02)
    if (--this.slideT <= 0) { this.state = 'walk'; this.thrown = false; this.vx = this.vz = 0 }
    if (this.y < FALL_OUT_Y) this.respawn()              // (a sliding shell skims over lava and water)
  }

  draw() {
    if (!this.held) drawShadow(this.x, this.y, this.z, 0.8)
    if (this.state != 'walk') {                         // in its shell
      let yaw = this.state == 'slide' ? time() * 3 : this.yaw
      if (this.dizzy > 0 && this.dizzy < 30) yaw = this.yaw + 0.03 * sin(time() * 8)   // about to come out: a wobble
      return vox(V.SHELL, this.x, this.y, this.z, 0, yaw, 0)
    }
    let g = gait(this.walk, 8)
    let frame = this.walk > 0 ? [V.TURTLE, V.TURTLE_B][flr(this.walk / 8) % 2] : V.TURTLE
    vox(frame, this.x, this.y + g.hop * 0.3, this.z, 0, this.yaw + g.sway, 0)
  }
}

// A bomb: walks about harmlessly. Pick it up and its fuse lights: FUSE_FRAMES later it blows up
// (explode: cracked blocks break, enemies are knocked out, and you're hurt if you're close, or still
// holding it). Anything thrown into it sets it off at once. BOMB_RETURN after a blast, a new bomb
// walks in at its marker.
class Bomb extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.BOMB)
    this.yaw = yaw
    this.home = [x, y, z, yaw]
    this.hw = 0.4; this.h = 0.8; this.r = 0.4
    this.enemy = true                                    // (so thrown things set it off; it doesn't hurt to touch)
    this.fuse = 0                                        // frames left once lit (0: not lit)
    this.gone = 0                                        // frames until it comes back after a blast
    this.walk = 0
  }
  canPickUp() { return !this.gone && super.canPickUp() }
  pickUp(carrier) {
    super.pickUp(carrier)
    if (!this.fuse) { this.fuse = FUSE_FRAMES; sfx(S.FUSE) }
  }
  defeat() { this.blowUp() }
  respawn() { this.blowUp() }

  blowUp() {
    if (this.gone) return
    if (this.held) { this.carrier.held = null; this.release() }
    this.gone = BOMB_RETURN                              // (set first: a blast can set off other bombs)
    explode(this.x, this.y + 0.4, this.z)
    ;[this.x, this.y, this.z, this.yaw] = this.home     // waits at its marker, out of sight
    this.vx = this.vy = this.vz = 0
    this.fuse = 0; this.thrown = false; this.grounded = false
  }

  update() {
    if (this.gone) {
      if (--this.gone == 0) entities.push(new Puff(this.x, this.y, this.z))   // back it walks
      return
    }
    if (this.fuse > 0) {
      if (--this.fuse == 0) return this.blowUp()
      if (this.fuse % 20 == 0) sfx(S.FUSE)
      if (this.fuse % 3 == 0) bits.push({ x: this.x + rnd(0.2) - 0.1, y: this.y + 1.05, z: this.z + rnd(0.2) - 0.1,
        vx: rnd(0.04) - 0.02, vy: 0.03, vz: rnd(0.04) - 0.02, c: [10, 9, 7][flr(rnd(3))], s: 0.08, life: 10, g: 0.004 })
    }
    if (this.held) return
    if (!this.fuse && this.grounded && !this.thrown) { this.walkFloor(BOMB_SPEED); this.walk++ }
    super.update()
  }

  draw() {
    if (this.gone) return
    if (!this.held) drawShadow(this.x, this.y, this.z, 0.8)
    let g = gait(this.walk, 8)
    let frame = this.walk > 0 && !this.fuse ? [V.BOMB, V.BOMB_B][flr(this.walk / 8) % 2] : V.BOMB
    let sq = 1
    if (this.fuse > 0) {                                 // lit: pulsing, and flashing faster as it runs out
      sq = 1 + 0.08 * sin(time() * (this.fuse < 60 ? 6 : 2))
      if (flr(this.fuse / (this.fuse < 60 ? 3 : 8)) % 2 == 0) fillp(0.5, 8)
    }
    let w = 1 / sqrt(sq)
    vox(frame, this.x, this.y + (this.fuse ? 0 : g.hop * 0.3), this.z, 0, this.yaw + (this.fuse ? 0 : g.sway), 0, w, sq, w)
    fillp()
  }
}

// A rocket: flies straight ahead until it hits something or ROCKET_LIFE frames pass, then blows up.
// Touching it hurts, unless you spin into it: then you're holding it, and you run 1.5 times as fast.
// Thrown, it flies straight the way you toss it (a long-range shot); dropped, it flies on the way it faces.
class Rocket extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.ROCKET)
    this.yaw = yaw
    this.scale = 1.5
    this.hw = 0.25; this.h = 0.4; this.r = 0.2
    this.enemy = true
    this.throwSpeed = ROCKET_THROW_SPEED
    this.throwLift = 0
    this.age = 0
    this.fly(ROCKET_SPEED)
  }
  get holdMods() { return { ...NO_MODS, speed: 1.5 } }

  fly(speed) {                                           // straight ahead, and a fresh flight time
    let [dx, , dz] = dir3(this.yaw)
    this.vx = dx * speed; this.vy = 0; this.vz = dz * speed
    this.age = 0
  }
  release() { super.release(); this.fly(ROCKET_SPEED) }
  throwToward(dx, dz) {                                 // from chest height, so it can hit things on the ground
    let c = this.carrier
    super.throwToward(dx, dz)
    this.y = c.y + 0.35
    this.age = 0
  }
  throwDown(p) { super.throwDown(p); this.vy = -0.2 * PACE }   // straight into the floor: boom, and up you go
  respawn() { this.defeat() }

  update() {
    if (this.held) return
    let hit = moveBody(this)                             // no gravity
    if (hit.touched || ++this.age > ROCKET_LIFE) return this.defeat()
    if (this.thrown) { this.collectStars(); if (this.hitEnemies()) return this.defeat() }
    else this.touchHurts()
    if (this.age % 3 == 0) {                             // a puff of smoke behind
      let [dx, , dz] = dir3(this.yaw)
      bits.push({ x: this.x - dx * 0.5, y: this.y + 0.2, z: this.z - dz * 0.5, vx: 0, vy: 0.005, vz: 0,
        c: 6, s: 0.15, life: 14, g: 0 })
    }
  }

  defeat() {                                             // blow up
    if (this.dead) return
    this.dead = true
    if (this.held) { this.carrier.held = null; this.release() }
    explode(this.x, this.y + 0.2, this.z)
  }
}

// A launcher: fires a rocket the way its marker faces every LAUNCH_EVERY frames, while you're within
// LAUNCH_RANGE. Solid, and too heavy to lift.
class Launcher extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.LAUNCHER)
    this.yaw = yaw
    this.hw = 0.5; this.h = 1; this.r = 0.5
    this.solid = true
    this.timer = LAUNCH_EVERY / 2
  }
  canPickUp() { return false }

  update() {
    super.update()                                       // it sits on the floor like anything else
    if (--this.timer > 0) return
    this.timer = LAUNCH_EVERY
    if (dist(this.center(), player.center()) > LAUNCH_RANGE) return
    let [dx, , dz] = dir3(this.yaw), out = this.hw + 0.35   // from just outside its mouth
    entities.push(new Rocket(this.x + dx * out, this.y + 0.35, this.z + dz * out, this.yaw))
    sfx(S.LAUNCH)
    dustRing(this.x + dx * out, this.y + 0.3, this.z + dz * out, 0.1, 8, 0.03)
  }
}

// A button on the floor: pressed while you or any object (not held) rests on it. It can't be picked
// up, doesn't get in the way, and stays where its marker puts it. Four kinds, by marker:
//   button (15, red)       on while something is on it
//   stay button (24, blue)  on for good once pressed
//   toggle (25, purple)     each press flips it; green while on. Toggles with the same id share one switch
//   timed (26, orange)      on for a while after each press; its yaw is seconds * 10 + id
//                           (yaw 30: 3 seconds on signal 0; yaw 52: 5 seconds on signal 2)
// Every other kind's yaw is its id. signal(id) reads them.
const BUTTON_KINDS = { [V.BUTTON]: 'hold', [V.BUTTON_STAY]: 'stay', [V.BUTTON_TOGGLE]: 'toggle', [V.BUTTON_TIMED]: 'timed' }
class Button extends GameObject {
  constructor(x, y, z, yaw, model = V.BUTTON) {
    super(x, y, z, model)
    this.kind = BUTTON_KINDS[model]
    let v = max(0, Math.round(yaw))
    this.id = this.kind == 'timed' ? v % 10 : v
    this.frames = flr(v / 10) * 60                      // a timed button's time on
    this.hw = 0.5; this.h = 0.25; this.r = 0.3
    this.pressed = false                                 // something is on it right now
    this.latched = false                                 // a stay button, once pressed
    this.timer = 0                                       // a timed button's frames left
  }
  get on() {                                           // for signal()
    if (this.kind == 'stay') return this.latched
    if (this.kind == 'toggle') return !!toggles[this.id]
    if (this.kind == 'timed') return this.timer > 0
    return this.pressed
  }
  canPickUp() { return false }

  // is something resting on the plate? (at about its height, and covering it at least half its own width)
  restingOn(e) {
    let reach = this.hw + (e.hw ?? 0.2) * 0.5
    return abs(e.x - this.x) < reach && abs(e.z - this.z) < reach && abs(e.y - this.y) < 0.4
  }

  update() {                                           // fixed to the floor: no physics of its own
    let now = (player.grounded && this.restingOn(player)) ||
      entities.some(e => e instanceof GameObject && e != this && !e.held && e.grounded && this.restingOn(e))
    if (now && !this.pressed) this.press()
    if (!now && this.pressed && this.kind == 'hold') sfx(S.CLICK)
    this.pressed = now
    if (this.timer > 0) {                              // ticking, faster in the last second
      this.timer--
      if (this.timer % (this.timer < 60 ? 10 : 30) == 0) sfx(S.TICK)
    }
  }

  press() {                                            // the moment something lands on it
    if (this.kind == 'hold') sfx(S.CLICK)
    if (this.kind == 'stay') { if (!this.latched) sfx(S.SWITCH); this.latched = true }
    if (this.kind == 'toggle') { toggles[this.id] = !toggles[this.id]; sfx(S.SWITCH) }
    if (this.kind == 'timed') { this.timer = this.frames; sfx(S.SWITCH) }
  }

  draw() {
    let down = this.pressed || this.latched
    if (this.kind == 'toggle' && this.on) { pal(2, 11); pal(14, 7) }          // green while on
    if (this.kind == 'timed' && this.on && flr(this.timer / 8) % 2 == 0) pal(9, 10)   // blinking while on
    vox(this.model, this.x, this.y, this.z, 0, 0, 0, 1, down ? 0.4 : 1, 1)
    pal()
  }
}

// A key: an ordinary thing to carry (you can't stand on it). Thrown (or set down) at a lock, it goes in.
class Key extends GameObject {
  constructor(x, y, z) {
    super(x, y, z, V.KEY)
    this.scale = 1.4
    this.hw = 0.3; this.h = 0.3; this.r = 0.2
    this.lock = null      // the lock it's in
  }
  pickUp(carrier) {
    if (this.lock) {                                     // pulled out of a lock
      this.lock.key = null
      this.lock = null
      sfx(S.KEY_OUT)
    }
    super.pickUp(carrier)
  }
  update() {
    if (this.lock) return                                // held still in its keyhole
    super.update()
  }
}

// A big padlock: can't be lifted, and blocks the way. A key that isn't in anyone's hands (thrown, set
// down or lying there) near either keyhole (front or back) goes in, and the lock is on until the key
// is taken out with a spin. Carrying a key past a lock does nothing: you throw it in. Its marker's
// yaw is its id, for signal(id). One key can serve several locks, one at a time.
class Lock extends GameObject {
  constructor(x, y, z, yaw) {
    super(x, y, z, V.LOCK)
    this.id = max(0, Math.round(yaw))
    this.scale = 1.5
    this.hw = 0.56; this.h = 1.5; this.r = 0.5
    this.solid = true
    this.key = null
  }
  get on() { return this.key != null }                 // for signal()
  canPickUp() { return false }
  keyhole(side) { return [this.x, this.y + 0.35, this.z + side * (this.hw + 0.25)] }   // side: 1 front (+z), -1 back

  update() {                                           // fixed in place: no physics of its own
    if (this.key) return
    for (let k of entities) {
      if (!(k instanceof Key) || k.lock || k.held || k.dead) continue
      let side = k.z >= this.z ? 1 : -1, [hx, , hz] = this.keyhole(side)
      let near = dist([k.x, k.z], [hx, hz]) < KEY_REACH                  // across the ground...
      let level = k.y > this.y - 0.5 && k.y < this.top + 0.5               // ...anywhere up to just over its top
      if (near && level) return this.insert(k, side)
    }
  }

  insert(k, side) {
    k.lock = this
    this.key = k
    k.thrown = false
    k.vx = k.vy = k.vz = 0
    ;[k.x, k.y, k.z] = this.keyhole(side)
    k.yaw = side > 0 ? 0.5 : 0                          // tip pointing into the keyhole
    sfx(S.UNLOCK)
    dustRing(k.x, k.y, k.z, 0.1, 8, 0.03)
  }

  draw() {
    drawShadow(this.x, this.y, this.z, 1.3)
    vox(this.model, this.x, this.y, this.z, 0, 0, 0, this.scale)
  }
}

// A map of the scene switched on and off (see onOffMap). Runs first each frame (updateEarly).
class OnOffMap extends Entity {
  constructor(m, when) { super(0, 0, 0); this.m = m; this.when = when; this.isOn = null; this.apply() }
  updateEarly() { this.apply() }
  apply() {
    let on = !!this.when()
    if (on == this.isOn) return
    this.isOn = on                                       // (not "solid": that means "stand on me" for objects)
    if (on) ghostMaps.delete(this.m); else ghostMaps.add(this.m)
    solidMaps = levelMaps.filter(m => !ghostMaps.has(m) && !hiddenMaps.has(m))
  }
}

// A map of the scene moving between two poses (see moveMap): t runs 0 (from) to 1 (to).
class MapMover extends Entity {
  constructor(m, from, to, when) {
    super(0, 0, 0)
    this.m = m; this.from = from; this.to = to; this.when = when
    this.t = 0
    this.place()
  }
  update() {
    let goal = this.when() ? 1 : 0
    if (goal == this.t) return
    if (this.t == 0 || this.t == 1) sfx(S.BRIDGE)      // starting to move
    this.t = mid(this.t - 1 / MOVE_MAP_FRAMES, goal, this.t + 1 / MOVE_MAP_FRAMES)
    this.place()
  }
  place() {
    let u = this.t * this.t * (3 - 2 * this.t)          // eased at both ends
    carryRiders(this.m, () => {
      if (this.from.pos) map_set_pos(this.m, lerp(this.from.pos, this.to.pos, u))
      if (this.from.angle) map_set_angle(this.m, lerp(this.from.angle, this.to.angle, u))
    })
  }
}

// A map of the scene that keeps turning (see spinMap). With a pause it turns a quarter turn, snaps
// to exactly a quarter, and rests `pause` frames before the next.
class MapSpinner extends Entity {
  constructor(m, rate, pause) {
    super(0, 0, 0)
    this.m = m
    this.rate = rate.map(r => r / 60)                    // turns per frame
    this.pause = pause
    this.angle = [0, 0, 0]
    this.base = [0, 0, 0]                                // where the current quarter turn started
    this.turned = 0                                      // how far into it (in turns)
    this.wait = 0
  }
  update() {
    if (this.wait > 0) { this.wait--; return }
    let step = max(...this.rate.map(abs))
    this.angle = this.angle.map((a, i) => a + this.rate[i])
    if (this.pause) {
      this.turned += step
      if (this.turned >= 0.25) {                         // a quarter done: land on it exactly, then rest
        this.angle = this.base.map((a, i) => a + Math.sign(this.rate[i]) * 0.25)
        this.base = this.angle.slice()
        this.turned = 0
        this.wait = this.pause
      }
    }
    carryRiders(this.m, () => map_set_angle(this.m, this.angle))
  }
}

// ---------------------------------------------------------------- 7. scenery
// A door in the hub: walk into it to play its level, once you have enough stars.
class Door extends Entity {
  constructor(x, y, z, yaw, index) {
    super(x, y, z)
    this.yaw = yaw                                       // the marker's yaw points into the wall behind it
    this.index = index
    this.level = LEVELS[index]
    this.near = false
  }
  get open() { return levelOpen(this.index) }
  // a point in the door's own terms: how far to its side, and how far in (negative = in front)
  local(x, z) {
    let [fx, , fz] = dir3(this.yaw), dx = x - this.x, dz = z - this.z
    return { side: abs(dx * fz - dz * fx), in: dx * fx + dz * fz }
  }
  // where you stand when you come back out of it
  front() {
    let [fx, , fz] = dir3(this.yaw)
    return [this.x - fx * 2, this.z - fz * 2]
  }
  update() {
    let p = this.local(player.x, player.z)
    this.near = p.side < 1.5 && p.in > -2.5 && p.in < 1
    if (this.open && p.side < 0.9 && abs(p.in) < 0.6 && player.grounded) changeScene(() => enterLevel(this.index))
  }
  draw() {
    if (this.level?.bonus != null) { pal(2, 9); pal(13, 10); pal(14, 7) }   // bonus levels: gold
    if (this.level?.final) { pal(2, 14); pal(13, 7); pal(14, 10) }           // the final level: pink and white
    if (!this.open) for (let c of [2, 13, 14]) pal(c, 5)   // locked: grey inside
    vox(V.DOOR, this.x, this.y, this.z, 0, this.yaw, 0, 2)
    pal()
  }
  drawHud() {
    if (!this.near || !this.level) return
    let lv = this.level, bonus = lv.bonus
    let label = lv.final ? 'the final delivery' : bonus != null ? `bonus ${LEVELS.slice(0, this.index + 1).filter(l => l.bonus != null).length}`
      : `level ${LEVELS.slice(0, this.index + 1).filter(l => l.bonus == null && !l.final).length}`
    printc(`${label}: ${lv.name}`, 200, lv.final ? 14 : bonus != null ? 10 : 7, 0)
    if (!this.open) return printc(lv.final ? `needs all ${TOTAL_STARS} stars and every level (you have ${totalStars()})`
      : bonus != null ? `needs ${bonus} stars (you have ${totalStars()})` : 'beat the level before it first', 214, 8, 0)
    let best = progress.best[this.level.scene]
    let found = (progress.stars[this.level.scene] || []).length
    printc(`stars found ${found}` + (best ? `   best ${best.toFixed(1)}s` : ''), 214, 7, 0)
  }
}

// A signpost: stands in place, bobbing a little to catch your eye, and talks when you come close.
// Its words (SIGN_LINES, picked by the marker's yaw) appear a letter a frame in a box at the bottom.
// It can't be picked up. Only one sign talks at a time: the global `talker`.
class Signpost extends Entity {
  constructor(x, y, z, yaw) {
    super(x, y, z)
    this.line = max(0, Math.round(yaw))
  }
  get text() { return SIGN_LINES[this.line] || '' }
  distTo() { return dist([player.x, player.z], [this.x, this.z]) }
  update() {
    let d = this.distTo(), dy = abs(player.y - this.y)
    if (talker == this && (d > TALK_FAR || dy > 3)) talker = null
    let closer = !talker || d < talker.distTo()
    if (talker != this && d < TALK_NEAR && dy < 2 && closer) { talker = this; talkT = 0 }
  }
  draw() {
    drawShadow(this.x, this.y, this.z, 0.8)
    let sq = 1 + 0.07 * sin(time() * 0.9)                // stretch and squash in place
    let w = 1.3 / sqrt(sq)
    vox(V.SIGN, this.x, this.y, this.z, 0, 0, 0, w, 1.3 * sq, w)
  }
  drawHud() { if (talker == this) drawTextBox('Sign', this.text, talkT, 9) }
}

// Any marker without a class of its own: drawn as it is (trees and other scenery).
class Decor extends Entity {
  constructor(model, x, y, z, yaw) { super(x, y, z); this.model = model; this.yaw = yaw }
  draw() { vox(this.model, this.x, this.y, this.z, 0, this.yaw, 0) }
}

// A little cloud where something vanished.
// Waits RESPAWN_FRAMES, then puts a fresh thing at a marker (a knocked-out enemy coming back).
class Respawner extends Entity {
  constructor(m) { super(m.x, m.y, m.z); this.m = m; this.t = RESPAWN_FRAMES }
  update() {
    if (--this.t > 0) return
    this.dead = true
    let m = this.m, e = spawn(m.v, m.x, m.y, m.z, m.yaw)
    e.marker = m
    entities.push(e)
    entities.push(new Puff(e.x, e.y, e.z))
  }
  draw() {}
}

// A checkpoint flag. Touch it and you start from it after getting hurt; the package touching it (carried
// past or thrown) makes it the package's spawn point. The flag goes red once you've touched it.
class Checkpoint extends Entity {
  constructor(x, y, z, yaw) {
    super(x, y, z)
    this.yaw = yaw
    this.mine = false
  }
  update() {
    let near = (x, z, y) => dist([x, z], [this.x, this.z]) < CHECKPOINT_REACH && abs(y - this.y) < 1.5
    if (!this.mine && near(player.x, player.z, player.y)) {
      this.mine = true
      for (let c of entities) if (c instanceof Checkpoint && c != this) c.mine = false
      let [fx, , fz] = dir3(this.yaw)
      player.start = [this.x + fx, this.y, this.z + fz, this.yaw]
      sfx(S.GEM)
      sparkleBurst(this.x, this.y + 1, this.z, 10, 0.05)
    }
    let pkg = entities.find(e => e instanceof Package && !e.dead)
    if (pkg && near(pkg.x, pkg.z, pkg.held ? pkg.carrier.y : pkg.y)) pkg.spawn = [this.x, this.y + PAD_H, this.z]
  }
  draw() { vox(this.mine ? V.CHECKPOINT_ON : V.CHECKPOINT, this.x, this.y, this.z, 0, this.yaw, 0, 1.25) }
}

class Puff extends Entity {
  constructor(x, y, z) { super(x, y, z); this.t = 0 }
  update() { if (++this.t > 16) this.dead = true }
  draw() {
    let s = this.t / 16
    for (let i = 0; i < 6; i++) {
      let [dx, , dz] = dir3(i / 6)
      sphere(this.x + dx * s * 0.8, this.y + 0.4 + s * 0.3, this.z + dz * s * 0.8, 0.25 * (1 - s), 7, 6)
    }
  }
}

// An explosion's flash and smoke: a black ball the size of the blast for BLAST_BLACK frames, then a white
// one (these play during the freeze in explode), shrinking away; then puffs of smoke billow up and fade.
class Blast extends Entity {
  constructor(x, y, z, r) {
    super(x, y, z)
    this.r = r; this.t = 0
    this.smoke = []
    for (let i = 0; i < 7; i++) {
      let [dx, dy, dz] = dir3(rnd(1), rnd(0.25))
      let d = r * (0.2 + rnd(0.5))
      this.smoke.push({ x: x + dx * d, y: y + dy * d, z: z + dz * d, s: 0.5 + rnd(0.4), c: i % 2 ? 5 : 6,
        wait: BLAST_FLASH + flr(rnd(6)), vy: 0.012 + rnd(0.01) })
    }
  }
  update() {                                           // (the freeze in explode counts its first frames)
    if (this.t >= BLAST_FREEZE && ++this.t > BLAST_FLASH + 50) this.dead = true
  }
  draw() {
    let t = this.t
    outline()                                            // (no outlines on the flash or the smoke)
    if (t < BLAST_BLACK) sphere(this.x, this.y, this.z, this.r, 0, 16)
    else if (t < BLAST_FLASH) {
      let u = max(0, (t - BLAST_FREEZE) / (BLAST_FLASH - BLAST_FREEZE))   // full size during the freeze, then shrinking
      sphere(this.x, this.y, this.z, this.r * (1 - u * u), 7, 16)
    }
    for (let p of this.smoke) {
      let a = t - p.wait                                 // each puff pops out, then drifts up, growing and fading away
      if (a < 0 || a > 40) continue
      let u = a / 40
      fillp(u, -1)
      sphere(p.x, p.y + p.vy * a, p.z, p.s * (min(1, a / 4) + 0.6 * u), p.c, 8)
    }
    fillp()
    outline(0)
  }
}

// ---------------------------------------------------------------- 8. helpers and game flow
// Move a body (x, y, z at its feet; r; vx, vy, vz) through the level maps and solid objects, in
// steps short enough that a fast body can't sink into a block. Velocity going into whatever it
// touches is removed (so landing stops a fall and walls stop a throw). Returns { grounded, touched }:
// standing on something, and touching anything at all (rockets blow up on that). Also sets
// b.groundMap: the map it stands on (-1 for none), so moving maps can carry it (see carryRiders).
function moveBody(b) {
  let steps = max(1, ceil(max(abs(b.vx), abs(b.vy), abs(b.vz)) / (b.r * 0.5)))
  let grounded = false, touched = false, groundMap = -1, groundObj = null
  for (let i = 0; i < steps; i++) {
    let cx = b.x + b.vx / steps, cy = b.y + b.r + b.vy / steps, cz = b.z + b.vz / steps
    let [x, y, z, nx, ny, nz, standsOn] = mpush(solidMaps, cx, cy, cz, b.r)
    // judge the floor by what mpush says we stand on: against a wall, the overall push is
    // mostly sideways even while we stand on the ground
    if (standsOn >= 0) { grounded = true; groundMap = standsOn }
    if (nx || ny || nz) touched = true
    stopInto(b, nx, ny, nz)
    for (let s of entities) {
      if (!s.solid || s == b || s.held) continue
      let push = pushOutOfBox(x, y, z, b.r, s)
      if (!push) continue
      ;[x, y, z, nx, ny, nz] = push
      touched = true
      if (ny > 0.5) { grounded = true; groundObj = s }
      stopInto(b, nx, ny, nz)
    }
    b.x = x; b.y = y - b.r; b.z = z
  }
  if (grounded && b.vy < 0) b.vy = 0
  b.groundMap = groundMap
  b.groundObj = groundObj                               // the solid object it stands on (springs bounce you)
  return { grounded, touched }
}

// remove the part of b's velocity that goes against the push direction n
function stopInto(b, nx, ny, nz) {
  let len = sqrt(nx * nx + ny * ny + nz * nz)
  if (len == 0) return
  nx /= len; ny /= len; nz /= len
  let into = b.vx * nx + b.vy * ny + b.vz * nz
  if (into < 0) { b.vx -= into * nx; b.vy -= into * ny; b.vz -= into * nz }
}

// push a ball (center cx, cy, cz, radius r) out of a solid object's box; null if they don't touch
function pushOutOfBox(cx, cy, cz, r, o) {
  let x0 = o.x - o.hw, x1 = o.x + o.hw, y0 = o.y, y1 = o.y + o.h, z0 = o.z - o.hw, z1 = o.z + o.hw
  let px = mid(x0, cx, x1), py = mid(y0, cy, y1), pz = mid(z0, cz, z1)   // nearest point on the box
  let dx = cx - px, dy = cy - py, dz = cz - pz
  let d = sqrt(dx * dx + dy * dy + dz * dz)
  if (d >= r) return null
  if (d > 0.0001) {
    let k = (r - d) / d
    return [cx + dx * k, cy + dy * k, cz + dz * k, dx / d, dy / d, dz / d]   // direction of length 1
  }
  // the center is inside the box: leave by the nearest face
  let exits = [[x1 - cx + r, 1, 0, 0], [cx - x0 + r, -1, 0, 0], [y1 - cy + r, 0, 1, 0],
               [cy - y0 + r, 0, -1, 0], [z1 - cz + r, 0, 0, 1], [cz - z0 + r, 0, 0, -1]]
  let [m, nx, ny, nz] = exits.sort((a, b) => a[0] - b[0])[0]
  return [cx + nx * m, cy + ny * m, cz + nz * m, nx, ny, nz]
}

// the tile at a world point, in any of the level's maps (0 for none)
function tileAt(x, y, z) {
  for (let m of solidMaps) { let [t] = mgetw(m, x, y, z); if (t) return t }
  return 0
}

// the height of the highest floor (map or solid object) under a point, or null over nothing
function groundBelow(x, y, z) {
  let best = null
  for (let m of solidMaps) {
    let hit = mray(m, x, y, z, 0, -1, 0, 40)
    if (hit[0]) best = max(best ?? -99, y - hit[7])
  }
  for (let o of entities) {
    if (!o.solid || o.held || o.top > y + 0.01) continue
    if (abs(x - o.x) <= o.hw && abs(z - o.z) <= o.hw) best = max(best ?? -99, o.top)
  }
  return best
}

// a soft round shadow on the floor under a point, smaller the higher it is
function drawShadow(x, y, z, size) {
  let g = groundBelow(x, y + 0.05, z)
  if (g == null) return
  let s = size * max(0.4, 1 - (y - g) * 0.12)
  fillp(0.5, -1)
  vox(V.SHADOW, x, g + 0.02, z, 0, 0, 0, s, 0.2, s)
  fillp()
}

// build a scene: its maps, the player at the hero marker, and an entity for every other marker
function loadScene(n) {
  let s = scene_load(n)
  levelMaps = s.maps
  entities = []
  talker = null
  bits = []
  namedMaps = s.named
  solidMaps = levelMaps.slice()
  hiddenMaps = new Set()
  ghostMaps = new Set()
  toggles = {}
  gemsTotal = {}; gemsGot = {}; prompt = null
  camDefault = CAM_DEFAULT                             // a level's init() can change these
  camZones = []
  for (let [v, x, y, z, yaw] of s.things) {
    if (v == V.HERO) player = new Player(x, y, z, yaw)
    else {
      let e = spawn(v, x, y, z, yaw)
      e.marker = { v, x, y, z, yaw }                     // (so a knocked-out enemy can come back fresh)
      entities.push(e)
    }
  }
  entities.unshift(player)
  snapCamera()
}

// what each scene marker becomes
function spawn(v, x, y, z, yaw) {
  switch (v) {
    case V.STAR: return new Star(x, y, z)
    case V.MAILBOX: return new Mailbox(x, y, z, yaw)
    case V.GEM: return new Gem(x, y, z, yaw)
    case V.CHECKPOINT: return new Checkpoint(x, y, z, yaw)
    case V.PACKAGE_SPAWN: entities.push(new Package(x, y + PAD_H, z)); return new PackageSpawn(x, y, z)   // (the package on its pad)
    case V.DOOR: return new Door(x, y, z, yaw, entities.filter(e => e instanceof Door).length)   // in marker order
    case V.BOX: return new Box(x, y, z)
    case V.ROCK: return new Rock(x, y, z)
    case V.CHICKEN_A: return new Chicken(x, y, z, yaw)
    case V.HELI: return new Heli(x, y, z, yaw)
    case V.GECKO: return new Gecko(x, y, z, yaw)
    case V.SIGN: return new Signpost(x, y, z, yaw)
    case V.ROCKET: return new Rocket(x, y, z, yaw)
    case V.LAUNCHER: return new Launcher(x, y, z, yaw)
    case V.BUTTON: case V.BUTTON_STAY: case V.BUTTON_TOGGLE: case V.BUTTON_TIMED: return new Button(x, y, z, yaw, v)
    case V.TURTLE: return new Turtle(x, y, z, yaw)
    case V.BOMB: return new Bomb(x, y, z, yaw)
    case V.SPRING: return new Spring(x, y, z)
    case V.KEY: return new Key(x, y, z)
    case V.LOCK: return new Lock(x, y, z, yaw)
    default: return new Decor(v, x, y, z, yaw)
  }
}

function enterHub(fromLevel = -1) {
  level = -1
  loadScene(HUB_SCENE)
  mode = 'play'
  menuitem(1); menuitem(2)
  applyHubEvents()
  // coming back from a level (or continuing a saved game): stand in front of its door
  let door = entities.find(e => e instanceof Door && e.index == fromLevel)
  if (door) {
    ;[player.x, player.z] = door.front()
    player.y = door.y
    player.facing = door.yaw + 0.5                     // facing away from the door
    snapCamera()
  }
}

function enterLevel(i) {
  level = i                                            // before loading: stars look up their level
  loadScene(LEVELS[i].scene)
  LEVELS[i].init?.()                                   // the level's own setup: cameras and so on
  snapCamera()
  mode = 'play'
  ticks = 0
  sfx(S.DOOR)
  menuitem(1, 'restart level', () => changeScene(() => enterLevel(level)))
  menuitem(2, 'back to hub', () => changeScene(() => enterHub(level)))
}

function finishLevel() {
  let scene = LEVELS[level].scene
  let secs = ticks / 60
  let old = progress.best[scene]
  let newBest = old == null || secs < old
  let first = old == null
  if (newBest) progress.best[scene] = secs
  progress.last = level                                // continuing a saved game starts at this door
  saveProgress()
  newPaths = first && HUB_EVENTS.some(e => e.after == level)   // the hub changed: say so when you get back
  result = { secs, best: progress.best[scene], newBest }
  mode = 'done'
  doneTimer = 0
  sfx(S.WIN)
}

// the level-complete screen: after DONE_MIN_FRAMES, X or O goes back to the hub
function updateDone() {
  doneTimer++
  if (doneTimer >= DONE_MIN_FRAMES && (btnp(4) || btnp(5))) {
    sfx(S.START)
    let lv = LEVELS[level], ending = lv.ending
    if (ending == 'special' || ending == 'normal' && !progress.endings?.normal) {
      progress.endings = { ...progress.endings, [ending]: true }
      saveProgress()
      let back = level
      changeScene(() => showStory(ending == 'special' ? SPECIAL_ENDING : NORMAL_ENDING, () => enterHub(back)))
    } else changeScene(() => enterHub(level))
  }
}

// The title: the hub turning slowly behind the name. With a game saved, up/down picks Continue or
// New game (which wipes the save); X or O starts.
function updateTitle() {
  if (hasSave() && (btnp(2) || btnp(3))) { menu = 1 - menu; sfx(S.STEP) }
  if (btnp(4) || btnp(5)) {
    let wipe = !hasSave() || menu == 1
    sfx(S.START)
    changeScene(() => {                                  // wiped behind the black, not on screen
      if (wipe) { newGame(); showStory(INTRO, () => enterHub()) }
      else enterHub(progress.last ?? -1)                 // in front of the last level you beat
    })
  }
}

function drawTitle() {
  printc('delivery dog', 56, 7, 0, 3)
  printc('pick it up, drop it off', 92, 10, 0)
  if (hasSave()) {
    let items = [`continue  (${totalStars()} stars)`, 'new game']
    items.forEach((t, i) => {
      let sel = i == menu
      printc((sel ? '> ' : '') + t + (sel ? ' <' : ''), 192 + i * 14, sel ? 10 : 6, 0)
    })
  } else if (time() % 1 < 0.6) printc('press x to start', 200, 7, 0)
}

// save data
function levelStars() {
  let scene = level >= 0 ? LEVELS[level].scene : HUB_SCENE   // (the hub has stars too)
  return progress.stars[scene] ??= []
}
function totalStars() {
  let n = 0
  for (let k in progress.stars) n += progress.stars[k].length
  return n
}
function saveProgress() { save(progress) }
function hasSave() { return totalStars() > 0 || Object.keys(progress.best).length > 0 || progress.started }
function newGame() {                                   // wipe the save
  progress = { stars: {}, best: {}, started: true }
  saveProgress()
}

// the sign that's talking: one more letter each frame, with a blip every 6 letters
function updateTalk() {
  if (!talker) return
  talkT++
  let text = talker.text
  if (talkT <= text.length && talkT % 6 == 0 && text[talkT - 1] != ' ') sfx(S.BLIP)
}

// a text box at the bottom of the screen with a name tag; shows the first n letters of text
function drawTextBox(name, text, n, c) {
  let lines = wrap(text, 32), y0 = 236 - lines.length * 11 - 8
  rectfill(10, y0, 245, 238, 1); rect(10, y0, 245, 238, c)
  let tagW = textw(name) + 5
  rectfill(16, y0 - 6, 16 + tagW, y0 + 4, 1); rect(16, y0 - 6, 16 + tagW, y0 + 4, c)
  print(name, 19, y0 - 4, c)
  for (let i = 0; i < lines.length && n > 0; i++) {
    print(lines[i].slice(0, n), 16, y0 + 8 + i * 11, 7)
    n -= lines[i].length + 1
  }
}

// words wrapped into lines of at most w characters
function wrap(text, w) {
  let lines = ['']
  for (let word of text.split(' ')) {
    let cur = lines[lines.length - 1]
    if (cur.length && cur.length + 1 + word.length > w) lines.push(word)
    else lines[lines.length - 1] = cur ? cur + ' ' + word : word
  }
  return lines
}

// ---- the camera (see CAM_DEFAULT for what a setting holds)
function cameraDefault(setting) { camDefault = { ...CAM_DEFAULT, ...setting } }

// ---- switches and moving maps (see the note under CAM_DEFAULT)
function signal(id) {
  return entities.some(e => (e instanceof Button || e instanceof Lock) && e.id == id && e.on)
    || gemsTotal[id] > 0 && gemsGot[id] >= gemsTotal[id]  // a whole set of gems
}
// On/off blocks: the named map placement is solid while when() is true, and see-through (and not
// solid) while it isn't. E.g. onOffMap('red', () => signal(0)); onOffMap('blue', () => !signal(0))
function onOffMap(name, when) { entities.push(new OnOffMap(namedMap(name), when)) }

// A blast at (x, y, z): breaks cracked blocks within BLAST_RADIUS, knocks out enemies in it, and
// hurts you if you're in it. Bombs and rockets both blow up with this.
function explode(x, y, z) {
  sfx(S.BOOM)
  let R = BLAST_RADIUS
  let blast = new Blast(x, y, z, R)
  entities.push(blast)
  // a beat of stillness: only the flashes move on. Every blast still in its freeze is moved on, not just this one:
  // a blast can set off another (a bomb thrown at a bomb), and the second freeze replaces the first
  freeze(BLAST_FREEZE, () => { for (let e of entities) if (e instanceof Blast && e.t < BLAST_FREEZE) e.t++ })
  dustRing(x, y - 0.3, z, 0.3, 24, 0.1)
  for (let m of levelMaps) {
    for (let wx = flr(x - R); wx <= flr(x + R); wx++)
      for (let wy = flr(y - R); wy <= flr(y + R); wy++)
        for (let wz = flr(z - R); wz <= flr(z + R); wz++) {
          if (dist([wx + 0.5, wy + 0.5, wz + 0.5], [x, y, z]) > R) continue
          let [lx, ly, lz] = wtom(m, wx + 0.5, wy + 0.5, wz + 0.5).map(flr)
          if (mget(m, lx, ly, lz) != T.CRACKED) continue
          mset(m, lx, ly, lz, 0)                         // broken: a shower of rubble
          for (let i = 0; i < 4; i++) bits.push({ x: wx + rnd(1), y: wy + rnd(1), z: wz + rnd(1),
            vx: rnd(0.1) - 0.05, vy: 0.04 + rnd(0.04), vz: rnd(0.1) - 0.05, c: [5, 6, 0][i % 3], s: 0.2, life: 30, g: 0.006 })
        }
  }
  for (let e of entities) if (e.enemy && !e.dead && !e.held && dist(e.center(), { x, y, z }) < R) e.defeat()
  for (let e of entities) if (e instanceof Package && !e.dead && dist(e.center(), { x, y, z }) < R) {   // blown up: back to its pad
    if (e.held) { e.carrier.held = null; e.release() }
    e.respawn()
  }
  if (player.hurtTimer == 0 && dist(player.center(), { x, y, z }) < R) player.hurt()
}

function moveMap(name, from, to, when) { entities.push(new MapMover(namedMap(name), from, to, when)) }
function spinMap(name, rate, pause = 0) { entities.push(new MapSpinner(namedMap(name), rate, pause)) }
// Change map m's pose (setPose does it), carrying along everything standing on it: each rider keeps
// its spot in the map's own grid (wtom before, mtow after), and turns as the map turns.
function carryRiders(m, setPose) {
  let riders = entities.filter(e => e.grounded && e.groundMap == m && !e.held)
  let before = riders.map(e => {
    let [fx, , fz] = dir3(e instanceof Player ? e.facing : e.yaw)
    return [wtom(m, e.x, e.y, e.z), wtom(m, e.x + fx, e.y, e.z + fz)]   // where it is, and a point ahead of it
  })
  setPose()
  riders.forEach((e, i) => {
    let [at, ahead] = before[i]
    ;[e.x, e.y, e.z] = mtow(m, ...at)
    let [ax, , az] = mtow(m, ...ahead)
    let yaw = yaw_to(ax - e.x, az - e.z)
    if (e instanceof Player) e.facing = yaw; else e.yaw = yaw
  })
}

function namedMap(name) {
  let m = namedMaps[name]
  if (m == null) throw new Error(`this scene has no map placement named "${name}"`)
  return m
}
function cameraZone(from, to, setting) { camZones.push({ from, to, cam: { ...CAM_DEFAULT, ...setting } }) }

// the setting where the player is: the last zone they're inside, or the scene's default
function cameraHere() {
  let p = player.center()
  for (let i = camZones.length - 1; i >= 0; i--) {
    let { from, to } = camZones[i]
    if (p.x >= from[0] && p.x <= to[0] && p.y >= from[1] && p.y <= to[1] && p.z >= from[2] && p.z <= to[2])
      return camZones[i].cam
  }
  return camDefault
}

// the yaw a setting wants now: fixed, or looking from the player toward its `around` point
function cameraYaw(c) {
  if (!c.around) return c.yaw
  let dx = c.around[0] - player.x, dz = c.around[1] - player.z
  return dx * dx + dz * dz < 0.25 ? cam.yaw : yaw_to(dx, dz)   // right on the point: keep looking the same way
}

// the camera eases after the player (slower up and down, so jumps don't jolt it), and turns to
// the setting where the player is
function updateCamera() {
  let c = player.center(), want = cameraHere()
  cam.x += (c.x - cam.x) * 0.25
  cam.y += (c.y - cam.y) * 0.1
  cam.z += (c.z - cam.z) * 0.25
  cam.yaw += angdiff(cam.yaw, cameraYaw(want)) * CAM_EASE
  for (let k of ['height', 'dist', 'ahead']) cam[k] += (want[k] - cam[k]) * CAM_EASE
}

// jump the camera straight to the player and their setting (on a new scene, or a respawn)
function snapCamera() {
  if (!player) return
  let want = cameraHere()
  cam = { ...player.center(), yaw: cameraYaw(want), height: want.height, dist: want.dist, ahead: want.ahead }
}

function placeCamera() {
  let [fx, , fz] = dir3(cam.yaw)
  let dist = cam.dist * CAM_SCALE, height = cam.height * CAM_SCALE, ahead = cam.ahead * CAM_SCALE
  cam_set_pos([cam.x - fx * dist, cam.y + height, cam.z - fz * dist])
  cam_set_lookat([cam.x + fx * ahead, cam.y, cam.z + fz * ahead])
}

// The stick as a direction on the ground, turned to match the camera: up walks away from the
// camera, right walks toward the right of the screen. [dx, dz] of length 1, or null if centered.
function stickDir() {
  let [sx, sy] = stick(0)
  let len = dist([sx, sy], [0, 0])
  if (len == 0) return null
  sx /= len; sy /= len
  let [fx, , fz] = dir3(cam.yaw)                         // forward; the screen's right is (-fz, fx)
  return [-fz * sx - fx * sy, fx * sx - fz * sy]
}

// ---- dust (and smoke): little cubes that drift, fall and shrink away
function updateBits() {
  for (let b of bits) {
    b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vy -= b.g; b.life--
    if (b.drag) { b.vx *= b.drag; b.vy *= b.drag; b.vz *= b.drag }
  }
  bits = bits.filter(b => b.life > 0)
}
function drawBits() { for (let b of bits) cube(b.x, b.y, b.z, b.s * min(1, b.life / 10), b.c) }

// a few bits kicked up and back from a heel (feet at x, y, z, walking toward yaw `facing`)
function kickDust(x, y, z, facing) {
  let [bx, , bz] = dir3(facing)
  for (let i = 0; i < 4; i++) {
    bits.push({ x: x - bx * 0.2 + rnd(0.3) - 0.15, y: y + 0.05, z: z - bz * 0.2 + rnd(0.3) - 0.15,
      vx: -bx * (0.02 + rnd(0.02)) + rnd(0.02) - 0.01, vy: 0.04 + rnd(0.04), vz: -bz * (0.02 + rnd(0.02)) + rnd(0.02) - 0.01,
      c: 7, s: 0.13 + rnd(0.08), life: 20 + flr(rnd(10)), g: 0.006 })
  }
}

// n white and yellow sparkles bursting out every way from (x, y, z) at about `speed`
function sparkleBurst(x, y, z, n, speed) {
  for (let i = 0; i < n; i++) {
    let [dx, dy, dz] = dir3(rnd(1), rnd(0.5) - 0.1), sp = speed * (0.6 + rnd(0.8))
    bits.push({ x, y, z, vx: dx * sp, vy: dy * sp + 0.02, vz: dz * sp,
      c: i % 3 == 0 ? 10 : 7, s: 0.1 + rnd(0.06), life: 18 + flr(rnd(12)), g: 0.003, drag: 0.92 })
  }
}

// a puff of feathers from under you (the chicken's double jump): white and grey bits that drift down slowly
function featherPuff(x, y, z) {
  for (let i = 0; i < 12; i++) {
    let [dx, , dz] = dir3(i / 12 + rnd(0.04)), sp = 0.04 + rnd(0.03)
    bits.push({ x: x + dx * 0.2, y: y + 0.2, z: z + dz * 0.2, vx: dx * sp, vy: -0.01 - rnd(0.03), vz: dz * sp,
      c: i % 4 == 0 ? 6 : 7, s: 0.1 + rnd(0.07), life: 26 + flr(rnd(14)), g: 0.0015, drag: 0.9 })
  }
}

// a ring of n bits puffing out along the floor from radius r round (x, y, z) at about `speed`
function dustRing(x, y, z, r, n, speed) {
  for (let i = 0; i < n; i++) {
    let [dx, , dz] = dir3(i / n + rnd(0.5 / n)), sp = speed * (0.8 + rnd(0.4))
    bits.push({ x: x + dx * r, y: y + 0.1, z: z + dz * r, vx: dx * sp, vy: 0.01 + rnd(0.02), vz: dz * sp,
      c: 7, s: 0.15 + rnd(0.1), life: 16 + flr(rnd(10)), g: 0.002, drag: 0.88 })
  }
}

// Scene changes fade out to black, switch, then fade back in. Both fades use freeze(), so the
// game stands still while they run: freeze calls our function instead of _update each frame, and
// _draw (which keeps running) draws the black square from `fade`.
function changeScene(fn) {
  fadeOut(() => { fn(); fadeIn() })
}

// cover the screen with black over FADE_FRAMES frames, then run `then` (if given)
function fadeOut(then) {
  let i = 0
  freeze(FADE_FRAMES, () => {
    fade = ++i / FADE_FRAMES
    if (i == FADE_FRAMES && then) then()
  })
}

// uncover the screen from black over FADE_FRAMES frames
function fadeIn() {
  let i = 0
  fade = 1
  freeze(FADE_FRAMES, () => { fade = 1 - ++i / FADE_FRAMES })
}

// the black square, grown from the middle of the screen
function drawFade() {
  if (fade <= 0) return
  let h = fade * 128
  rectfill(128 - h, 128 - h, 127 + h, 127 + h, 0)
}

function _init() {
  touch_set_mode(1)
  let data = load()
  if (data) progress = data
  progress.stars ??= {}; progress.best ??= {}
  enterHub()                                           // the title shows the hub behind it
  mode = 'title'
  fadeIn()
  music(0)
}

function _update() {
  if (mode == 'title') return updateTitle()
  if (mode == 'done') return updateDone()
  if (mode == 'story') return updateStory()
  ticks++                // the level timer (reset on entering a level; the hub counts too, for anything on a beat)
  // copy the list: entities may add things (puffs) while it runs
  let list = entities.slice()
  for (let e of list) e.updateEarly()
  for (let e of list) e.update()
  for (let e of list) e.updateLate()
  entities = entities.filter(e => !e.dead)
  updateBits()
  updateTalk()
  updateCamera()
}


function _draw() {
  if (mode == 'story') { drawStory(); return drawFade() }
  bg(12)
  tile_sub(T.WATER, WATER_FRAMES[flr(time() * 4) % 3])   // water ripples and lava bubbles: each cycles through three pictures
  tile_sub(T.LAVA, LAVA_FRAMES[flr(time() * 3) % 3])
  let title = mode == 'title'
  if (title) cam_orbit(HUB_CENTER, time() * 0.012, -0.16, 46)   // circling the hub
  else placeCamera()
  outline(0)
  map(solidMaps)
  if (ghostMaps.size) {                                // switched-off maps: see-through
    fillp(0.6, -1)
    for (let m of ghostMaps) map(m)
    fillp()
  }
  for (let e of entities) if (!(title && e == player)) e.draw()
  outline()
  drawBits()

  // the HUD, in screen pixels (256 x 256)
  if (title) { drawTitle(); return drawFade() }
  for (let e of entities) e.drawHud()
  if (prompt && mode == 'play') {                      // a prompt pops in big, then sits, then blinks out
    let age = PROMPT_FRAMES - prompt.t
    if (prompt.t > 12 || prompt.t % 4 < 2) printc(prompt.text, age < 4 ? 64 : 60, prompt.c, 0, age < 4 ? 3 : 2)
    if (--prompt.t <= 0) prompt = null
  }
  if (level < 0) {
    print(`stars ${totalStars()}`, 4, 4, 10, 0)
  } else {
    let stars = entities.filter(e => e instanceof Star)
    let found = stars.filter(e => e.found).length
    let total = stars.length
    print(`stars ${found}/${total}`, 4, 4, 10, 0)
    let box = entities.find(e => e instanceof Mailbox)
    if (box) print(box.full ? 'package delivered!' : 'deliver the package', 4, 14, box.full ? 11 : 7, 0)
    let t = `${(ticks / 60).toFixed(1)}s`
    print(t, 252 - textw(t), 4, 7, 0)
  }
  if (mode == 'done') {
    printc('DELIVERED!', 90, 10, 0, 3)
    printc(`time ${result.secs.toFixed(1)}s` + (result.newBest ? '   new best!' : `   best ${result.best.toFixed(1)}s`), 126, 7, 0)
    if (doneTimer >= DONE_MIN_FRAMES && time() % 1 < 0.6) printc('press x or o to continue', 160, 7, 0)
  }
  drawFade()
}
