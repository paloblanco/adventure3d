// ADVENTURE3D: a small 3D platformer about picking things up.
//
// Controls: arrows / d-pad move, Z or space (O, button 4) jumps, X (button 5) spins.
//   Spin next to an object to lift it over your head. Press X again to throw it:
//   holding a direction tosses it that way; no direction slams it down under you and pops you up.
//   A spin in mid-air gives a small lift once per jump.
//
// How the code is laid out:
//   1. tuning numbers          5. collectibles: Star, FinishCoin
//   2. asset numbers           6. objects: GameObject, Box, Rock, Chicken
//   3. levels                  7. scenery: Door, Decor, Puff
//   4. Entity and Player       8. physics helpers, game flow, save data, _init/_update/_draw
//
// Everything in a level is an Entity in the `entities` list. Each frame calls updateEarly() on
// all of them, then update(), then updateLate(), then draw(): see _update and _draw at the bottom.
//
// Levels are scenes (Scene tab). Each scene places one map and vox markers; loadScene turns each
// marker into an entity by its vox number (see spawn()). Move a marker in the Scene tab to move the
// thing; add a marker to add one. Markers with no class of their own are drawn as scenery.

// ---------------------------------------------------------------- 1. tuning
const MOVE_SPEED = 0.09        // blocks per frame
const JUMP = 0.2               // takeoff speed
const GRAVITY = 0.01
const MAX_FALL = 0.35
const GLIDE_FALL = 0.035       // fastest fall while gliding with a chicken
const SPIN_FRAMES = 20
const SPIN_BOOST = 0.12        // upward speed from the first mid-air spin
const THROW_POP = 0.2          // upward speed from slamming a held object down
const PICK_RANGE = 1.2         // how close (center to center) a spin reaches
const HURT_FRAMES = 60         // blinking, unhurtable time after a hit
const FALL_OUT_Y = -3          // below this you (or an object) are lost
const CHICKEN_SPEED = 0.04
const DIZZY_FRAMES = 90        // a thrown chicken is harmless this long after landing
const FADE_FRAMES = 20         // scene changes: this long to black, and this long back
const DONE_FRAMES = 200        // how long the "level complete" screen stays up
const STARS_PER_DOOR = 3       // each level needs this many more stars than the last

// ---------------------------------------------------------------- 2. asset numbers
const V = {                    // vox models (also the scene markers' numbers)
  HERO: 0, HERO_STEP_A: 1, HERO_STEP_B: 2, CHICKEN_A: 3, CHICKEN_B: 4,
  STAR: 5, COIN: 6, DOOR: 7, TREE: 8, BOX: 9, ROCK: 10, SHADOW: 11,
}
const S = {                    // sounds (8-12 are the song)
  JUMP: 0, COIN: 1, HIT: 2, STEP: 3, START: 4, WIN: 5, LOSE: 6, POWERUP: 7,
  SPIN: 13, GRAB: 14, THROW: 15, CLUCK: 16, POOF: 17, STAR: 18, FLAP: 19, DOOR: 20,
}
const T = { LAVA: 10, BOUNCE: 15 }   // tiles with an effect when you stand on them

// ---------------------------------------------------------------- 3. levels
// The hub is scene 0. Its door markers are the levels, in marker order: the first door is LEVELS[0].
const HUB_SCENE = 0
const LEVELS = [
  { name: 'first steps', scene: 1 },
  { name: 'chicken coop', scene: 2 },
]
function starsNeeded(i) { return i * STARS_PER_DOOR }   // level 1 needs 0, level 2 needs 3, ...

