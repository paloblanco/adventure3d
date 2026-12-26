# The 20 regular levels: knowledge-gated (no high jumps needed; the package's route never needs a
# step over 2 or a gap over 3 unless the level is about throwing it).
from gen_world import Level, TILE
from path import Path

def door(L, name, x, y, z, sig):
    """a sliding door (3 wide, 4 high) at x..x+2, rising 4 while signal(sig) is on (sig: an id, or JS)"""
    cond = f"signal({sig})" if isinstance(sig, int) else sig
    L.place('door', (x, y, z), name)
    L.init(f"moveMap('{name}', {{ pos: [{x}, {y}, {z}] }}, {{ pos: [{x}, {y + 4}, {z}] }}, () => {cond})")

def lift(L, name, x, z, y0, y1, period=6, when=None):
    """a 3x3 lift at x..x+2, z..z+2 going between floor heights y0 and y1, `period` seconds round
    (only while `when` holds, if given: e.g. 'signal(1)')"""
    L.place('lift', (x, y0 - 1, z), name)
    cond = f"ticks % {period * 60} >= {period * 30}" + (f" && {when}" if when else "")
    L.init(f"moveMap('{name}', {{ pos: [{x}, {y0 - 1}, {z}] }}, {{ pos: [{x}, {y1 - 1}, {z}] }}, () => {cond})")

def gecko(L, x, y, zface, yaw=0.5):
    """a gecko on the face of a wall at row zface (facing -z when yaw is 0.5), its feet at height y"""
    L.markers.append({"v": 20, "pos": [x + 0.5, y, zface - 0.05 if yaw == 0.5 else zface + 1.05], "yaw": yaw})

def gate_wall(L, x0, x1, z, y, height, door_x, name, sig):
    """a wall across the corridor at row z with a 3-wide door in it"""
    L.wall(x0, y, z, x1, y + height - 1, z)
    L.clear(door_x, y, z, door_x + 2, y + 3, z)
    door(L, name, door_x, y, z, sig)


def level1():
    L = Level(1, 'first delivery', 20, 14, 98, 'meadow')
    p = Path(L, 4, 13, 0, 2)
    p.run(12)
    L.hero(8, 1); L.pad(10, 5)
    L.sign(6, 3, "Hi Zoe! Spin with X right next to the package to pick it up, then carry it to the mailbox at the end.")
    L.mk('tree', 4, 9); L.mk('tree', 13, 10)
    p.stairs(2, rows=3)                                   # z12-17, up to 4
    L.sign(5, 16, "Jump with O. With empty paws, spin in mid-air (X) for a little extra lift!")
    p.gap(2); a = p.run(4)                                # z20-23
    L.plat(15, 21, 16, 22, 6); L.star(15, 21)             # a pillar just off the path
    p.gap(3); p.run(5)                                    # z27-31
    L.check(8, 29)
    L.sign(5, 28, "Touch a flag: if you fall (or your package does), you start again from it.")
    p.up(1); p.run(6)                                     # z32-37 top 5
    z0, z1 = p.run(8)                                     # z38-45
    L.pool(4, 40, 13, 41, 5)
    L.sign(12, 38, "Watch out for water! Jump over it.")
    p.go(10, 17).up(-1); p.run(10)                        # z46-55 top 4, shifted right
    L.plat(5, 48, 8, 51, 3); L.star(6, 49); L.mk('tree', 5, 51)   # a low island off to the left
    p.gap(2); p.run(4)                                    # z58-61
    p.stairs(2, rows=3)                                   # z62-67, up to 6
    L.check(13, 66)
    p.go(12, 13)
    for _ in range(3): p.gap(2); p.run(2)                 # stepping stones z68-79
    p.go(8, 15); p.gap(2); p.run(10)                      # z82-91 the last hill
    L.mailbox(11, 89)
    L.wall(8, 6, 92, 15, 7, 92); L.plat(8, 93, 15, 96, 6); L.star(11, 95)   # behind the mailbox, over a low wall
    L.mk('tree', 9, 85); L.mk('tree', 14, 86)
    return L


