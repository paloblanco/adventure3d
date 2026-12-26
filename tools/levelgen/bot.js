// A playtesting bot for headless runs: b3d run . --eval "$(cat bot.js); botStart(level, ROUTE)"
// A route is a list of steps, done in order:
//   [x, z]            walk there (jumps by itself at edges, steps and walls; hold O through the jump)
//   {to:[x,z], nojump:1}   walk without auto-jumping
//   {jump:1}  {spin:1}  {grab:1} (spin next to things)  {throw:[dx,dz]}  {drop:1} (throw down)
//   {hop:[x,z]}       run toward x,z and jump at once (for leaps the edge check can't see)
//   {glide:[x,z], n}  jump, double jump (chicken) after n frames, hold O while steering there
//   {wait:n}  {until:'js'}  {tp:[x,y,z]}  {face:[dx,dz]}
window.BOT = null
function botStart(lvl, route) {
  mode = 'play'; fade = 0; freeze(0)
  enterLevel(lvl)
  BOT = { route, i: 0, t: 0, dir: null, hold: {}, tap: {}, holdT: 0, log: [], jumpAt: -99 }
  let _btn = btn, _btnp = btnp
  btn = (b, p) => (BOT && BOT.hold[b]) || _btn(b, p)
  btnp = (b, p) => (BOT && BOT.tap[b]) || _btnp(b, p)
  stickDir = () => BOT && BOT.dir
  let ent = new Entity(0, 0, 0)
  ent.updateEarly = botTick; ent.draw = () => {}
  entities.splice(1, 0, ent)
  // re-add the bot whenever the scene reloads (hurt doesn't reload; restart does)
}
function botGround(x, z, y) {                     // is there floor under (x, z) within a block below y?
  for (let m of solidMaps) {
    let [mx, my, mz] = wtom(m, x, y - 0.5, z)
    let t = mget(m, mx, my, mz)
    if (t) return !HURTS.includes(t)
    let [ax, ay, az] = wtom(m, x, y - 1.5, z)
    let u = mget(m, ax, ay, az)
    if (u) return !HURTS.includes(u)
  }
  return entities.some(e => e.solid && !e.held && e != player && abs(e.x - x) < (e.hw ?? 0.5) && abs(e.z - z) < (e.hw ?? 0.5) && e.y + (e.h ?? 0) <= y + 0.1 && e.y + (e.h ?? 0) > y - 1.6)
}
function botWall(x, z, y) {                       // something solid at knee height there
  for (let m of solidMaps) {
    let [mx, my, mz] = wtom(m, x, y + 0.5, z)
    if (mget(m, mx, my, mz)) return true
  }
  return false
}
function botTick() {
  let B = BOT
  if (!B) return
  B.tap = {}
  if (B.holdT > 0) { B.hold[4] = true; B.holdT-- } else B.hold[4] = false
  let s = B.route[B.i]
  if (!s) { B.dir = null; return }
  B.t++
  if (B.t > 900) { B.log.push(`step ${B.i} timed out`); B.i = B.route.length; return }
  let next = () => { B.i++; B.t = 0; B.dir = null }
  let steer = (tx, tz) => {
    let dx = tx - player.x, dz = tz - player.z, d = Math.hypot(dx, dz)
    B.dir = d > 0.01 ? [dx / d, dz / d] : null
    return d
  }
  let autoJump = () => {
    if (!player.grounded || !B.dir || ticks - B.jumpAt < 10) return
    let ax = player.x + B.dir[0] * 0.75, az = player.z + B.dir[1] * 0.75
    if (!botGround(ax, az, player.y) || botWall(ax, az, player.y)) { B.tap[4] = true; B.holdT = 22; B.jumpAt = ticks }
  }
  if (Array.isArray(s) || s.to) {
    let [tx, tz] = Array.isArray(s) ? s : s.to
    let d = steer(tx, tz)
    if (!s.nojump) autoJump()
    if (d < 0.3 && player.grounded) next()
    else if (d < 0.3) B.dir = null
  } else if (s.hop) {
    steer(s.hop[0], s.hop[1])
    if (B.t == 1 && player.grounded) { B.tap[4] = true; B.holdT = s.hover ? 9999 : 22; B.jumpAt = ticks }
    if (s.hover && dist([player.x, player.z], s.hop) < 0.4) { B.holdT = 0; B.dir = null }   // over it: let go and drop
    if (s.spin && B.t == s.spin) B.tap[5] = true
    if (s.throwAt && B.t == s.throwAt) { B.tap[5] = true; if (s.aim) B.dir = s.aim }   // throw at the top of the jump
    if (s.aim && B.t >= s.throwAt - 1 && B.t <= s.throwAt + 1) B.dir = s.aim
    if (B.t > 2 && player.grounded) { B.holdT = 0; next() }
  } else if (s.bounce) {                           // hop onto a spring at s.bounce, then steer to s.then
    if (player.vy > 0.15) B.bounced = true
    if (!B.bounced) { steer(s.bounce[0], s.bounce[1]); if (player.grounded && ticks - B.jumpAt > 30) { B.tap[4] = true; B.holdT = 22; B.jumpAt = ticks } }
    else steer(s.then[0], s.then[1])
    if (B.bounced && player.grounded && B.t > 10) { B.bounced = false; next() }
  } else if (s.glide) {
    steer(s.glide[0], s.glide[1])
    let n = s.n ?? 14
    if (B.t == 1) { B.tap[4] = true; B.holdT = 1 }
    if (B.t == n) B.tap[4] = true
    if (B.t > 1) B.hold[4] = true
    if (B.t > n + 2 && player.grounded) { B.hold[4] = false; next() }
  } else if (s.fetch) {                            // walk up to the nearest one of these and pick it up
    let cls = eval(s.fetch)
    let o = entities.filter(e => e instanceof cls && !e.held && !e.dead && !e.lock).sort((a, b) => dist([a.x, a.z], [player.x, player.z]) - dist([b.x, b.z], [player.x, player.z]))[0]
    if (!o) { if (player.held instanceof cls) return next(); B.log.push(`no ${s.fetch}`); return next() }
    if (B.grabT) {
      B.dir = null
      if (++B.grabT > 40) { B.grabT = 0; if (player.held instanceof cls) next(); else if (player.held) B.tap[5] = true }   // wrong thing: put it down, try again
      return
    }
    if (player.held instanceof cls) return next()
    let d = steer(o.x, o.z)
    autoJump()
    let closer = entities.some(e => e instanceof GameObject && e != o && !e.held && !e.dead && !(e instanceof Button) && !(e instanceof Lock) && !(e instanceof Launcher) && dist([e.x, e.z], [player.x, player.z]) < d)
    if (d < 0.95 && player.grounded && !closer) { B.tap[5] = true; B.grabT = 1 }
  } else if (s.highjump) {                          // spin, then jump at once: a high jump toward the target
    if (B.t == 1 && !player.grounded) { B.t = 0; B.dir = null; return }   // (from the ground only)
    steer(s.highjump[0], s.highjump[1])
    if (B.t == 1) { B.tap[5] = true; B.dir = null }
    if (B.t == 2) B.dir = null
    if (B.t == 3) { B.tap[4] = true; B.holdT = 30 }
    if (B.t > 8 && player.grounded) next()
  } else if (s.jump) { if (B.t == 1) { B.tap[4] = true; B.holdT = 22 } if (B.t > 3 && player.grounded) next() }
  else if (s.spin || s.grab) { if (B.t == 1) B.tap[5] = true; if (B.t > (s.grab ? 40 : 22)) next() }
  else if (s.throw) { B.dir = s.throw; if (B.t == 2) B.tap[5] = true; if (B.t > 4) next() }
  else if (s.drop) { B.dir = null; if (B.t == 2) B.tap[5] = true; if (B.t > 30) next() }
  else if (s.face) { B.dir = s.face; if (B.t > 2) next() }
  else if (s.wait) { B.dir = null; if (B.t >= s.wait) next() }
  else if (s.until) { B.dir = null; if (eval(s.until)) next() }
  else if (s.tp) { [player.x, player.y, player.z] = s.tp; player.vx = player.vy = player.vz = 0; next() }
}
function botReport() {
  return `step ${BOT.i}/${BOT.route.length} mode ${mode} pos ${player.x.toFixed(1)},${player.y.toFixed(1)},${player.z.toFixed(1)} held ${player.held ? player.held.constructor.name : '-'} ${BOT.log.join(';')}`
}
window.botStart = botStart; window.botReport = botReport
