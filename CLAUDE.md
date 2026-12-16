# adventure3d: a BLOCKO3D game

This folder is a BLOCKO3D game (a PICO-8-style 3D fantasy console) in the `b3d` project-folder form.
It was written by `b3d`; edit it freely.

- Code: `main.js`. The API is global (`map(0)`, `btn(4)`, `vox(n, x, y, z)`), angles are in turns, y is up.
- Assets: `tiles/`, `vox/`, `sfx/` (one text file each), `maps/` (text: a legend, then layers y0 up, rows z0 back to front), `music.txt`, `scenes.json`, `cart.json`.
- `b3d.d.ts` lists the whole API with descriptions (generated; don't edit).
- Docs: `b3d docs` (the folder format, commands and testing), `b3d api <name>` (one function), `b3d api` (everything).

Work loop:

1. `b3d info .` for every asset by number and name.
2. Edit, then `b3d check .` (errors name the file and line).
3. Test headless: `b3d run . --frames 300 --input "o@30, up:40-120" --watch "score"`; `b3d shot . --out shot.png` to look.
   `--at 50:"x = 10"` sets game variables on a frame; `--eval` right after `_init`.
4. Placing things: `b3d map . --at x,z [--scene n]` shows a column and where a character can stand.
5. `b3d pack .` writes the `.b3d.json` cart the IDE opens; `b3d export . --zip` publishes.

A person can play the game while you work: `b3d serve .` runs it in their browser and reloads on every save.

The `.b3d.json` cart is made by `b3d pack`: don't edit it by hand. After someone edits the game in the IDE
and saves, `b3d unpack <cart> .` brings their changes back into this folder.

## This game

- A 3D platformer about picking things up. A hub (scene 0, 41 x 41) with 20 doors (levels 1-5 on the left wall, 6-15 on the back, 16-20 on the right); each level is a scene (scene n = level n, map n) with a finish coin and hidden stars. Levels 1-3 are real; 4-20 are stubs (a short path, a coin and 3 easy stars) to build on. Level 3 is a spiral tower (radius 9.5, 20 steps, a revolving camera closer than the default) showing off the cameras; level 4 has a launcher; level 5 is the castle from the BLOCKO3D demo, with a drawbridge (map 21, placed by scene 5 as "bridge") lowered by a button; level 6 has one key, two locks and two doors (map 22, placed twice as "coin door" and "star door") that slide up. Level i (from 0) needs `i * STARS_PER_DOOR` stars to open.
- Rocco is building this collaboratively: keep the code clean and easy to edit, and prefer scene/map edits he can make in the IDE over hard-coded positions.
- `main.js` is in numbered sections: tuning, asset numbers (`V`, `S`, `T`), levels (`LEVELS`), Entity and Player, collectibles, objects, scenery, helpers and game flow. All tuning numbers are at the top.
- Every thing in a scene is an `Entity` in `entities` (player first) with `updateEarly`, `update`, `updateLate`, `draw` (and an optional `drawHud`). `_update` calls each phase on the whole list; `dead` entities are dropped at the end of the frame. Scene changes go through `changeScene(fn)`: `fadeOut` (a black square growing from the middle over `FADE_FRAMES`, run with `freeze`) then `fn`, then `fadeIn`. `_draw` draws the square from `fade` (0 clear, 1 black) last. The game starts with a `fadeIn`, so headless tests see input only after frame 20.
- Scenes: `loadScene` turns each vox marker into an entity in `spawn()` by its vox number: 0 hero = the start, 3 chicken, 5 star, 6 finish coin, 7 door (hub; doors are levels in marker order; its yaw points into the wall behind it, used for entering and for where you come back out), 9 box, 10 rock, 12 signpost (its yaw is the index of its line in `SIGN_LINES`: yaw 0, 1, 2...), 13 rocket and 14 launcher (both fly/fire the way their yaw faces), 15 button (its yaw is its id), 16 key, 17 lock (its yaw is its id; keyholes front and back, so it isn't turned). Any other marker becomes `Decor` (drawn as is, e.g. 8 tree). Markers sit on the floor: a marker's y is the top of the block under it. Floating stars are fine (`marker-floating` is accepted in `cart.json`).
- Class tree: `Entity` → `Player`; `Collectible` → `Star`, `FinishCoin`; `GameObject` → `Box`, `Rock`, `Chicken`, `Rocket`, `Launcher`, `Button`, `Key`, `Lock`; plus `Door`, `Signpost`, `Decor`, `Puff`, `MapMover`.
- `GameObject`: x, y, z is the bottom middle; `hw` half width and `h` height (its box, for standing on and hits); `r` its collision ball against the maps. `solid` objects can be stood on (`pushOutOfBox` in `moveBody`). `enemy` objects hurt and are knocked out (`defeat()`) by thrown objects. `holdMods` is what holding it does to the player: `{ speed, jump, airJumps, glide }`. Override `throwSpeed`/`throwLift` for the toss arc, `land()` for when a throw ends.
- Player: spin (X) picks up the nearest object within `PICK_RANGE` while spinning; X again throws: with a direction, `throwToward`; without, `throwDown` (on the ground it sets the object under you and you stand on it; in the air it slams down) and you pop up by `THROW_POP`. The first mid-air spin per jump gives `SPIN_BOOST`. Jumping while spinning on the ground is a high jump (`HIGH_JUMP`, clears 3 blocks): sideways speed is `HIGH_JUMP_AIR` of normal and air spins give no lift until you land (`player.highJump`). A spin shows a ring of five white sparkles (`sparkleRadius`) and flings a trail of white bits. Spinning makes you safe from chickens (that's how you grab them). Hurt = back to the level's start, dropping what you hold.
- `moveBody` decides grounded from `mpush`'s stands-on result (not the push direction, which is mostly sideways against a wall) and from upward pushes out of solid objects; it zeroes downward speed when grounded.
- `moveBody` moves any body in sub-steps (at most half its radius) against the maps and solid objects, and removes velocity going into whatever it hits. It returns `{ grounded, touched }` (touched: any contact at all).
- Save data: `{ stars: { scene: [star keys] }, best: { scene: seconds } }`. A star's key is its marker position, so moving a star marker makes it a new star.
- Jump reach (for level design): a jump lifts your feet about 2.1 blocks and carries about 3.5 blocks over flat ground; a mid-air spin adds about 0.8. A 1-2 block step is a plain jump; 3 blocks is a high jump; 4 blocks needs a box, a down-throw at the top of a jump, or the chicken's double jump. A 6-block gap needs the chicken.
- Testing: teleport and set up with `--eval`, e.g. `--eval 'enterLevel(1); let c = entities.find(e => e instanceof Chicken); player.held = c; c.pickUp(player)'`.
- The repo root is also the GitHub Pages site: `index.html`, `adventure3d.js`, `sw.js`, `manifest.webmanifest` and the icons are made by `b3d export` (don't edit them). After any change, run `sh tools/publish.sh` and commit what it rewrites.
- Modes: `'title'` (the hub circling behind the name; Continue / New game when a save exists, New game wipes it behind the fade), `'play'`, `'done'` (level complete: X or O continues after `DONE_MIN_FRAMES`).
- Signposts talk like the Starries in the observatory game: within `TALK_NEAR` the nearest one becomes `talker`, past `TALK_FAR` it stops; `updateTalk` adds a letter a frame with the blip (sfx 21) every 6 letters; `drawTextBox(name, text, n, color)` draws the box with a name tag. They can't be picked up.
- `gait(walk, freq)` is the shared walk cycle (yaw sway, hop, squash) for the hero and the chicken. A held chicken wobbles its squash to look like it's struggling.
- Picking something up eases it onto the head over `GRAB_FRAMES` (`grabFrom`/`grabT`, in `GameObject.updateLate`).
- Headless tests start on the title: skip it with `--eval 'mode="play"; fade=0; freeze(0); enterLevel(0)'`.
- Cameras: a setting is `{ yaw, height, dist, ahead }` or a revolving `{ around: [x, z], height, dist, ahead }` (missing fields come from `CAM_DEFAULT`). A level's optional `init()` in `LEVELS` runs after its scene loads and calls `cameraDefault(setting)` and `cameraZone(from, to, setting)` (boxes; the last zone listed wins). `cam` eases toward the setting where the player is (`CAM_EASE`); `placeCamera` positions it. Movement and throws go through `stickDir()`, which turns the stick to match `cam.yaw`. Headless tests can replace `stickDir` to steer.
- Dust: `bits` (cubes drawn without outlines, cleared on each scene). `kickDust` on footsteps, `dustRing` for jumps, landings (`Player.land`), objects landing (in `GameObject.update`), rocket blasts and launches.
- Rocket: no gravity; blows up (`defeat`) on any contact (`moveBody(...).touched`) or after `ROCKET_LIFE`. Hurts on touch (`touchHurts`, shared with the chicken) unless thrown; holding it gives 1.5x speed. Thrown, it flies level from chest height at `ROCKET_THROW_SPEED`; dropped, it flies on. Launcher: solid, can't be lifted, fires every `LAUNCH_EVERY` frames when you're within `LAUNCH_RANGE`.
- Buttons: a `Button` is pressed while the player (grounded) or any unheld, grounded `GameObject` rests on it, covering it by at least half its own width (`restingOn`); it has no physics of its own. `signal(id)` for level code: true while any button or lock with that id is on (`.on`). `moveMap(name, from, to, when)` in a level's `init()` adds a `MapMover` that eases the scene's named map placement (`scene_load(...).named`, kept in `namedMaps`) between two poses `{ pos, angle }` over `MOVE_MAP_FRAMES` while `when()` holds. The placement in the scene should match `from`. `mpush` collides with turned and moved maps.
- Water (tile 7) and lava (tile 10) hurt (`HURTS`).
- Keys and locks: a `Key` (not solid) that is not held (thrown, set down or lying there), within `KEY_REACH` of a `Lock`'s keyhole across the ground and no higher than just over the lock's top, goes in (`Lock.insert`: held still in the keyhole); the lock is `on` while it holds a key. A carried key never goes in: you throw it in. Spinning at the lock picks the key up, which takes it out (`Key.pickUp`). A `Lock` is solid with no physics of its own.
