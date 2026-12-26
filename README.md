# Delivery Dog

A small 3D platformer about picking things up (and delivering one of them), made in [BLOCKO3D](https://github.com/paloblanco/blocko3d) by Palo Blanco Games.

![screenshot](screenshot.png)

You're **Zoe the delivery dog**, helping your master get the mail out. Wander the overworld (the meadow round the post office, the town, the beach, the snowfield and the castle) and step through doors into levels. Every level has one **package**, waiting on its spawn pad, and a **mailbox**. Get the package into the mailbox (carry it up to it, or throw it in): the flag goes up and the mailbox sparkles. Then get to the mailbox yourself to finish the level. Lose the package (off the edge, into lava or water, or in a blast) and it comes back to its pad, or to the last checkpoint flag you touched.

- **20 levels**, each opened by beating the one before. Each teaches one or two things and then puts them together. Beating level 20 gets you the regular ending.
- **9 bonus levels** (gold doors) open with stars: 5, 12, 20, 28, 36, 45, 55, 65 and 75. These mix things in stranger ways and ask for more skill, high jumps included.
- **The final delivery**, at the top of the castle tower, opens once you have all 107 stars and have beaten every level. It leads to the special ending.
- **107 stars**: 3 in every level and bonus level, and 20 hidden around the overworld.
- Beating levels changes the overworld: the town gate opens after level 4, a bridge to the beach appears after level 8, a chicken shows up to glide you over to the snow after level 12, the castle gate opens after level 16, and the tower stairs appear after level 20.
- Enemies you knock out or throw away come back at their starting spots after a few seconds. The pause menu has **restart level** and **back to hub**. Continue puts you back in front of the door of the last level you beat.

**Play it:** https://paloblanco.github.io/adventure3d/

## Controls

- **Arrows / d-pad**: move
- **Z or space (O)**: jump
- **X**: spin. Spin next to something to lift it over your head. Jump while spinning on the ground for a high jump (3 blocks up; only the bonus levels need it). Press X again to throw it: hold a direction to toss it that way, or no direction to slam it down under you and pop up (a makeshift double jump). One spin in mid-air also gives you a little lift.

## Things

- **Package**: carried, thrown and stood on like a box. Deliver it to the mailbox.
- **Box**: stand on it, carry it, toss it in an arc.
- **Rock**: heavy. Slows you down and shortens your jump while you hold it; thrown low and short.
- **Chicken**: walks back and forth and pecks you if you touch it. Spin into it to grab it: while held, it gives you a double jump, and holding jump makes you glide.
- A thrown object that hits a chicken knocks it out.
- **Signpost**: walk up to one to read a tip.
- **Buttons**: a red button is on while you, a box, a chicken or anything else rests on it. A blue button stays on once pressed; a purple one flips on and off each time it's pressed; an orange one stays on for a few seconds, ticking. Buttons work doors, lifts and bridges (level 4 introduces them, level 8 the timed ones).
- **On-off blocks**: red and blue blocks that are solid or see-through depending on a button (level 9).
- **Key and lock**: throw a key at a lock (or set it down next to it) and it goes in, turning the lock on (like a pressed button). Spin at the lock to take the key back out. Level 5 introduces them.
- **Helicopter**: floats back and forth and hurts to touch. Spin into it to grab it: past the top of a jump, hold jump to hover at that height.
- **Gecko**: clings to walls and patrols along them; hurts to touch. Spin into it to grab it, then walk into a wall to climb it: push toward the wall to go up, sideways to move along it, jump to let go. At the top you pop up onto it. Thrown or dropped, a gecko walks the floor instead.
- **Turtle**: walks around and hurts to touch. Grab it and it hides in its shell; throw it and the shell slides, bouncing off walls, knocking out enemies, pressing buttons and picking up stars (level 10). Any thrown thing picks up stars.
- **Gems**: come in coloured sets of five. Picking one up (or hitting it with something thrown) shows how many of the set you have; a whole set opens something, like a door (level 15).
- **Spring**: carry it like a box; land on it and it flings you 8 blocks up (level 14).
- **Bomb**: picking it up lights the fuse; throw it before it goes off. The blast breaks cracked blocks and knocks out enemies (level 11). Rockets blow up the same way.
- **Rocket**: fired from a **launcher**. Flies straight and blows up on whatever it hits (or after 7 seconds). Grab one with a spin to run 1.5x as fast, or throw it as a long-range shot.

## Playing and editing

- In the IDE: open `adventure3d.b3d.json`. After saving there, `b3d unpack adventure3d.b3d.json .` brings the changes back into this folder.
- From a terminal: `b3d serve .` plays it in your browser and reloads on every save.
- Levels are scenes (Scene tab): scene 0 is the overworld, scenes 1-20 the levels, 21-29 the bonus levels and 30 the final level. Move or add vox markers to place things: 0 hero start, 3 chicken, 5 star, 6 mailbox, 38 package spawn (one per level), 7 door (hub), 9 box, 10 rock, 12 signpost, 13 rocket, 14 launcher, 15 button, 24 stay button, 25 toggle button, 26 timed button (a button's yaw is its id; for a timed one it's seconds × 10 + id, so 30 = 3 seconds on id 0), 16 key, 17 lock (its yaw is its id), 18 helicopter, 20 gecko (on a wall face; yaw = the way it faces), 27 turtle, 30 bomb, 36 spring, 41 checkpoint flag, 40 gem (its yaw is its set: 0 green, 1 blue, 2 pink, 3 yellow; a whole set turns that signal on, like a button). A signpost's yaw picks its line in `SIGN_LINES` in `main.js`. In `LEVELS`, `bonus: n` makes a level a bonus level that needs n stars, `final: true` the last one. Any other model is drawn as scenery.
- The maps, scenes, `LEVELS`, `SIGN_LINES` and `HUB_EVENTS` were first written by a level generator, so they are plain data: edit them in the IDE or by hand. The generator is kept in `tools/levelgen` for reference (`python3 tools/levelgen/build.py` rebuilds every level from it and overwrites hand edits).
- Updating the web version: `sh tools/publish.sh` rebuilds the cart and the playable files at the repo root (`index.html`, `delivery-dog.js` and the app files), which GitHub Pages serves. Commit and push them.