// game state
let entities = []      // everything in the current scene, the player first
let player = null
let levelMaps = []     // the scene's maps: drawn, and the ground everything stands on
let level = -1         // index into LEVELS, or -1 in the hub
let mode = 'play'      // 'play', or 'done' while the level-complete screen shows
let ticks = 0          // frames since the level started
let doneTimer = 0
let fade = 0           // 0 = clear, 1 = black: how far the screen is covered (see fadeOut/fadeIn)
let result = null      // { secs, best, newBest } for the level-complete screen
let cam = { x: 0, y: 0, z: 0 }   // the point the camera follows (eases toward the player)
let progress = { stars: {}, best: {} }   // saved: stars found and best times, by scene number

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
    this.airSpinUsed = false
    this.airJumps = 0              // extra jumps used since leaving the ground
    this.hurtTimer = 0
    this.start = [x, y, z, yaw]
    // animation only
    this.facing = yaw; this.walk = 0; this.lean = 0
    this.sqY = 0; this.sqV = 0; this.vyPre = 0; this.wasGrounded = true
  }

  get spinning() { return this.spin > 0 }
  // what the held object does to you (see GameObject.holdMods)
  get mods() { return this.held ? this.held.holdMods : NO_MODS }
  center() { return { x: this.x, y: this.y + this.r, z: this.z } }

  update() {
    if (this.hurtTimer > 0) this.hurtTimer--
    this.walkInput()
    this.jumpInput()
    this.spinInput()
    this.physics()
    this.checkFloor()
    this.squashSpring()
  }

  walkInput() {
    // the camera looks along +z, so up on the stick is +z and right is -x
    let [sx, sy] = stick(0)
    let len = dist([sx, sy], [0, 0])
    if (len > 0) { sx /= len; sy /= len }
    let speed = MOVE_SPEED * this.mods.speed
    this.vx = -sx * speed; this.vz = -sy * speed

    this.lean *= 0.9
    if (len > 0) {
      let want = yaw_to(this.vx, this.vz)       // turn the model's front (+z) toward the movement
      let newLean = 0.15 * angdiff(this.facing, want)
      if (abs(newLean) > abs(this.lean)) this.lean = newLean
      this.facing += 0.3 * angdiff(this.facing, want)
      this.walk++
      if (this.grounded && this.walk % 12 == 0) sfx(S.STEP)
    } else {
      this.walk = 0
      this.lean = 0
    }
  }

  jumpInput() {
    if (!btnp(4)) return
    let m = this.mods
    if (this.grounded) {
      this.vy = JUMP * m.jump
      sfx(S.JUMP)
      this.sqV += 0.12                                   // takeoff pop
    } else if (this.airJumps < m.airJumps) {             // a double jump (holding a chicken)
      this.airJumps++
      this.vy = JUMP * m.jump * 0.9
      sfx(S.FLAP)
      this.sqV += 0.12
    }
  }

  spinInput() {
    if (btnp(5)) {
      if (this.held) this.throwHeld()
      else if (!this.spinning) this.startSpin()
    }
    if (this.spinning) {
      this.spin--
      if (!this.held) this.tryPickUp()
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
      let d = dist(e.center(), this.center())
      if (d < bestD) { best = e; bestD = d }
    }
    if (best) {
      this.held = best
      best.pickUp(this)
      sfx(S.GRAB)
    }
  }

  throwHeld() {
    let obj = this.held
    this.held = null
    this.spin = 0
    let [sx, sy] = stick(0)
    if (sx != 0 || sy != 0) {                            // toss it the way you're pushing
      let len = dist([sx, sy], [0, 0])
      obj.throwToward(-sx / len, -sy / len)
    } else {                                             // slam it down and pop up off it
      obj.throwDown(this)
      this.vy = THROW_POP
      this.sqV += 0.12
    }
    sfx(S.THROW)
  }

  physics() {
    this.vy = max(this.vy - GRAVITY, -MAX_FALL)
    if (this.mods.glide && btn(4) && this.vy < -GLIDE_FALL) this.vy = -GLIDE_FALL
    this.vyPre = this.vy
    let hit = moveBody(this)
    this.grounded = hit.grounded
    if (this.grounded) { this.airSpinUsed = false; this.airJumps = 0 }
  }

  checkFloor() {
    let t = tileAt(this.x, this.y - 0.1, this.z)
    if (this.grounded && t == T.LAVA) return this.hurt()
    if (this.grounded && t == T.BOUNCE) { this.vy = 0.32; sfx(S.POWERUP) }
    if (this.y < FALL_OUT_Y) this.hurt()
  }

  // hit by an enemy, lava or a fall: drop what you hold and go back to the level's start
  hurt() {
    if (this.hurtTimer > 0 && this.y > FALL_OUT_Y) return
    if (this.held) { this.held.release(); this.held = null }
    sfx(S.HIT)
    ;[this.x, this.y, this.z, this.facing] = this.start
    this.vx = this.vy = this.vz = 0
    this.spin = 0
    this.hurtTimer = HURT_FRAMES
    snapCamera()
  }

  // squash and stretch: a damped spring, kicked at takeoff and landing (animation only)
  squashSpring() {
    let target = this.grounded ? 0 : min(0.35, abs(this.vyPre) * 1.5)
    if (this.grounded && !this.wasGrounded && this.vyPre < -0.05)
      this.sqV -= min(0.3, -this.vyPre * 1.3)            // landing thump
    this.sqV += (target - this.sqY) * 0.3                // stiffness
    this.sqV *= 0.65                                     // damping
    this.sqY += this.sqV
    this.wasGrounded = this.grounded
  }

  draw() {
    drawShadow(this.x, this.y, this.z, 0.8)
    if (this.hurtTimer > 0 && flr(this.hurtTimer / 4) % 2 == 0) return   // blink
    let cy = this.y + this.r                             // the model's pivot is its middle
    if (this.spinning) {
      let t = SPIN_FRAMES - this.spin
      let sq = 1 - 2 * this.spin * t / (SPIN_FRAMES * SPIN_FRAMES)
      let sqw = 1 / sqrt(sq)
      vox(V.HERO_STEP_A, this.x, cy, this.z, 0, this.facing + 0.1 * t, 0, sqw, sq, sqw)
      return
    }
    // walk cycle 1, 0, 2, 0 with a little hop, sway and squash
    let freq = 6
    let frame = !this.grounded ? V.HERO_STEP_A
      : this.walk == 0 ? V.HERO : [V.HERO_STEP_A, V.HERO, V.HERO_STEP_B, V.HERO][flr(this.walk / freq) % 4]
    let yaw = this.grounded ? this.facing + 0.05 * sin(this.walk / (4 * freq)) : this.facing
    let u = (this.walk % (freq * 2)) / (freq * 2)
    let cycle = u * (1 - u)
    let sq = 1
    if (this.grounded && this.walk > 0) sq = 1 + 0.1 * cycle - 0.1 * Math.exp(-u * 9)
    sq = max(0.5, sq + this.sqY)
    let sqw = 1 / sqrt(sq)                               // keep the volume
    vox(frame, this.x, cy + (this.grounded ? 0.5 * cycle : 0), this.z, 0, yaw, -this.lean, sqw, sq, sqw)
  }
}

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

