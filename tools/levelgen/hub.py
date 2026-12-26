# The overworld (scene 0, map 0): a 96x96 world laid out as a spiral, region by region, each opened by
# beating the level before it: the meadow (south, open), the town (west: its gate opens after level 4),
# the beach (north: a bridge appears after level 8), the snow (east: a chicken appears after level 12 to
# glide over the chasm), the castle (the middle: its gate opens after level 16) with the final tower.
from gen_world import Level, TILE, sign_index

T = TILE
HUB_EVENTS = []         # (written into main.js) { after, show | hide | spawn }


def hub_signs():
    sign_index("Welcome to the post office, Zoe! Walk into a door to deliver its package. Beat a level to open the next one.")
    sign_index("Press X to spin. Spin next to something to lift it, then press X again to throw it. Jump with O.")


def hut(L, x, z, yaw, wall=None, roof=None, w=1, h=3):
    """a door at cell (x, z) whose yaw points into a little building (3 deep, 2w+1 wide, h high)"""
    wall = wall or L.th['wall']; roof = roof or T['roof']
    if yaw == 0:     x0, x1, z0, z1 = x - w, x + w, z + 1, z + 3
    elif yaw == 0.5: x0, x1, z0, z1 = x - w, x + w, z - 3, z - 1
    elif yaw == 0.25: x0, x1, z0, z1 = x + 1, x + 3, z - w, z + w
    else:            x0, x1, z0, z1 = x - 3, x - 1, z - w, z + w
    y = L.top(x, z)
    L.fill(x0, y, z0, x1, y + h - 1, z1, wall)
    L.fill(x0, y + h, z0, x1, y + h, z1, roof)
    L.mk('door', x, z, yaw, y=y)


