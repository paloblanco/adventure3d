# Level generator

These scripts wrote every map, scene, `LEVELS`, `SIGN_LINES` and `HUB_EVENTS` in the game. Since then the
game's own files are the source of truth: edit levels in the IDE or by hand. Running the generator again
(`python3 tools/levelgen/build.py`) rewrites all of them from these scripts and throws away hand edits.

- `gen_world.py`: the `Level` grid builder (plat, wall, pool, markers, named extra maps, `init` code) and `write`.
- `path.py`: a corridor builder (run, gap, step up, stairs).
- `levels_regular.py` (levels 1-20), `levels_bonus.py` (bonus 1-9 and the final level), `hub.py` (the overworld and `HUB_EVENTS`).
- `bot.js` and `routes/`: the playtest bot and the routes it ran, e.g.
  `b3d run . --frames 4000 --eval "$(cat tools/levelgen/bot.js); botStart(26, $(cat tools/levelgen/routes/b7.json))" --watch "botReport()" --every 600`
  (the first argument is the index into `LEVELS`).