// The coin at the end of a level.
class FinishCoin extends Collectible {
  constructor(x, y, z) { super(x, y, z, V.COIN); this.reach = 1 }
  collect() { super.collect(); finishLevel() }
  draw() { vox(this.model, this.x, this.y + 0.15 * sin(time() / 2), this.z, 0, time(), 0, 2) }
}

// ---------------------------------------------------------------- 6. objects
// Things you can pick up and throw. x, y, z is the bottom middle.
const NO_MODS = { speed: 1, jump: 1, airJumps: 0, glide: false }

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
    this.throwSpeed = 0.16  // sideways speed when tossed
    this.throwLift = 0.14   // upward speed when tossed
    this.carrier = null     // who is holding it
    this.thrown = false     // in flight from a throw: it knocks out enemies it hits
    this.grounded = false
  }

  get held() { return this.carrier != null }
  // what holding it does to the carrier: speed and jump multipliers, extra air jumps, gliding
  get holdMods() { return NO_MODS }
  canPickUp() { return !this.held }
  center() { return { x: this.x, y: this.y + this.h / 2, z: this.z } }
  get top() { return this.y + this.h }

  pickUp(carrier) {
    this.carrier = carrier
    this.thrown = false
    this.vx = this.vy = this.vz = 0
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
    } else {
      this.y = p.y - this.h
      this.vy = -0.2
    }
    this.thrown = true
  }

  land() { this.thrown = false }   // a throw just ended

  // knocked out (enemies) or lost: subclasses decide
  defeat() {}
  respawn() {
    entities.push(new Puff(this.x, this.y, this.z))
    ;[this.x, this.y, this.z] = this.spawn
    this.vx = this.vy = this.vz = 0
    this.thrown = false
  }

  update() {
    if (this.held) return
    this.vy = max(this.vy - GRAVITY, -MAX_FALL)
    let hit = moveBody(this)
    this.grounded = hit.grounded
    if (this.grounded) {
      if (this.thrown) this.land()
      this.vx *= 0.7; this.vz *= 0.7                     // friction
    }
    if (this.thrown) this.hitEnemies()
    let lava = this.grounded && tileAt(this.x, this.y - 0.1, this.z) == T.LAVA
    if (this.y < FALL_OUT_Y || lava) this.respawn()
  }

  hitEnemies() {
    for (let e of entities) {
      if (e == this || !e.enemy || e.held || e.dead) continue
      if (dist(e.center(), this.center()) < this.hw + e.hw) {
        e.defeat()
        this.vx *= -0.3; this.vz *= -0.3                 // bounce off
      }
    }
  }

  updateLate() {
    if (!this.held) return
    let c = this.carrier                                 // ride on the carrier's head
    this.x = c.x; this.y = c.y + c.height; this.z = c.z
    this.yaw = c.facing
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

// A heavy rock: slows you down and shortens your jump while you carry it. Thrown low and short.
class Rock extends GameObject {
  constructor(x, y, z) {
    super(x, y, z, V.ROCK)
    this.scale = 1.2
    this.hw = 0.45; this.h = 0.75; this.r = 0.375
    this.solid = true
    this.throwSpeed = 0.1
    this.throwLift = 0.06
  }
  get holdMods() { return { speed: 0.6, jump: 0.7, airJumps: 0, glide: false } }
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
    this.throwLift = 0.12
    this.dizzy = 0
  }
  get holdMods() { return { speed: 1, jump: 1, airJumps: 1, glide: true } }

  pickUp(carrier) { super.pickUp(carrier); this.dizzy = 0; sfx(S.CLUCK) }
  land() { super.land(); this.dizzy = DIZZY_FRAMES }
  defeat() {
    this.dead = true
    sfx(S.POOF)
    entities.push(new Puff(this.x, this.y, this.z))
  }

  update() {
    if (this.held) return
    if (this.dizzy > 0) this.dizzy--
    else if (this.grounded && !this.thrown) this.patrol()
    super.update()
    if (this.dizzy == 0 && !this.thrown) this.pecks()
  }

  patrol() {
    let [dx, , dz] = dir3(this.yaw)
    let ax = this.x + dx * 0.6, az = this.z + dz * 0.6  // just ahead
    let wall = tileAt(ax, this.y + 0.3, az) != 0
    let ground = groundBelow(ax, this.y + 0.3, az)
    if (wall || ground == null || ground < this.y - 0.6) {
      this.yaw = (this.yaw + 0.5) % 1
      return
    }
    this.vx = dx * CHICKEN_SPEED
    this.vz = dz * CHICKEN_SPEED
  }

  pecks() {
    if (player.spinning || player.hurtTimer > 0) return
    if (dist(this.center(), player.center()) < this.hw + player.r) player.hurt()
  }

  draw() {
    if (!this.held) drawShadow(this.x, this.y, this.z, 0.7)
    let flapping = this.held ? !player.grounded : !this.grounded || this.dizzy == 0
    let frame = flapping ? V.CHICKEN_A + flr(time() * 8) % 2 : V.CHICKEN_A
    let yaw = this.dizzy > 0 ? this.yaw + time() * 2 : this.yaw
    vox(frame, this.x, this.y, this.z, 0, yaw, 0, this.scale)
  }
}