def level2():
    L = Level(2, 'box steps', 20, 14, 80, 'meadow')
    p = Path(L, 4, 13, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(8, 1); L.pad(10, 4)
    L.mk('box', 6, 7)
    L.sign(5, 2, "A box! Stand on it to reach higher. Press X with no direction to set it down right under you.")
    L.plat(14, 6, 16, 11, 5)                              # a ledge 3 up, with the button for the gate
    L.mk('stay', 15, 8, 1)
    L.sign(12, 9, "Blue buttons stay down once pressed. Put the box by the ledge, climb up and spin-jump!")
    gate_wall(L, 4, 13, 12, 2, 4, 7, 'gate 1', 1)
    p.run(8)                                              # z12-19 (the wall sits on row 12)
    p.stairs(2, rows=3, d=2)                              # z20-25, up to 6
    L.plat(14, 22, 16, 26, 9); L.star(15, 24)              # 3 up from the stairs' top: bring a box
    p.run(8)                                              # z26-33
    L.check(8, 28)
    L.mk('box', 11, 30)
    L.plat(0, 27, 3, 32, 9)                               # the second button's ledge, 3 up
    L.mk('stay', 1, 30, 2)
    gate_wall(L, 4, 13, 34, 6, 4, 7, 'gate 2', 2)
    p.run(7)                                              # z34-40
    p.stairs(2, rows=2, d=-1)                             # z41-44, down to 4
    p.gap(2); p.run(5)                                    # z47-51
    L.plat(15, 48, 16, 49, 7); L.star(15, 48)             # a pillar 3 up: bring the box through the gate
    L.star(15, 45, dy=1.0, y=4)                           # out over the pit: jump out for it
    p.up(1); p.run(4); p.up(1); p.run(4)                  # z52-59, up to 6
    L.check(8, 57)
    p.go(6, 11); p.gap(2); p.run(9)                       # z62-70
    L.mailbox(8, 68)
    L.mk('tree', 6, 64); L.mk('tree', 11, 65)
    return L


def level3():
    L = Level(3, 'chicken run', 22, 18, 84, 'meadow')
    p = Path(L, 5, 14, 0, 2)
    p.run(10)                                             # z0-9
    L.hero(9, 1); L.pad(11, 3); L.mk('chicken', 7, 6)
    L.sign(6, 2, "Hold a chicken to double jump, and hold O to glide. You can only carry one thing, so throw the package across first!")
    L.sign(13, 8, "To throw far, jump and throw at the top of your jump.")
    L.star(9, 11, dy=3.0, y=2)                            # high over the first gap
    p.gap(5); p.up(1); p.run(8)                           # z15-22 top 3
    L.check(9, 18); L.mk('chicken', 12, 20)
    p.stairs(2, rows=3, d=2)                              # z23-28, up to 7
    p.gap(5); p.up(1); p.run(8)                           # z34-41 top 8
    L.check(9, 37); L.mk('chicken', 12, 39)
    L.plat(17, 36, 18, 37, 12); L.star(17, 36)            # a pillar 4 up: chicken double jump
    p.run(5)                                              # z42-46 a pond
    L.pool(5, 42, 14, 46, 8)
    p.run(8)                                              # z47-54 the far bank
    L.check(9, 50); L.mk('chicken', 12, 52)
    p.stairs(2, rows=3, d=2)                              # z55-60, up to 12
    p.run(4)                                              # z61-64
    L.plat(18, 69, 20, 71, 12); L.star(19, 70)            # a far island: a long glide from the top
    p.gap(5); p.up(1); p.run(9)                           # z70-78 top 13
    L.mailbox(9, 76)
    return L


def level4():
    L = Level(4, 'button up', 22, 14, 92, 'meadow')
    p = Path(L, 5, 14, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(9, 1); L.pad(11, 3); L.mk('rock', 7, 7)
    L.mk('button', 13, 9, 1)
    L.sign(6, 2, "A red button works only while something sits on it. Rocks are heavy, but they stay put!")
    gate_wall(L, 5, 14, 12, 2, 4, 8, 'gate 1', 1)
    p.run(10)                                             # z12-21
    L.check(9, 15)
    L.mk('box', 7, 18); L.mk('button', 12, 19, 2)
    gate_wall(L, 5, 14, 22, 2, 4, 8, 'gate 2', 2)
    # the closet off to the right: its door only stays open while something sits on its button
    L.wall(15, 0, 12, 20, 5, 12)                          # (so nobody slips round the gate)
    L.plat(15, 13, 20, 20, 2)
    L.wall(15, 2, 20, 20, 5, 20); L.wall(20, 2, 15, 20, 5, 20); L.wall(15, 2, 15, 15, 5, 20)
    L.wall(15, 2, 15, 20, 5, 15); L.clear(16, 2, 15, 18, 5, 15)
    door(L, 'closet', 16, 2, 15, 3)
    L.mk('button', 10, 16, 3); L.star(18, 18)
    p.run(6)                                              # z22-27
    p.up(1); p.run(6)                                     # z28-33 top 3
    p.up(1); p.run(8)                                     # z34-41 top 4
    L.check(9, 35)
    L.sign(6, 36, "Blue buttons stay down for good.")
    L.plat(0, 36, 4, 40, 6); L.mk('stay', 2, 38, 4)       # up 2 on the left
    gate_wall(L, 5, 14, 42, 4, 4, 8, 'gate 3', 4)
    p.run(10)                                             # z42-51
    p.gap(3); p.run(6)                                    # z55-60
    L.mk('rock', 7, 57); L.mk('button', 12, 59, 5)
    L.star(12, 52, dy=1.5, y=4)                           # over the gap
    gate_wall(L, 5, 14, 61, 4, 4, 8, 'gate 4', 5)
    p.run(8)                                              # z61-68
    L.check(9, 64)
    p.stairs(2, rows=3)                                   # z69-74, up to 6
    p.run(10)                                             # z75-84
    L.mailbox(9, 82)
    L.wall(4, 6, 85, 15, 9, 85)
    L.plat(15, 78, 17, 80, 9); L.star(16, 79)             # 3 up beside the end: a box? no: the rock... look around
    L.mk('box', 13, 76)
    return L


def level5():
    L = Level(5, 'lock and key', 22, 14, 90, 'town')
    p = Path(L, 5, 14, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(9, 1); L.pad(11, 3); L.mk('key', 7, 7)
    L.sign(6, 2, "A lock! Throw the key at its keyhole to open the door: walking it in won't work. Spin at a lock to take its key back.")
    gate_wall(L, 5, 14, 12, 2, 4, 8, 'gate 1', 1)
    L.clear(13, 2, 12, 13, 2, 12); L.mk('lock', 13, 12, 1, y=2)   # in the wall: a keyhole each side
    p.run(10)                                             # z12-21
    L.check(9, 16)
    L.sign(6, 18, "This lock sits in the wall: it has a keyhole on each side.")
    gate_wall(L, 5, 14, 22, 2, 4, 7, 'gate 2', 2)
    L.clear(12, 2, 22, 12, 2, 22); L.mk('lock', 12, 22, 2, y=2)
    L.plat(17, 25, 20, 29, 2); L.star(19, 27)              # a little yard across a gap
    p.run(10)                                             # z22-31
    p.stairs(2, rows=3)                                   # z32-37, up to 4
    p.run(8)                                              # z38-45
    L.plat(15, 39, 17, 43, 6); L.mk('lock', 16, 41, 3)    # a lock up on a ledge: throw the key up to it
    L.star(16, 40, dy=2.4)
    gate_wall(L, 5, 14, 46, 4, 4, 8, 'gate 3', 3)
    p.run(10)                                             # z46-55
    L.check(9, 49)
    p.stairs(2, rows=2, d=-1)                             # z56-59, down to 2
    p.run(10)                                             # z60-69
    L.mk('key', 7, 61); L.mk('key', 12, 61)
    L.mk('lock', 6, 66, 5); L.mk('lock', 13, 66, 6)
    L.sign(10, 61, "Two locks, two keys. Both doors need both!")
    gate_wall(L, 5, 14, 68, 2, 4, 8, 'gate 4', "signal(5) && signal(6)")
    p.run(12)                                             # z70-81
    L.mailbox(9, 79)
    # a locked closet by the mailbox: borrow a key from the last locks
    L.plat(15, 70, 20, 80, 2)
    L.wall(15, 2, 74, 20, 5, 74); L.wall(15, 2, 80, 20, 5, 80); L.wall(20, 2, 74, 20, 5, 80); L.wall(15, 2, 74, 15, 5, 80)
    L.clear(16, 2, 74, 18, 5, 74); door(L, 'closet', 16, 2, 74, 4)
    L.mk('lock', 19, 72, 4); L.star(17, 77)
    L.plat(1, 75, 3, 78, 4); L.mk('key', 2, 76)           # the closet's key, up on a ledge
    return L


def level6():
    L = Level(6, 'rocket alley', 24, 12, 92, 'town')
    p = Path(L, 6, 15, 0, 2)
    p.run(10)                                             # z0-9
    L.hero(10, 1); L.pad(12, 3)
    L.sign(7, 2, "Rockets fly straight until they hit something. Don't touch one... unless you're spinning. Then you can grab it!")
    z0, z1 = p.run(20)                                    # z10-29: rockets fly across from the left
    L.wall(16, 2, 10, 17, 4, 29)                          # the right wall stops them
    for z in (14, 20, 26):
        L.plat(2, z - 1, 5, z + 1, 2); L.mk('launcher', 3, z, 0.25)
    L.check(10, 11)
    L.plat(2, 31, 5, 35, 2); L.star(3, 33)                # tucked behind a launcher
    L.sign(13, 28, "Cracked walls! Grab a rocket and throw it at one.")
    L.fill(6, 2, 31, 15, 4, 31, TILE['cracked'])          # the first cracked wall
    p.run(6)                                              # z30-35
    L.check(10, 34)
    p.go(10, 10); p.run(28)                               # z36-63 a one-wide lane with a launcher at the end
    for i, z in enumerate((47, 51, 55, 59)):              # alcoves to duck into, 4 apart (rockets come every 3 s)
        if i % 2: L.plat(8, z, 9, z + 1, 2)
        else: L.plat(11, z, 12, z + 1, 2)
    L.wall(7, 2, 36, 7, 4, 58); L.wall(13, 2, 36, 13, 4, 63)
    L.clear(7, 2, 51, 7, 4, 52); L.clear(13, 2, 47, 13, 4, 48)   # (two alcoves go through to side ledges)
    L.plat(6, 59, 9, 63, 2)                               # the last alcove opens onto the area by the launcher
    L.plat(4, 50, 6, 54, 2); L.star(5, 52)
    L.plat(14, 46, 17, 49, 2)
    L.sign(10, 37, "Rockets come down this lane. Duck into the side spots!")
    p.go(6, 15); p.run(8)                                 # z64-71
    L.mk('launcher', 10, 67, 0.5)
    L.sign(7, 60, "Spin right next to the lane as a rocket goes by to grab it.")
    L.fill(6, 2, 72, 15, 4, 72, TILE['cracked'])          # the second cracked wall: throw its rocket back
    L.check(8, 68)
    p.run(4)                                              # z72-75
    p.stairs(2, rows=3)                                   # z76-81, up to 4
    p.run(8)                                              # z82-89
    L.mailbox(10, 87)
    L.plat(17, 84, 19, 86, 6); L.star(18, 85)             # a ledge 2 up beside the mailbox
    return L


def level7():
    L = Level(7, 'moving parts', 24, 16, 100, 'town')
    p = Path(L, 6, 15, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(10, 1); L.pad(12, 3)
    L.sign(7, 2, "Some floors move. Ride them! Wait for the lift to come down, then hop on.")
    lift(L, 'lift 1', 9, 12, 2, 8)                        # z12-14
    p.gap(3)
    p.up(6); p.run(10)                                    # z15-24 top 8
    L.check(10, 17)
    L.plat(17, 18, 18, 19, 10); L.star(17, 18)            # a perch 2 up from the cliff top
    # a rolling log over a pit (the log map is 3x3x12; it turns about its middle)
    p.gap(12)                                             # z25-36
    L.place('log', (10.5, 6.5, 31), 'log')                # (placed by its middle: top at 8)
    L.init("spinMap('log', [0, 0, 0.06])")
    L.sign(13, 23, "Walk across the rolling log. Lean against the roll, or it'll tip you off!")
    p.run(8)                                              # z37-44
    L.check(10, 40)
    L.star(13, 30, dy=0.5, y=8)                           # beside the log, over the pit
    # cubes that tip a quarter turn at a time, over a pit
    for i, z in enumerate((48.5, 53.5, 58.5)):            # (placed by their middles: tops at 8)
        L.place('cube', (10.5, 6.5, z), f'cube {i + 1}')
    L.init("spinMap('cube 1', [0, 0.1, 0])")              # a turntable
    L.init("spinMap('cube 2', [0.5, 0, 0], 90)")          # tips forward a quarter turn, then rests
    L.init("spinMap('cube 3', [0, 0, 0.5], 120)")         # rolls sideways, then rests
    p.gap(17)                                             # z45-61
    L.sign(13, 43, "These cubes tip over now and then. Hop across while they rest!")
    L.star(10, 53, dy=1.4, y=8)                           # over the middle cube
    p.run(8)                                              # z62-69 top 8
    L.check(10, 64)
    lift(L, 'lift 2', 9, 70, 8, 2, period=6)              # down again
    p.gap(3)
    p.up(-6); p.run(14)                                   # z73-86 top 2
    L.mailbox(10, 84)
    return L


def level8():
    L = Level(8, 'on the clock', 24, 12, 102, 'town')
    p = Path(L, 6, 15, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(10, 1); L.pad(12, 3)
    L.mk('timed', 14, 9, 61)                              # 6 seconds, signal 1
    L.sign(7, 2, "An orange button stays down for a few seconds, ticking. Hurry through!")
    gate_wall(L, 6, 15, 12, 2, 4, 9, 'gate 1', 1)
    p.run(18)                                             # z12-29
    L.check(10, 15)
    L.mk('timed', 7, 16, 82)                              # 8 seconds, signal 2: a long run
    gate_wall(L, 6, 15, 30, 2, 4, 9, 'gate 2', 2)
    L.sign(13, 17, "This one's far from its door. Carry the package with you and run!")
    p.run(2); p.gap(2); p.run(3); p.gap(2); p.run(3)      # z30-41 (gaps on the way)
    p.run(6)                                              # z42-47
    L.check(10, 44)
    L.sign(7, 45, "Purple buttons flip a door each time they're pressed: this one opens one door and shuts the other.")
    # a little room between two doors that take turns
    L.mk('toggle', 13, 46, 3)
    gate_wall(L, 6, 15, 48, 2, 4, 9, 'door a', 3)
    p.run(8)                                              # z48-55
    L.mk('toggle', 13, 53, 3)
    gate_wall(L, 6, 15, 56, 2, 4, 9, 'door b', "!signal(3)")
    p.run(12)                                             # z56-67
    L.check(10, 59)
    L.plat(17, 52, 20, 56, 2); L.wall(16, 2, 52, 16, 5, 56); L.star(18, 54)   # behind the room: round the side
    L.sign(7, 60, "A relay! Each button opens the next door for just a moment.")
    L.mk('timed', 14, 62, 55)                             # 5 seconds, signal 5
    gate_wall(L, 6, 15, 66, 2, 4, 9, 'relay 1', 5)
    p.gap(2); p.run(6)                                    # z70-75
    L.mk('timed', 7, 72, 46)                              # 4 seconds, signal 6
    p.run(2)                                              # z76-77
    gate_wall(L, 6, 15, 76, 2, 4, 9, 'relay 2', 6)
    p.up(1); p.run(3); p.up(1); p.run(3)                  # z78-83 up to 4
    L.mk('timed', 14, 82, 37)                             # 3 seconds, signal 7
    p.run(2)                                              # z84-85
    gate_wall(L, 6, 15, 84, 4, 4, 9, 'relay 3', 7)
    p.run(14)                                             # z86-99
    L.check(10, 87)
    L.mk('timed', 7, 89, 48)                              # 4 seconds, signal 8: a star room
    L.plat(16, 89, 21, 97, 4)
    L.wall(16, 4, 91, 21, 7, 91); L.wall(21, 4, 91, 21, 7, 97); L.wall(16, 4, 97, 21, 7, 97); L.wall(16, 4, 91, 16, 7, 97)
    L.clear(17, 4, 91, 19, 7, 91); door(L, 'star door', 17, 4, 91, 8)
    L.star(19, 94)
    L.mailbox(10, 97)
    L.star(10, 92, dy=2.4)                                # high over the path
    return L


def sea(L, top=1):
    """water over the whole floor of the level, its surface at `top`: miss a jump and you're wet
    (a sea at the islands' own height lets shells slide from sand onto water and back)"""
    L.fill(0, 0, 0, L.w - 1, top - 2, L.d - 1, TILE['sand'])
    L.fill(0, top - 1, 0, L.w - 1, top - 1, L.d - 1, TILE['water'])

def onoff(L, name, cond):
    g = L.extra(name)
    L.init(f"onOffMap('{name}', () => {cond})")
    return g

RED, BLUE, WOOD = TILE['red'], TILE['blue'], TILE['wood']


def level9():
    L = Level(9, 'flip flop', 22, 12, 96, 'beach')
    sea(L)
    red, blue = onoff(L, 'red', 'signal(1)'), onoff(L, 'blue', '!signal(1)')
    L.plat(5, 0, 14, 9, 2)                                # A
    L.hero(9, 1); L.pad(11, 3); L.mk('toggle', 13, 7, 1)
    L.sign(6, 2, "Purple buttons flip the red and blue blocks. See-through blocks aren't really there!")
    red.fill(9, 1, 10, 11, 1, 17, RED)                    # A -> B (red)
    L.plat(5, 18, 14, 25, 2)                              # B
    L.check(7, 20); L.mk('toggle', 12, 23, 1)
    blue.fill(9, 1, 26, 11, 1, 33, BLUE)                  # B -> C (blue)
    red.fill(15, 1, 22, 16, 1, 24, RED)                   # B -> the star island (red)
    L.plat(17, 21, 20, 25, 2); L.star(18, 23)
    L.plat(5, 34, 14, 41, 2)                              # C
    L.check(7, 36); L.mk('toggle', 12, 39, 1)
    for z0 in (43, 46): red.fill(9, 1, z0, 11, 1, z0 + 1, RED)
    L.plat(9, 48, 11, 49, 2); L.mk('toggle', 11, 48, 1)   # an islet halfway
    L.star(13, 50, dy=1.5, y=2)                           # out over the water by the islet
    for z0 in (51, 54): blue.fill(9, 1, z0, 11, 1, z0 + 1, BLUE)
    L.plat(5, 57, 14, 66, 2)                              # D
    L.check(7, 59); L.mk('toggle', 12, 64, 1)
    L.sign(6, 62, "Stand somewhere solid before you flip!")
    red.fill(9, 1, 67, 11, 1, 74, RED)                    # D -> E (red)
    L.plat(5, 75, 14, 81, 2)                              # E
    L.mk('toggle', 7, 77, 1)
    blue.fill(9, 2, 82, 11, 2, 83, BLUE); blue.fill(9, 2, 84, 11, 3, 85, BLUE); blue.fill(9, 2, 86, 11, 4, 87, BLUE)   # blue steps up
    L.plat(7, 88, 13, 94, 5)                              # F
    L.mailbox(10, 92)
    L.star(12, 93, dy=2.4)
    L.mk('tree', 6, 4); L.mk('tree', 13, 37)
    return L


def level10():
    L = Level(10, 'shell beach', 24, 12, 92, 'beach')
    sea(L, top=2)                                         # flush with the sand: shells slide right over
    br1, br2 = onoff(L, 'bridge 1', 'signal(1)'), onoff(L, 'bridge 2', 'signal(2)')
    L.plat(4, 0, 15, 11, 2)                               # A
    L.hero(9, 1); L.pad(11, 3); L.mk('turtle', 6, 8, 0.25)
    L.sign(6, 2, "Grab a turtle and it hides in its shell. Throw it: the shell slides, bounces off walls and even skims over water!")
    L.sign(13, 9, "A blue button over there... a sliding shell can press it.")
    br1.fill(9, 2, 12, 11, 2, 19, WOOD)                   # (water z12-19; the bridge sits a step up)
    L.star(5, 15, y=2)                                    # low over the water: a shell can get it
    L.plat(4, 20, 15, 29, 2)                              # B
    L.mk('stay', 10, 22, 1)
    L.check(6, 24)
    L.plat(9, 30, 11, 37, 2)                              # a narrow sand bar...
    L.mk('turtle', 10, 33, 0)                             # ...with a turtle on it
    L.plat(4, 38, 15, 47, 2)                              # C
    L.check(6, 40); L.mk('turtle', 13, 44, 0.75)
    L.sign(7, 42, "Knock turtles out with a shell. They come back a little later!")
    # a long water lane between walls: the shell skims down it to the far button
    L.wall(7, 2, 48, 7, 3, 61); L.wall(13, 2, 48, 13, 3, 61)
    br2.fill(8, 2, 48, 12, 2, 61, WOOD)
    L.plat(4, 62, 15, 71, 2)                              # D
    L.mk('stay', 10, 63, 2)
    L.check(6, 66)
    L.star(10, 55, dy=2.0, y=2)                           # high over the lane
    L.plat(17, 64, 19, 70, 2); L.mk('turtle', 18, 69, 0.5); L.star(18, 66)   # a turtle guards a star
    L.plat(4, 74, 15, 86, 2)                              # E, across a 2-wide channel
    L.mailbox(10, 84)
    L.mk('tree', 5, 5); L.mk('tree', 14, 26); L.mk('tree', 5, 80)
    return L


def level11():
    L = Level(11, 'bombs away', 22, 14, 92, 'beach')
    sea(L)
    CR = TILE['cracked']
    L.plat(5, 0, 14, 13, 6)                               # A, up high
    L.hero(9, 1); L.pad(11, 3); L.mk('bomb', 7, 9, 0.25)
    L.sign(6, 2, "Pick up a bomb to light it, then throw it! Blasts break cracked blocks... and packages, so keep yours clear.")
    L.fill(5, 6, 14, 14, 8, 14, CR)                       # a cracked wall
    L.plat(5, 14, 14, 25, 6)                              # B
    L.check(7, 16); L.mk('bomb', 12, 18, 0.75)
    L.wall(5, 5, 26, 14, 11, 33)                          # a building too high to pass (the tunnel runs under it)...
    L.fill(8, 5, 21, 10, 5, 23, CR)                       # ...but the floor here is cracked
    L.sign(13, 19, "No way over that wall. Maybe there's a way under?")
    L.clear(5, 2, 20, 14, 4, 33)                          # the tunnel underneath, floor at 2
    L.plat(5, 20, 14, 33, 2)
    L.wall(5, 2, 20, 5, 4, 33); L.wall(14, 2, 20, 14, 4, 33)
    L.plat(1, 27, 3, 31, 2); L.clear(5, 2, 28, 5, 4, 30); L.star(2, 29)   # a side room in the tunnel
    L.plat(5, 34, 14, 45, 2)                              # C, out in the open
    L.check(7, 36); L.mk('bomb', 12, 38, 0.75)
    L.mk('stay', 9, 43, 1); L.fill(8, 2, 42, 10, 4, 44, CR); L.clear(9, 2, 43, 9, 3, 43)   # a button in a cracked cage
    L.sign(7, 40, "That button's caged. Blow the cage open, then press it.")
    gate_wall(L, 5, 14, 46, 2, 4, 8, 'gate 1', 1)
    L.plat(5, 46, 14, 59, 2)                              # D
    L.check(7, 49); L.mk('bomb', 7, 51, 0.25)
    L.fill(5, 2, 60, 14, 4, 60, CR)                       # two cracked walls, one after the other
    L.plat(5, 60, 14, 66, 2)
    L.mk('bomb', 12, 63, 0.75)
    L.fill(5, 2, 67, 14, 4, 67, CR)
    L.plat(5, 67, 14, 80, 2)                              # E
    L.mailbox(9, 78)
    L.plat(16, 70, 19, 74, 2); L.fill(15, 2, 70, 15, 4, 74, CR); L.star(17, 72)   # a cracked shed
    L.star(9, 9, dy=2.4)                                  # high over the start
    return L


def level12():
    L = Level(12, 'rotor coast', 27, 14, 104, 'beach')
    sea(L)
    br = onoff(L, 'bridge', 'signal(1)')
    L.plat(4, 0, 15, 11, 2)                               # A
    L.hero(9, 1); L.pad(11, 3); L.mk('heli', 7, 8, 0.25)
    L.sign(6, 2, "A helicopter! Spin to grab it, then hold O past the top of a jump to hover as long as you like.")
    L.sign(13, 9, "Can't hover with the package... jump and throw it over to the island first!")
    L.plat(8, 17, 12, 21, 3); L.check(10, 19)             # islets 5 out and a step up: throw, hover, repeat
    L.plat(8, 27, 12, 31, 4); L.check(10, 29)
    L.star(20, 24, dy=1.0, y=3)                           # far out over the sea
    L.plat(4, 37, 15, 46, 5)                              # B
    L.check(6, 39); L.mk('heli', 12, 43, 0.75)
    # the bay: the button's on an island far out; it brings up a bridge for the package
    br.fill(9, 4, 47, 11, 4, 58, WOOD)
    L.plat(22, 50, 25, 54, 5); L.mk('stay', 23, 52, 1)
    L.sign(13, 44, "Hover out to the button on that far island to bring up the bridge.")
    L.plat(4, 59, 15, 70, 5)                              # C
    L.check(6, 61); L.mk('heli', 12, 67, 0.75)
    L.plat(17, 62, 18, 63, 8); L.star(17, 62)             # a perch 3 up: jump, then hover onto it
    # the package's way: a path on the left, stepping up; the fast way: hover pillar to pillar
    L.plat(1, 68, 3, 76, 5); L.plat(1, 77, 3, 82, 6); L.plat(1, 83, 3, 88, 7); L.plat(1, 89, 3, 94, 8)
    L.plat(9, 75, 11, 77, 6); L.plat(9, 82, 11, 84, 7); L.plat(9, 89, 11, 91, 8)
    L.star(10, 83, dy=2.0)
    L.plat(4, 95, 15, 101, 8)                             # D: the mailbox, up on the cliff
    L.mailbox(10, 99)
    return L


def level13():
    L = Level(13, 'cliff climber', 22, 22, 64, 'snow')
    p = Path(L, 5, 14, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(9, 1); L.pad(11, 3)
    L.wall(5, 2, 9, 7, 4, 9); gecko(L, 6, 2.3, 9)          # a low wall with a gecko on it
    L.sign(9, 4, "A gecko! Hold one and walk into a wall to climb it. Push away to climb down, or jump to let go.")
    L.plat(16, 4, 17, 5, 8); L.star(16, 4)                # an ice pillar: climb it
    L.plat(5, 12, 14, 25, 8)                              # cliff 1, 6 up
    L.clear(9, 2, 12, 11, 7, 14); lift(L, 'lift 1', 9, 12, 2, 8, when='signal(1)')
    L.mk('stay', 12, 17, 1)
    L.sign(7, 16, "That button starts the lift. Now go back down for the package!")
    L.check(7, 20)
    L.plat(5, 26, 14, 39, 14)                             # cliff 2, 6 more
    L.clear(9, 8, 26, 11, 13, 28); lift(L, 'lift 2', 9, 26, 8, 14, when='signal(2)')
    gecko(L, 6, 8.3, 26)
    gecko(L, 12, 11, 26)                                  # one patrols higher up: dodge it
    L.markers.append({"v": 5, "pos": [5.6, 11.5, 25.4], "yaw": 0})   # up the cliff face, at its left end: climb over to it
    L.mk('stay', 12, 31, 2)
    L.check(7, 33)
    L.plat(9, 40, 11, 41, 14)                             # stepping stones
    L.plat(8, 44, 12, 47, 14)
    L.plat(5, 50, 14, 59, 14)
    L.mailbox(9, 57)
    L.plat(16, 55, 17, 56, 20); L.star(16, 55)            # a spire behind the mailbox: climb it
    return L


def level14():
    L = Level(14, 'spring peaks', 22, 26, 64, 'snow')
    p = Path(L, 5, 14, 0, 2)
    p.run(14)                                             # z0-13
    L.hero(9, 1); L.pad(11, 3); L.mk('spring', 12, 9)
    L.sign(6, 2, "Springs! Land on one to fly high. Set it down by the cliff, then bring the package and bounce!")
    L.star(7, 8, dy=7.0)                                  # way up over the start
    L.plat(5, 14, 14, 29, 10)                             # cliff 1, 8 up
    L.check(7, 17); L.mk('spring', 12, 24)
    L.sign(7, 26, "Bounce across the gap: a spring's high jump goes far too.")
    L.plat(16, 32, 17, 33, 14); L.star(16, 32)            # a spire in the chasm: bounce onto it
    L.plat(5, 36, 14, 47, 10)                             # across a 6-wide chasm (z30-35)
    L.check(7, 39); L.mk('spring', 12, 44)
    L.markers.append({"v": 5, "pos": [2.5, 15, 47.0], "yaw": 0})   # up the cliff face, off to the side
    L.plat(5, 48, 14, 59, 17)                             # cliff 2, 7 up
    L.mailbox(9, 57)
    return L


def level15():
    L = Level(15, 'gem caves', 24, 16, 76, 'snow')
    p = Path(L, 2, 21, 0, 2)
    p.run(14)                                             # z0-13 a wide cave
    L.hero(11, 1); L.pad(13, 3)
    L.sign(9, 2, "Gems come in sets of five. Find all five of a colour and something opens!")
    L.plat(2, 9, 4, 13, 4); L.gem(3, 11, 0)               # green: on ledges and in corners
    L.plat(19, 8, 21, 13, 4); L.gem(20, 10, 0)
    L.gem(2, 1, 0); L.gem(21, 1, 0)
    L.plat(16, 2, 18, 4, 5); L.gem(17, 3, 0); L.mk('box', 14, 6)   # 3 up: the box
    gate_wall(L, 2, 21, 14, 2, 4, 10, 'green door', 0)
    L.wall(2, 6, 14, 21, 7, 14)
    p.run(14)                                             # z14-27
    L.check(11, 16)
    L.plat(1, 18, 1, 26, 2)                               # (narrow side strips)
    p.go(9, 13); p.gap(2); p.run(3); p.gap(2); p.run(3)   # z28-37 stones over a pit, blue gems off to the sides
    L.plat(4, 31, 5, 32, 2); L.gem(4, 31, 1)              # side stones
    L.plat(17, 31, 18, 32, 2); L.gem(17, 31, 1)
    L.gem(11, 29, 1, dy=1.8, y=2)                         # over the pit
    p.go(2, 21); p.run(10)                                # z38-47
    L.check(11, 40)
    L.plat(2, 42, 4, 46, 4); L.gem(3, 44, 1)
    L.mk('spring', 16, 40); L.gem(19, 45, 1, dy=6.0)      # way up: bounce
    gate_wall(L, 2, 21, 48, 2, 4, 10, 'blue door', 1)
    L.wall(2, 6, 48, 21, 7, 48)
    p.run(16)                                             # z48-63
    L.check(11, 50)
    for i, (x, z, dy) in enumerate(((3, 52, 0), (20, 53, 0), (3, 60, 0), (20, 61, 2.0), (11, 58, 2.4))):
        L.gem(x, z, 2, dy=dy)                             # pink: around the last cave
    L.plat(16, 64, 21, 70, 2); L.wall(16, 2, 64, 21, 5, 64); L.wall(21, 2, 64, 21, 5, 70); L.wall(16, 2, 70, 21, 5, 70)
    L.wall(16, 2, 64, 16, 5, 70); L.clear(17, 2, 64, 19, 5, 64); door(L, 'pink door', 17, 2, 64, 2)
    L.star(19, 67)
    L.star(3, 25)                                         # down a side strip
    L.star(11, 46, dy=2.4)
    p.go(5, 14); p.run(8)                                 # z64-71
    L.mailbox(9, 69)
    return L


def level16():
    L = Level(16, 'the long throw', 24, 16, 80, 'snow')
    p = Path(L, 5, 14, 0, 2)
    p.run(14)                                             # z0-13
    L.hero(9, 1); L.pad(11, 3)
    L.sign(6, 2, "Sometimes the package has to fly! Jump and throw at the top of your jump to toss it higher and farther.")
    L.wall(5, 2, 14, 14, 4, 14)                           # a wall 3 high: throw the package over it
    L.sign(12, 11, "Throw it over the wall, then take the long way round on the right.")
    L.plat(15, 8, 17, 9, 2)                               # the long way: out to the right...
    L.plat(18, 6, 20, 13, 3); L.plat(18, 16, 20, 24, 5)   # ...over a 2-gap and up 2 (spin!), and back in
    p.run(12)                                             # z14-25
    L.check(9, 18)
    L.star(9, 14, dy=0.6, y=5)                            # just over the wall: a thrown package can grab it!
    L.sign(7, 24, "A gap and a step up: too much while you carry something. Throw first, then spin-jump!")
    p.gap(2); p.up(2); p.run(8)                           # z28-35 top 4
    L.check(9, 30)
    L.plat(17, 30, 19, 32, 6); L.star(18, 31, dy=1.0)
    p.gap(2); p.up(2); p.run(10)                          # z38-47 top 6
    L.check(9, 41)
    L.mk('spring', 7, 45)
    # the mailbox sits in a fenced yard: throw the package in, then bounce over the fence
    L.plat(5, 48, 14, 59, 6)
    L.wall(5, 6, 49, 14, 8, 49); L.wall(5, 6, 49, 5, 8, 59); L.wall(14, 6, 49, 14, 8, 59); L.wall(5, 6, 59, 14, 8, 59)
    L.mailbox(9, 53)
    L.sign(12, 46, "The mailbox is fenced in! Throw the package over the fence... and find your own way in.")
    L.plat(16, 53, 18, 57, 6); L.star(17, 55)             # beside the yard
    return L


LAVA = TILE['lava']

def level17():
    L = Level(17, 'clockwork keep', 24, 18, 100, 'castle')
    p = Path(L, 6, 15, 0, 2)
    br = onoff(L, 'bridge', 'signal(1)')
    red, blue = onoff(L, 'red', 'signal(3)'), onoff(L, 'blue', '!signal(3)')
    p.run(14)                                             # z0-13
    L.hero(10, 1); L.pad(12, 3); L.mk('timed', 14, 10, 61)   # 6 seconds, signal 1
    L.sign(7, 2, "Welcome to the keep! That orange button makes a bridge over the lava... for six seconds.")
    z0, z1 = p.run(8)                                     # z14-21: a lava moat
    L.pool(6, 14, 15, 21, 2, LAVA)
    br.fill(9, 1, 14, 11, 2, 21, TILE['metal'])           # (the bridge sits a step up over the lava)
    p.run(8)                                              # z22-29
    L.check(10, 24)
    L.star(4, 17, dy=1.0, y=2)                            # over the lava beside the bridge
    # an oscillating lift up the curtain wall
    lift(L, 'lift', 9, 30, 2, 8)
    p.gap(3); p.up(6); p.run(10)                          # z33-42 top 8: the rampart
    L.check(10, 35)
    L.mk('toggle', 14, 40, 3)
    L.sign(7, 37, "Red and blue again: flip them to cross.")
    red.fill(9, 6, 43, 11, 7, 48, RED)                    # (solid columns over the lava courtyard)
    L.plat(9, 49, 11, 52, 8)                              # a tower top halfway, with a toggle
    L.mk('toggle', 11, 51, 3)
    blue.fill(9, 6, 53, 11, 7, 58, BLUE)
    L.plat(0, 43, 23, 58, 1, LAVA, under=TILE['metal'])   # the courtyard below is lava
    L.plat(6, 59, 15, 66, 8)                              # far rampart
    L.check(10, 61)
    L.plat(18, 50, 19, 51, 8); L.star(18, 50)             # a lone tower: red on, then hop over
    red.fill(14, 6, 50, 17, 7, 51, RED)
    # the relay: each orange button opens the next door for a moment
    L.mk('timed', 14, 64, 54)                             # 5 s, signal 4
    gate_wall(L, 6, 15, 67, 8, 4, 9, 'relay 1', 4)
    L.plat(6, 67, 15, 74, 8)
    L.mk('timed', 7, 72, 45)                              # 4 s, signal 5
    gate_wall(L, 6, 15, 75, 8, 4, 9, 'relay 2', 5)
    L.plat(6, 75, 15, 80, 8)
    p.z = 81; p.top = 8; p.run(2)
    p.stairs(3, rows=2, d=-2)                             # down to the throne room: 6, 4, 2
    p.run(10)                                             # z89-98
    L.mailbox(10, 96)
    L.star(10, 91, dy=2.4)
    return L


def level18():
    L = Level(18, 'shell shock', 26, 12, 96, 'castle')
    L.fill(0, 0, 0, L.w - 1, 0, L.d - 1, TILE['metal']); L.fill(0, 1, 0, L.w - 1, 1, L.d - 1, LAVA)   # lava flush with the floors
    br1, br2, br3 = onoff(L, 'bridge 1', 'signal(1)'), onoff(L, 'bridge 2', 'signal(2)'), onoff(L, 'bridge 3', 'signal(3)')
    L.plat(5, 0, 16, 11, 2)                               # A
    L.hero(10, 1); L.pad(12, 3); L.mk('turtle', 7, 8, 0.25)
    L.sign(7, 2, "Shells skim over lava too! Slide one across to the button on the other side.")
    br1.fill(9, 2, 12, 11, 2, 19, TILE['metal'])
    L.plat(5, 20, 16, 29, 2); L.mk('stay', 10, 21, 1)     # B
    L.check(7, 24); L.mk('turtle', 14, 26, 0.75)
    L.star(5, 16, y=2)                                    # low over the lava: a shell gets it
    L.sign(13, 23, "This button only holds for a few seconds. Throw the shell, grab the package, run!")
    br2.fill(9, 2, 30, 11, 2, 37, TILE['metal'])
    L.plat(5, 38, 16, 47, 2); L.mk('timed', 10, 39, 102)  # C: a 10 s button across the lava
    L.check(7, 42)
    L.plat(9, 48, 11, 55, 2); L.mk('turtle', 10, 51, 0)   # a narrow causeway with a turtle on it
    L.plat(5, 56, 16, 65, 2)                              # D
    L.check(7, 58); L.mk('turtle', 14, 63, 0.75)
    L.wall(7, 2, 66, 7, 3, 79); L.wall(13, 2, 66, 13, 3, 79)   # a walled lava lane
    br3.fill(8, 2, 66, 12, 2, 79, TILE['metal'])
    L.plat(5, 80, 16, 92, 2); L.mk('stay', 10, 81, 3)     # E
    L.mailbox(10, 90)
    L.plat(19, 60, 22, 64, 2); L.mk('turtle', 21, 62, 0); L.star(20, 62)   # an islet: shell over, then jump
    L.plat(17, 61, 17, 62, 2)
    L.star(10, 72, dy=2.0)                                # high over the lane
    return L


def level19():
    L = Level(19, 'demolition', 24, 20, 100, 'castle')
    CR = TILE['cracked']
    p = Path(L, 6, 15, 0, 8)
    p.run(14)                                             # z0-13 top 8
    L.hero(10, 1); L.pad(12, 3); L.mk('bomb', 8, 9, 0.25)
    L.sign(7, 2, "Time to knock some walls down. Bombs, rockets, and a spring for the way back up.")
    L.fill(6, 8, 14, 15, 10, 14, CR)
    p.run(12)                                             # z14-25
    L.check(10, 17); L.mk('bomb', 13, 21, 0.75)
    L.fill(9, 7, 22, 11, 7, 24, CR)                       # a cracked floor: drop through
    L.clear(6, 2, 18, 15, 6, 40); L.plat(6, 18, 15, 40, 2)   # the cellar below (top 2)
    L.wall(5, 2, 18, 5, 13, 40); L.wall(16, 2, 18, 16, 13, 40)   # its walls rise above the roof...
    L.wall(4, 8, 26, 17, 13, 26)                          # ...and a wall you can't get over or around
    L.fill(6, 7, 26, 15, 7, 40, TILE['metal'])            # (its roof)
    L.mk('spring', 9, 33, y=2)                            # (in the cellar: below its roof)
    L.markers.append({"v": 12, "pos": [13.5, 2, 30.5], "yaw": len(__import__('gen_world').SIGNS)}); __import__('gen_world').SIGNS.append("Down in the cellar. A spring! Bounce back up through the open roof ahead.")
    L.clear(8, 7, 37, 12, 7, 40)                          # a hole in the roof at the far end
    L.plat(1, 30, 3, 34, 2); L.clear(5, 2, 31, 5, 4, 33); L.star(2, 32)   # a side room
    p.z = 41; p.top = 8; p.run(10)                        # z41-50 back up top
    L.check(10, 43)
    # rocket alley: launchers across, a cracked wall to blow with a caught rocket
    for z in (54, 60):
        L.plat(1, z - 1, 4, z + 1, 8); L.mk('launcher', 2, z, 0.25)
    L.wall(16, 8, 51, 17, 10, 64)
    p.run(14)                                             # z51-64
    L.fill(6, 8, 65, 15, 10, 65, CR)
    p.run(4)                                              # z65-68
    L.check(10, 67)
    p.run(10)                                             # z69-78
    L.mk('bomb', 8, 72, 0.25); L.mk('bomb', 13, 72, 0.75)
    L.fill(6, 8, 79, 15, 10, 79, CR); L.fill(6, 8, 81, 15, 10, 81, CR)   # two walls, back to back
    p.run(14)                                             # z79-92
    L.mailbox(10, 90)
    L.plat(18, 84, 21, 88, 8); L.fill(17, 8, 84, 17, 10, 88, CR); L.star(19, 86)   # a cracked vault
    L.star(10, 47, dy=2.4)
    return L


def level20():
    L = Level(20, 'the last mile', 24, 26, 120, 'castle', ending='normal')
    p = Path(L, 6, 15, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(10, 1); L.pad(12, 3); L.mk('chicken', 8, 8)
    L.sign(7, 2, "The last mile! Everything you've learned, one last time. Good luck, Zoe!")
    p.gap(5); p.up(1); p.run(8)                           # z17-24: a chicken gap (throw the package)
    L.check(10, 20); L.mk('key', 8, 22)
    gate_wall(L, 6, 15, 25, 3, 4, 9, 'gate 1', 1)
    L.clear(13, 3, 25, 13, 3, 25); L.mk('lock', 13, 25, 1, y=3)
    p.run(10)                                             # z25-34
    L.check(10, 28); L.mk('box', 8, 31)
    L.plat(16, 29, 18, 33, 6); L.mk('stay', 17, 31, 2)    # a ledge 3 up: the box
    gate_wall(L, 6, 15, 35, 3, 4, 9, 'gate 2', 2)
    p.run(8)                                              # z35-42
    L.check(10, 37)
    L.plat(6, 43, 15, 56, 9)                              # a cliff 6 up: gecko, button, lift
    L.clear(9, 3, 43, 11, 8, 45); lift(L, 'lift', 9, 43, 3, 9, when='signal(3)')
    L.wall(6, 3, 40, 7, 5, 40); gecko(L, 6, 3.3, 40)
    L.mk('stay', 13, 48, 3)
    L.check(8, 51); L.mk('spring', 13, 53)
    L.plat(6, 57, 15, 72, 17)                             # a cliff 8 up: the spring
    L.check(8, 60)
    L.sign(13, 58, "Nearly there!")
    p.z = 73; p.top = 17
    p.gap(2); p.up(2); p.run(8)                           # z75-82 top 19: throw, then spin-jump
    L.check(10, 77)
    L.plat(6, 83, 15, 96, 19)
    L.wall(6, 19, 84, 15, 21, 84); L.wall(6, 19, 84, 6, 21, 96); L.wall(15, 19, 84, 15, 21, 96); L.wall(6, 19, 96, 15, 21, 96)
    L.mk('spring', 13, 82)
    L.mailbox(10, 90)                                     # the last mailbox, fenced in
    L.star(3, 20, dy=1.0, y=3)                            # out by the chicken gap
    L.plat(18, 62, 19, 63, 21); L.star(18, 62)            # a spire beside the spring cliff
    L.plat(8, 98, 12, 101, 19)
    L.star(10, 100)                                       # behind the last yard
    return L


def regular():
    return [level1(), level2(), level3(), level4(), level5(), level6(), level7(), level8(),
            level9(), level10(), level11(), level12(), level13(), level14(), level15(), level16(),
            level17(), level18(), level19(), level20()]
