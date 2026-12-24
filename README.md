# Delivery Dog

A small 3D platformer about picking things up (and delivering one of them), made in [BLOCKO3D](https://github.com/paloblanco/blocko3d) by Palo Blanco Games.

![screenshot](screenshot.png)

You're a black dog with a white snout, delivering packages. Walk around a hub and step through doors into levels. Every level has one **package**, waiting on its spawn pad, and a **mailbox**. Get the package into the mailbox (carry it up to it, or throw it in): the flag goes up and the mailbox sparkles. Then get to the mailbox yourself to finish the level. Lose the package (off the edge, into lava or water, or in a blast) and it comes back to its pad.

Beating a level opens the next one. Levels also hide stars: **bonus levels** (gold doors, 15 and 20 for now) are optional and open once you have enough stars. There are 20 doors; levels 16-20 are placeholders for now, and the earlier levels put the package close to the mailbox until they're redesigned around it.

**Play it:** https://paloblanco.github.io/adventure3d/

## Controls

- **Arrows / d-pad**: move
- **Z or space (O)**: jump
- **X**: spin. Spin next to something to lift it over your head. Jump while spinning on the ground for a high jump (3 blocks up). Press X again to throw it: hold a direction to toss it that way, or no direction to slam it down under you and pop up (a makeshift double jump). One spin in mid-air also gives you a little lift.

## Things

- **Package**: carried, thrown and stood on like a box. Deliver it to the mailbox.
- **Box**: stand on it, carry it, toss it in an arc.
- **Rock**: heavy. Slows you down and shortens your jump while you hold it; thrown low and short.
- **Chicken**: walks back and forth and pecks you if you touch it. Spin into it to grab it: while held, it gives you a double jump, and holding jump makes you glide.
- A thrown object that hits a chicken knocks it out.
- **Signpost**: walk up to one to read a tip.
- **Buttons**: a red button is on while you, a box, a chicken or anything else rests on it. A blue button stays on once pressed; a purple one flips on and off each time it's pressed; an orange one stays on for a few seconds, ticking. Buttons work things in the level, like the drawbridge in level 5 (level 10 shows them all).
- **On-off blocks**: red and blue blocks that are solid or see-through depending on a button (level 11).
- **Key and lock**: throw a key at a lock (or set it down next to it) and it goes in, turning the lock on (like a pressed button). Spin at the lock to take the key back out. Level 6 has one key and two locks.
- **Helicopter**: floats back and forth and hurts to touch. Spin into it to grab it: past the top of a jump, hold jump to hover at that height.
- **Gecko**: clings to walls and patrols along them; hurts to touch. Spin into it to grab it, then walk into a wall to climb it: push toward the wall to go up, sideways to move along it, jump to let go. At the top you pop up onto it. Thrown or dropped, a gecko walks the floor instead.
- **Turtle**: walks around and hurts to touch. Grab it and it hides in its shell; throw it and the shell slides, bouncing off walls, knocking out enemies, pressing buttons and picking up stars (level 12). Any thrown thing picks up stars.
- **Gems**: come in coloured sets of five. Picking one up (or hitting it with something thrown) shows how many of the set you have; a whole set opens something, like a door (level 15).
- **Spring**: carry it like a box; land on it and it flings you 8 blocks up (level 14).
- **Bomb**: picking it up lights the fuse; throw it before it goes off. The blast breaks cracked blocks and knocks out enemies (level 13). Rockets blow up the same way.
- **Rocket**: fired from a **launcher**. Flies straight and blows up on whatever it hits (or after 7 seconds). Grab one with a spin to run 1.5x as fast, or throw it as a long-range shot.

## Playing and editing

- In the IDE: open `adventure3d.b3d.json`. After saving there, `b3d unpack adventure3d.b3d.json .` brings the changes back into this folder.
- From a terminal: `b3d serve .` plays it in your browser and reloads on every save.
- Levels are scenes (Scene tab). Move or add vox markers to place things: 0 hero start, 3 chicken, 5 star, 6 mailbox, 38 package spawn (one per level), 7 door (hub), 9 box, 10 rock, 12 signpost, 13 rocket, 14 launcher, 15 button, 24 stay button, 25 toggle button, 26 timed button (a button's yaw is its id; for a timed one it's seconds × 10 + id, so 30 = 3 seconds on id 0), 16 key, 17 lock (its yaw is its id), 18 helicopter, 20 gecko (on a wall face; yaw = the way it faces), 27 turtle, 30 bomb, 36 spring, 40 gem (its yaw is its set: 0 green, 1 blue, 2 pink, 3 yellow; a whole set turns that signal on, like a button). A signpost's yaw picks its line in `SIGN_LINES` in `main.js`. In `LEVELS`, `bonus: n` makes a level a bonus level that needs n stars. Any other model is drawn as scenery.
- Updating the web version: `sh tools/publish.sh` rebuilds the cart and the playable files at the repo root (`index.html`, `delivery-dog.js` and the app files), which GitHub Pages serves. Commit and push them.