def build_hub():
    L = Level(0, 'hub', 96, 22, 96, 'meadow')
    L.fill(0, 0, 0, 95, 0, 95, T['grass'])               # the ground (top 1)
    town_gate, beach_bridge, castle_gate, stairs = L.extra('town gate'), L.extra('beach bridge'), L.extra('castle gate'), L.extra('tower stairs')
    doors = []                                           # (x, z, yaw, region tiles): in LEVELS order

    # ---- the meadow (south band, z0-23): the post office, levels 1-4, bonus 1
    L.fill(38, 0, 2, 57, 0, 15, T['stone'])              # the plaza
    L.fill(42, 1, 17, 53, 3, 22, T['brick']); L.fill(41, 4, 16, 54, 4, 23, T['roof'])   # the post office
    L.fill(46, 1, 16, 49, 2, 16, T['wood'])
    L.hero(48, 7)
    L.mk('master', 48, 13, 0.5)
    L.markers.append({"v": 12, "pos": [44.5, 1, 7.5], "yaw": 0}); L.markers.append({"v": 12, "pos": [52.5, 1, 7.5], "yaw": 1})
    for x, z in ((34, 6), (26, 14), (18, 6), (10, 14)):
        doors.append((x, z, 0.75, None))
    L.mk('box', 40, 4); L.mk('spring', 60, 6)
    L.star(47, 19, y=5)                                  # on the post office roof: the spring
    L.fill(62, 0, 14, 72, 0, 22, T['water']); L.plat(66, 17, 68, 19, 1, T['sand'])   # a pond with an islet
    L.star(67, 18)
    for x in range(72, 82, 2):                           # a little hedge maze
        L.fill(x, 1, 2, x, 2, 10 if (x // 2) % 2 else 8, T['leaves'])
    L.fill(72, 1, 2, 81, 2, 2, T['leaves']); L.fill(72, 1, 10, 81, 2, 10, T['leaves'])
    L.star(79, 3)
    L.plat(84, 4, 94, 16, 4, T['grass'], under=T['dirt'])   # a hill, 3 up (high jump), then 3 more
    L.plat(87, 7, 93, 13, 7, T['grass'], under=T['dirt'])
    L.star(90, 10, dy=1.0, y=7)
    L.mk('spring', 81, 12)                               # (or a spring beside it)
    L.fill(0, 1, 24, 95, 7, 24, T['stone'])              # the meadow's north edge: a high wall all along
    L.mk('tree', 30, 18); L.mk('tree', 58, 20); L.mk('tree', 4, 4); L.mk('tree', 92, 20); L.mk('tree', 20, 20)

    # ---- the town (west band, x0-23, z25-95): its gate opens after level 4
    L.clear(7, 1, 24, 10, 6, 24); town_gate.fill(7, 1, 24, 10, 4, 24, T['metal'])
    HUB_EVENTS.append({"after": 3, "hide": "town gate"})
    L.fill(0, 0, 25, 23, 0, 95, T['stone'])
    L.fill(24, 1, 25, 26, 8, 71, T['metal'])             # the castle's west wall
    L.fill(0, 1, 95, 23, 4, 95, T['brick'])
    for x, z, yaw in ((5, 34, 0.75), (18, 44, 0.25), (5, 56, 0.75), (18, 66, 0.25)):
        doors.append((x, z, yaw, None))
    L.fill(10, 1, 76, 14, 6, 80, T['brick']); L.fill(9, 7, 75, 15, 7, 81, T['roof'])   # a tall house...
    L.mk('spring', 12, 72)
    L.fill(0, 1, 84, 8, 2, 84, T['wood'])                # an alley behind a fence (spin over it): bonus 3
    L.star(20, 30); L.mk('box', 8, 40); L.mk('box', 15, 60)
    L.plat(20, 48, 22, 50, 4, T['brick']); L.star(21, 49)   # a ledge 3 up: a box
    L.star(12, 78, y=8, dy=1.5)                          # on the tall house's roof
    L.star(2, 92)

    # ---- the beach (north band, x27-95, z72-95): a bridge appears over the river after level 8
    L.fill(24, 0, 72, 29, 0, 95, T['water'])             # the river
    beach_bridge.fill(24, 0, 81, 29, 0, 84, T['wood'])
    L.clear(24, 0, 81, 29, 0, 84)
    HUB_EVENTS.append({"after": 7, "show": "beach bridge"})
    L.fill(30, 0, 72, 95, 0, 95, T['sand'])
    L.fill(27, 1, 71, 71, 8, 71, T['metal'])             # the castle's north wall
    for x, z, yaw in ((36, 78, 0), (48, 86, 0), (60, 78, 0), (70, 88, 0)):
        doors.append((x, z, yaw, None))
    L.fill(84, 0, 84, 95, 0, 95, T['water']); L.plat(89, 89, 93, 93, 7, T['brick'], under=T['stone'])   # a lighthouse out in the water
    L.fill(89, 0, 84, 93, 0, 85, T['sand'])               # a sand spit toward it (bring the spring)
    L.fill(73, 0, 85, 83, 0, 95, T['water']); L.plat(76, 88, 80, 92, 1, T['sand'])   # an island for bonus 5
    L.mk('spring', 82, 80)                               # (the lighthouse is 6 up)
    L.star(92, 93, y=7, dy=1.0)                          # on top of the lighthouse
    L.star(78, 90, dy=1.0)
    L.star(44, 93); L.star(64, 94, dy=2.0)
    L.fill(72, 0, 66, 95, 0, 71, T['water'])             # the chasm to the snow (water down below)
    HUB_EVENTS.append({"after": 11, "spawn": [3, 80.5, 1, 74.5, 0.5]})   # a chicken to glide across

    # ---- the snow (east band, x72-95, z25-65): its plateau is a step up, across the chasm
    L.plat(72, 25, 95, 65, 2, T['snow'], under=T['stone'])
    L.fill(71, 1, 25, 71, 8, 71, T['metal'])             # the castle's east wall
    for x, z, yaw in ((80, 58, 0.25), (88, 50, 0.25), (80, 40, 0.25), (88, 30, 0.25)):
        doors.append((x, z, yaw, None))
    L.plat(88, 57, 94, 63, 8, T['snow'], under=T['stone'])   # a peak, 6 up (a spring): bonus 6
    L.mk('spring', 85, 54); L.mk('box', 84, 44)
    L.plat(72, 27, 78, 32, 5, T['stone'])                # an ice cave: bonus 7 inside
    L.clear(74, 2, 28, 77, 3, 31); L.clear(78, 2, 29, 78, 3, 30)
    L.star(93, 27); L.star(75, 64, dy=2.0)
    L.plat(84, 34, 85, 35, 5, T['snow']); L.star(84, 34)
    L.star(76, 29, y=2)                                  # in the cave

    # ---- the castle (the middle, x27-70, z27-70): its gate opens after level 16
    L.fill(27, 1, 24, 70, 8, 26, T['metal'])             # (the south wall, thick)
    L.clear(71, 1, 44, 71, 5, 47); castle_gate.fill(71, 1, 44, 71, 5, 47, T['metal'])
    HUB_EVENTS.append({"after": 15, "hide": "castle gate"})
    L.fill(27, 0, 27, 70, 0, 70, T['checker'])
    for x, z, yaw in ((34, 34, 0.5), (62, 34, 0.5), (34, 62, 0), (62, 62, 0)):
        doors.append((x, z, yaw, None))
    L.plat(44, 44, 52, 52, 13, T['metal'], under=T['metal'])   # the final tower
    for i in range(12):                                  # a staircase up the east face: 1 up each step
        stairs.fill(53, 0, 57 - i, 55, i + 1, 57 - i, T['brick'])
    HUB_EVENTS.append({"after": 19, "show": "tower stairs"})
    L.plat(29, 66, 33, 69, 5, T['metal']); L.plat(64, 29, 68, 32, 1, T['leaves'])   # a wall-walk and a garden
    L.star(33, 69); L.star(66, 30); L.star(40, 40, dy=2.4); L.star(58, 58, dy=2.4)
    L.mk('spring', 38, 58); L.mk('tree', 60, 40); L.mk('tree', 36, 50)

    # ---- the doors, in LEVELS order: the 20 levels, the 9 bonus levels, the final level
    for x, z, yaw, _ in doors:
        hut(L, x, z, yaw)
    bonus_doors = [(90, 10, 0), (12, 78, 0.5), (4, 89, 0.75),          # hill top, the roof booth, the alley
                   (91, 92, 0.5), (78, 91, 0.25), (92, 60, 0.75), (75, 30, 0.75),   # lighthouse, island, peak, cave
                   (30, 68, 0.5), (66, 31, 0.25)]                      # wall-walk, garden
    for x, z, yaw in bonus_doors:
        hut(L, x, z, yaw)
    hut(L, 48, 48, 0.5, wall=T['gold'], roof=T['gold'])  # the final door, on top of the tower
    return L


def hub_events_js():
    import json
    lines = ["const HUB_EVENTS = ["]
    for e in HUB_EVENTS:
        lines.append("  " + json.dumps(e).replace('"after"', 'after').replace('"show"', 'show').replace('"hide"', 'hide').replace('"spawn"', 'spawn') + ",")
    lines.append("]")
    return "\n".join(lines)