// ---------------------------------------------------------------- 7. scenery
// A door in the hub: walk into it to play its level, once you have enough stars.
class Door extends Entity {
  constructor(x, y, z, index) {
    super(x, y, z)
    this.index = index
    this.level = LEVELS[index]
    this.need = starsNeeded(index)
    this.near = false
  }
  get open() { return this.level && totalStars() >= this.need }
  update() {
    let dx = abs(player.x - this.x), dz = abs(player.z - this.z)
    this.near = dx < 1.5 && dz < 2.5
    if (this.open && dx < 0.9 && dz < 0.6 && player.grounded) changeScene(() => enterLevel(this.index))
  }
  draw() {
    if (!this.open) for (let c of [2, 13, 14]) pal(c, 5)   // locked: grey inside
    vox(V.DOOR, this.x, this.y, this.z, 0, 0, 0, 2)
    pal()
  }
  drawHud() {
    if (!this.near || !this.level) return
    let n = this.index + 1
    printc(`level ${n}: ${this.level.name}`, 200, 7, 0)
    if (!this.open) return printc(`needs ${this.need} stars (you have ${totalStars()})`, 214, 8, 0)
    let best = progress.best[this.level.scene]
    let found = (progress.stars[this.level.scene] || []).length
    printc(`stars found ${found}` + (best ? `   best ${best.toFixed(1)}s` : ''), 214, 7, 0)
  }
}

