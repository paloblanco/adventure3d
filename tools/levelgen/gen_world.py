# The world generator for Delivery Dog: writes every level's map (maps/*.txt + cart.json's list),
# its scene (scenes.json) and main.js's LEVELS and SIGN_LINES blocks (between the >>> / <<< markers).
# One-off tool: after Rocco edits levels in the IDE, don't run it again (it would overwrite them).
import json, pathlib, glob, os, math, re, sys
G = pathlib.Path(__file__).resolve().parents[2]

TILE = dict(grass=1, dirt=2, stone=3, brick=4, wood=5, sand=6, water=7, snow=8, metal=9, lava=10,
            leaves=11, log=12, checker=13, roof=14, bounce=15, gold=16, red=17, blue=18, cracked=19)
NAME = {v: k for k, v in TILE.items()}
NAME[15] = 'bounce pad'; NAME[17] = 'red block'; NAME[18] = 'blue block'
LETTER = {1: 'g', 2: 'd', 3: 's', 4: 'b', 5: 'w', 6: 'a', 7: 'W', 8: 'n', 9: 'm', 10: 'V', 11: 'l',
          12: 'L', 13: 'c', 14: 'r', 15: 'B', 16: 'G', 17: 'R', 18: 'U', 19: 'X'}
V = dict(hero=0, chicken=3, star=5, mailbox=6, door=7, tree=8, box=9, rock=10, sign=12, rocket=13,
         launcher=14, button=15, key=16, lock=17, heli=18, gecko=20, stay=24, toggle=25, timed=26,
         turtle=27, bomb=30, spring=36, master=43, pad=38, gem=40, check=41)
HELPER = dict(bridge=21, door=22, lift=23, log=24, cube=25)   # helper maps kept from before
THEMES = {
    'meadow':  dict(top=1, under=2, wall=4, deco=8, acc=5),
    'town':    dict(top=3, under=3, wall=4, deco=8, acc=14),
    'beach':   dict(top=6, under=6, wall=5, deco=8, acc=12),
    'snow':    dict(top=8, under=3, wall=3, deco=8, acc=9),
    'castle':  dict(top=13, under=9, wall=9, deco=None, acc=4),
    'gold':    dict(top=16, under=3, wall=13, deco=None, acc=4),
}

SIGNS = []            # every sign's words, in order (a sign marker's yaw is its index)
def sign_index(text):
    SIGNS.append(text)
    return len(SIGNS) - 1


class Grid:
    """blocks in a box of w x h x d; also used for extra maps (on-off blocks, gates)"""
    def __init__(s, name, w, h, d):
        s.name, s.w, s.h, s.d = name, w, h, d
        s.b = {}
    def fill(s, x0, y0, z0, x1, y1, z1, t):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for y in range(min(y0, y1), max(y0, y1) + 1):
                for z in range(min(z0, z1), max(z0, z1) + 1):
                    if 0 <= x < s.w and 0 <= y < s.h and 0 <= z < s.d:
                        if t is None: s.b.pop((x, y, z), None)
                        else: s.b[(x, y, z)] = t
    def clear(s, x0, y0, z0, x1, y1, z1): s.fill(x0, y0, z0, x1, y1, z1, None)
    def text(s, n):
        used = sorted(set(s.b.values()))
        lines = [f'# map {n} "{s.name}": {s.w} x {s.h} x {s.d} blocks', "legend"]
        lines += [f"{LETTER[t]} {t} {NAME[t]}" for t in used]
        top = max((y for (_, y, _) in s.b), default=-1)
        for y in range(top + 1):
            lines.append(f"y{y}")
            for z in range(s.d):
                lines.append("".join(LETTER[s.b[(x, y, z)]] if (x, y, z) in s.b else "." for x in range(s.w)))
        return "\n".join(lines) + "\n"