// Any marker without a class of its own: drawn as it is (trees and other scenery).
class Decor extends Entity {
  constructor(model, x, y, z, yaw) { super(x, y, z); this.model = model; this.yaw = yaw }
  draw() { vox(this.model, this.x, this.y, this.z, 0, this.yaw, 0) }
}

// A little cloud where something vanished.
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

// ---------------------------------------------------------------- 8. helpers and game flow
// Move a body (x, y, z at its feet; r; vx, vy, vz) through the level maps and solid objects, in
// steps short enough that a fast body can't sink into a block. Velocity going into whatever it
// touches is removed (so landing stops a fall and walls stop a throw).
function moveBody(b) {
  let steps = max(1, ceil(max(abs(b.vx), abs(b.vy), abs(b.vz)) / (b.r * 0.5)))
  let grounded = false
  for (let i = 0; i < steps; i++) {
    let cx = b.x + b.vx / steps, cy = b.y + b.r + b.vy / steps, cz = b.z + b.vz / steps
    let [x, y, z, nx, ny, nz, standsOn] = mpush(levelMaps, cx, cy, cz, b.r)
    // judge the floor by what mpush says we stand on: against a wall, the overall push is
    // mostly sideways even while we stand on the ground
    if (standsOn >= 0) grounded = true
    stopInto(b, nx, ny, nz)
    for (let s of entities) {
      if (!s.solid || s == b || s.held) continue
      let push = pushOutOfBox(x, y, z, b.r, s)
      if (!push) continue
      ;[x, y, z, nx, ny, nz] = push
      if (ny > 0.5) grounded = true
      stopInto(b, nx, ny, nz)
    }
    b.x = x; b.y = y - b.r; b.z = z
  }
  if (grounded && b.vy < 0) b.vy = 0
  return { grounded }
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
  for (let m of levelMaps) { let [t] = mgetw(m, x, y, z); if (t) return t }
  return 0
}