class Level(Grid):
    def __init__(s, scene, name, w, h, d, theme='meadow', bonus=None, ending=None, final=False):
        super().__init__(name, w, h, d)
        s.scene, s.theme, s.th = scene, theme, THEMES[theme]
        s.bonus, s.ending, s.final = bonus, ending, final
        s.markers, s.places, s.inits, s.extras = [], [], [], []
    # --- terrain
    def plat(s, x0, z0, x1, z1, top, t=None, depth=None, under=None):
        """a platform you stand on at height `top`: solid down to the ground, or `depth` blocks thick"""
        t = t or s.th['top']; under = under or s.th['under']
        bot = 0 if depth is None else max(0, top - depth)
        s.fill(x0, bot, z0, x1, top - 1, z1, under)
        s.fill(x0, top - 1, z0, x1, top - 1, z1, t)
    def wall(s, x0, y0, z0, x1, y1, z1, t=None): s.fill(x0, y0, z0, x1, y1, z1, t or s.th['wall'])
    def pool(s, x0, z0, x1, z1, top, t=TILE['water']):
        """water (or lava) flush with a floor at `top`"""
        s.fill(x0, top - 1, z0, x1, top - 1, z1, t)
    def top(s, x, z):
        ys = [y for (bx, y, bz) in s.b if bx == x and bz == z]
        return max(ys) + 1 if ys else 0
    # --- markers: x, z are block cells (the marker goes in the middle); y defaults to the top there
    def mk(s, v, x, z, yaw=0, y=None, dy=0.0):
        v = V[v] if isinstance(v, str) else v
        if y is None: y = s.top(math.floor(x), math.floor(z))
        s.markers.append({"v": v, "pos": [x + 0.5, y + dy, z + 0.5], "yaw": yaw})
    def hero(s, x, z, yaw=0): s.mk('hero', x, z, yaw)
    def pad(s, x, z): s.mk('pad', x, z)
    def mailbox(s, x, z, yaw=0.5): s.mk('mailbox', x, z, yaw)
    def star(s, x, z, dy=0.0, y=None): s.mk('star', x, z, 0, y, dy)
    def check(s, x, z, yaw=0): s.mk('check', x, z, yaw)
    def sign(s, x, z, text): s.mk('sign', x, z, sign_index(text))
    def gem(s, x, z, set_id, dy=0.0, y=None): s.mk('gem', x, z, set_id, y, dy)
    # --- map placements
    def place(s, m, pos, name=None, angle=(0, 0, 0)):
        p = {"m": HELPER.get(m, m), "pos": list(pos), "angle": list(angle)}
        if name: p["name"] = name
        s.places.append(p)
    def extra(s, name):
        """a map of its own the size of the level (for on-off blocks or gates), placed at the origin"""
        g = Grid(name, s.w, s.h, s.d)
        s.extras.append(g)
        return g
    def init(s, js): s.inits.append(js)


def map_number(scene):
    return scene if scene <= 20 else 27 + scene - 20      # (21-27 are the helper maps and old extras)


def write(levels, hub=None):
    cart = json.loads((G / "cart.json").read_text())
    scenes = json.loads((G / "scenes.json").read_text())
    maps = cart["maps"]
    extra_numbers = iter([26, 27] + list(range(38, 80)))
    wanted = max(map_number(l.scene) for l in levels)
    def put_map(n, grid):
        while len(maps) <= n:                            # (a placeholder: filled in later)
            k = len(maps)
            maps.append({"name": "unused", "size": [1, 1, 1], "origin": [0, 0, 0]})
            if not glob.glob(str(G / f"maps/{k}-*")):
                (G / f"maps/{k}-unused.txt").write_text(f'# map {k} "unused": 1 x 1 x 1 blocks\nlegend\ns 3 stone\ny0\ns\n')
        for old in glob.glob(str(G / f"maps/{n}-*")): os.remove(old)
        (G / f"maps/{n}-{grid.name.replace(' ', '-')}.txt").write_text(grid.text(n))
        maps[n] = {"name": grid.name, "size": [grid.w, grid.h, grid.d], "origin": [0, 0, 0]}
    while len(scenes) <= max(l.scene for l in levels): scenes.append({"name": "unused", "maps": [], "vox": []})
    for l in ([hub] if hub else []) + levels:
        n = map_number(l.scene)
        put_map(n, l)
        sc_maps = [{"m": n, "pos": [0, 0, 0], "angle": [0, 0, 0]}]
        for g in l.extras:
            k = next(extra_numbers)
            put_map(k, g)
            sc_maps.append({"m": k, "pos": [0, 0, 0], "angle": [0, 0, 0], "name": g.name})
        scenes[l.scene] = {"name": l.name, "maps": sc_maps + l.places, "vox": l.markers}
    for k, m in enumerate(maps):                         # placeholders need a file too
        if m["name"] == "unused" and not glob.glob(str(G / f"maps/{k}-*")):
            (G / f"maps/{k}-unused.txt").write_text(f'# map {k} "unused": 1 x 1 x 1 blocks\nlegend\ns 3 stone\ny0\ns\n')
    (G / "cart.json").write_text(json.dumps(cart, indent=2) + "\n")
    (G / "scenes.json").write_text(json.dumps(scenes, indent=2) + "\n")
    # main.js: the LEVELS and SIGN_LINES blocks
    js = (G / "main.js").read_text()
    out = ["const LEVELS = ["]
    for l in levels:
        extra = ""
        if l.bonus is not None: extra += f", bonus: {l.bonus}"
        if l.ending: extra += f", ending: '{l.ending}'"
        if l.final: extra += ", final: true"
        if l.inits:
            body = "\n".join("    " + line for js_ in l.inits for line in js_.strip().split("\n"))
            out.append(f"  {{ name: '{l.name}', scene: {l.scene}{extra}, init() {{\n{body}\n  }} }},")
        else:
            out.append(f"  {{ name: '{l.name}', scene: {l.scene}{extra} }},")
    out.append("]")
    js = re.sub(r"// >>> levels\n.*?// <<< levels\n", lambda m: "// >>> levels\n" + "\n".join(out) + "\n// <<< levels\n", js, flags=re.S)
    sig = ["const SIGN_LINES = ["] + ["  " + json.dumps(t) + "," for t in SIGNS] + ["]"]
    js = re.sub(r"// >>> signs\n.*?// <<< signs\n", lambda m: "// >>> signs\n" + "\n".join(sig) + "\n// <<< signs\n", js, flags=re.S)
    (G / "main.js").write_text(js)