// the height of the highest floor (map or solid object) under a point, or null over nothing
function groundBelow(x, y, z) {
  let best = null
  for (let m of levelMaps) {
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
  for (let [v, x, y, z, yaw] of s.things) {
    if (v == V.HERO) player = new Player(x, y, z, yaw)
    else entities.push(spawn(v, x, y, z, yaw))
  }
  entities.unshift(player)
  snapCamera()
}

// what each scene marker becomes
function spawn(v, x, y, z, yaw) {
  switch (v) {
    case V.STAR: return new Star(x, y, z)
    case V.COIN: return new FinishCoin(x, y, z)
    case V.DOOR: return new Door(x, y, z, entities.filter(e => e instanceof Door).length)   // in marker order
    case V.BOX: return new Box(x, y, z)
    case V.ROCK: return new Rock(x, y, z)
    case V.CHICKEN_A: return new Chicken(x, y, z, yaw)
    default: return new Decor(v, x, y, z, yaw)
  }
}

function enterHub(fromLevel = -1) {
  level = -1
  loadScene(HUB_SCENE)
  mode = 'play'
  menuitem(1)
  // coming back from a level: stand in front of its door
  let door = entities.find(e => e instanceof Door && e.index == fromLevel)
  if (door) { player.x = door.x; player.z = door.z - 2; player.y = door.y; snapCamera() }
}

function enterLevel(i) {
  level = i                                            // before loading: stars look up their level
  loadScene(LEVELS[i].scene)
  mode = 'play'
  ticks = 0
  sfx(S.DOOR)
  menuitem(1, 'back to hub', () => changeScene(() => enterHub(level)))
}

function finishLevel() {
  let scene = LEVELS[level].scene
  let secs = ticks / 60
  let old = progress.best[scene]
  let newBest = old == null || secs < old
  if (newBest) progress.best[scene] = secs
  saveProgress()
  result = { secs, best: progress.best[scene], newBest }
  mode = 'done'
  doneTimer = DONE_FRAMES
  sfx(S.WIN)
}

// save data
function levelStars() {
  let scene = LEVELS[level].scene
  return progress.stars[scene] ??= []
}
function totalStars() {
  let n = 0
  for (let k in progress.stars) n += progress.stars[k].length
  return n
}
function saveProgress() { save(progress) }

// the camera eases after the player (slower up and down, so jumps don't jolt it)
function updateCamera() {
  let c = player.center()
  cam.x += (c.x - cam.x) * 0.25
  cam.y += (c.y - cam.y) * 0.1
  cam.z += (c.z - cam.z) * 0.25
}
function snapCamera() { if (player) cam = player.center() }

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
  enterHub()
  fadeIn()
  music(0)
}

function _update() {
  if (mode == 'done') {
    if (--doneTimer == 0) changeScene(() => enterHub(level))
    return
  }
  if (level >= 0) ticks++
  // copy the list: entities may add things (puffs) while it runs
  let list = entities.slice()
  for (let e of list) e.updateEarly()
  for (let e of list) e.update()
  for (let e of list) e.updateLate()
  entities = entities.filter(e => !e.dead)
  updateCamera()
}


function _draw() {
  bg(12)
  cam_set_pos([cam.x, cam.y + 4, cam.z - 4])
  cam_set_lookat([cam.x, cam.y, cam.z + 3])
  outline(0)
  map(levelMaps)
  for (let e of entities) e.draw()
  outline()

  // the HUD, in screen pixels (256 x 256)
  for (let e of entities) e.drawHud()
  if (level < 0) {
    print(`stars ${totalStars()}`, 4, 4, 10, 0)
  } else {
    let stars = entities.filter(e => e instanceof Star)
    let found = stars.filter(e => e.found).length
    let total = stars.length
    print(`stars ${found}/${total}`, 4, 4, 10, 0)
    let t = `${(ticks / 60).toFixed(1)}s`
    print(t, 252 - textw(t), 4, 7, 0)
  }
  if (mode == 'done') {
    printc('COIN GET!', 90, 10, 0, 3)
    printc(`time ${result.secs.toFixed(1)}s` + (result.newBest ? '   new best!' : `   best ${result.best.toFixed(1)}s`), 126, 7, 0)
  }
  drawFade()
}
