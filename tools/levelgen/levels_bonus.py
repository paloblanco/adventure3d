# The 9 bonus levels (star-gated, optional, execution-heavy: high jumps allowed) and the final level.
from gen_world import Level, TILE
from path import Path
from levels_regular import door, lift, gecko, gate_wall, onoff, sea, RED, BLUE, WOOD, LAVA

GOLD, CHECK, METAL, CR = TILE['gold'], TILE['checker'], TILE['metal'], TILE['cracked']


def pillars(L, x, z0, n, gap, top, rise=0, size=1):
    """n square pillars (size x size) in a row along +z, `gap` apart, each `rise` higher; returns the row after"""
    z = z0
    for i in range(n):
        L.plat(x, z, x + size - 1, z + size - 1, top + i * rise)
        z += size + gap
    return z


def bonus1():
    L = Level(21, 'sky steps', 22, 22, 84, 'gold', bonus=5)
    p = Path(L, 7, 13, 0, 2)
    p.run(10)                                             # z0-9
    L.hero(10, 1); L.pad(12, 3)
    L.sign(8, 2, "Bonus level! Spin, then jump right away for a high jump: it clears three blocks.")
    z = pillars(L, 10, 12, 5, 2, 2, rise=0, size=1)       # 1x1 pillars, 2 apart: hop them with the package
    L.plat(8, z, 12, z + 5, 2); L.check(10, z + 2)        # z27-32
    L.star(14, 18, dy=1.0, y=2)                           # beside the pillars: a spin-jump detour
    z += 6
    L.plat(8, z, 12, z + 4, 5); z += 5                    # a 3-high cliff: throw the package up, then high jump
    L.plat(8, z, 12, z + 4, 8); z += 5                    # and another
    L.check(10, z - 2)
    L.plat(16, z - 6, 16, z - 6, 11); L.star(16, z - 6)   # a lone spire 3 up: high jump from a pillar
    L.plat(15, z - 5, 15, z - 5, 8)
    z += 4                                                # a 4-gap: throw the package, spin-jump after it
    L.plat(8, z, 12, z + 5, 8); L.check(10, z + 2); z += 6
    z = pillars(L, 10, z + 2, 4, 2, 8, rise=1, size=1)    # rising pillars (carry, no spin: 1 up, 2 apart)
    L.plat(8, z, 12, z + 6, 12)
    L.mailbox(10, z + 4)
    L.star(10, z - 6, dy=3.0, y=12)                       # high over the rising pillars
    return L


def bonus2():
    L = Level(22, 'chicken dash', 24, 16, 96, 'castle', bonus=12)
    L.fill(0, 0, 0, L.w - 1, 0, L.d - 1, LAVA)            # a lava sea
    L.plat(6, 0, 15, 9, 2)
    L.hero(10, 1); L.pad(12, 3); L.mk('chicken', 8, 6)
    L.sign(8, 2, "Glide from pad to pad over the lava. Throw the package ahead of you each time!")
    z, top = 15, 3
    for i in range(5):                                    # little pads: 5 apart, a step up each, a chicken on each
        L.plat(9, z, 12, z + 4, top)
        L.mk('chicken', 9, z + 1, 0)                        # (pacing the left edge: keep right)
        if i % 2: L.check(11, z + 1)
        z += 10; top += 1
    L.plat(6, z, 15, z + 8, top)                          # the far shore
    L.mailbox(10, z + 6)
    L.star(18, 33, dy=1.5, y=5)                           # out wide: a long glide
    L.star(4, 51, dy=2.0, y=6)
    L.star(10, z - 4, dy=3.0, y=top)                      # high over the last gap: double jump
    return L


def bonus3():
    L = Level(23, 'hot potato', 24, 12, 92, 'town', bonus=20)
    p = Path(L, 6, 15, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(10, 1); L.pad(8, 3); L.mk('bomb', 13, 10, 0.75)
    L.sign(7, 2, "Bombs light when you grab them, and you only get four seconds. The walls are far away... run!")
    L.wall(6, 2, 12, 13, 4, 12)                           # a wall with a gap on the right...
    p.run(4)                                              # z12-15
    L.wall(6, 2, 16, 10, 4, 16); L.wall(13, 2, 16, 15, 4, 16)  # ...and one with a gap just right of middle
    p.run(3)                                              # z16-18
    L.fill(6, 2, 19, 15, 4, 19, CR)                       # the cracked wall, at the end of the zigzag
    p.run(11)                                             # z19-29
    L.check(10, 22); L.mk('bomb', 13, 26, 0.75)
    L.plat(15, 29, 19, 33, 2); L.fill(16, 2, 30, 18, 3, 32, CR); L.clear(17, 2, 31, 17, 3, 31); L.fill(16, 4, 30, 18, 4, 32, CR)   # a button in a cracked cage
    L.mk('stay', 17, 31, 1, y=2)
    gate_wall(L, 6, 15, 34, 2, 4, 9, 'gate 1', 1)
    p.run(10)                                             # z30-39
    p.run(12)                                             # z40-51
    L.check(10, 42); L.mk('bomb', 13, 44, 0.75)
    L.fill(6, 2, 52, 15, 4, 52, CR); L.fill(6, 2, 56, 15, 4, 56, CR)   # two walls: one bomb, used twice
    p.run(12)                                             # z52-63
    L.check(10, 58)
    p.run(10)                                             # z64-73
    L.mailbox(10, 71)
    L.plat(18, 40, 21, 44, 2); L.fill(17, 2, 40, 17, 4, 44, CR); L.star(19, 42)
    L.star(10, 54, dy=2.2)
    L.plat(1, 64, 3, 67, 5); L.star(2, 65)                # 3 up: high jump
    return L


def bonus4():
    L = Level(24, 'rocket rider', 24, 12, 96, 'town', bonus=28)
    p = Path(L, 6, 15, 0, 2)
    p.run(10)                                             # z0-9
    L.hero(10, 1); L.pad(12, 3)
    L.sign(7, 2, "Holding a rocket makes you fast: fast enough to jump a five-block gap!")
    for z in (12, 16, 20, 24, 28):                        # a crossfire alley
        L.plat(2, z - 1, 4, z + 1, 2); L.mk('launcher', 3, z, 0.25)
    L.wall(16, 2, 10, 17, 4, 32)
    p.run(23)                                             # z10-32
    L.check(10, 11)
    L.fill(6, 2, 33, 15, 4, 33, CR)
    p.run(6)                                              # z33-38
    L.check(10, 36)
    p.run(4)                                              # z39-42
    L.mk('launcher', 10, 40, 0.5)                         # fires back at you down the next stretch
    p.gap(5); p.up(-1); p.run(10)                         # z48-57, a step down: a 5-gap for a rocket-speed jump
    L.check(10, 51)
    L.sign(8, 50, "Grab a rocket from the launcher behind you and leap!")
    L.plat(2, 59, 4, 61, 1); L.mk('launcher', 3, 60, 0.25)
    p.run(6)                                              # z58-63
    L.fill(6, 2, 64, 15, 4, 64, CR)
    p.run(14)                                             # z64-77
    L.mailbox(10, 75)
    L.star(10, 45, dy=1.0, y=2)                           # over the gap
    L.plat(18, 66, 20, 70, 2); L.fill(17, 2, 66, 17, 4, 70, CR); L.star(19, 68)
    L.star(2, 15)                                         # by a launcher
    return L


def bonus5():
    L = Level(25, 'shell slalom', 22, 12, 92, 'beach', bonus=36)
    sea(L, top=2)
    b1, b2, b3 = onoff(L, 'bridge 1', 'signal(1)'), onoff(L, 'bridge 2', 'signal(2)'), onoff(L, 'bridge 3', 'signal(3)')
    SAND = TILE['sand']
    L.plat(5, 0, 16, 11, 2)
    L.hero(10, 1); L.pad(12, 3); L.mk('turtle', 7, 8, 0.25)
    L.sign(7, 2, "Bank shots! Shells bounce off walls. That button's hiding behind a rock: throw at an angle.")
    # a walled water channel with a rock in the middle; the button sits right behind it
    L.wall(4, 2, 12, 4, 3, 29); L.wall(17, 2, 12, 17, 3, 29)
    L.wall(9, 2, 18, 11, 3, 20)                           # the rock
    L.fill(10, 1, 23, 11, 1, 24, SAND); L.mk('stay', 10, 23, 1)   # (a little sand patch for the button)
    b1.fill(13, 2, 12, 15, 2, 29, WOOD)                   # the bridge runs down the side
    L.plat(5, 30, 16, 39, 2)
    L.check(7, 32); L.mk('turtle', 14, 36, 0.75)
    L.wall(4, 2, 40, 4, 3, 57); L.wall(17, 2, 40, 17, 3, 57)
    L.wall(10, 2, 46, 12, 3, 48)                          # this time, bank off the left wall
    L.fill(10, 1, 51, 11, 1, 52, SAND); L.mk('stay', 10, 51, 2)
    b2.fill(6, 2, 40, 8, 2, 57, WOOD)
    L.plat(5, 58, 16, 66, 2); L.mk('turtle', 14, 64, 0.75)
    L.check(7, 60)
    L.wall(4, 2, 67, 4, 3, 76); L.wall(17, 2, 67, 17, 3, 76)
    b3.fill(9, 2, 67, 11, 2, 76, WOOD)
    L.plat(5, 77, 16, 86, 2); L.mk('timed', 10, 77, 63)   # a 6 s button: shell it, then run
    L.mailbox(10, 84)
    L.star(6, 26, y=2)                                    # in the channel: shell it
    L.star(14, 54, y=2)
    L.plat(19, 60, 21, 64, 2); L.star(20, 62)             # an islet: jump
    return L


def bonus6():
    L = Level(26, 'rotor ruins', 26, 18, 90, 'castle', bonus=45)
    L.fill(0, 0, 0, L.w - 1, 0, L.d - 1, LAVA)
    b1, b2 = onoff(L, 'bridge 1', 'signal(1)'), onoff(L, 'bridge 2', 'signal(2)')
    L.plat(6, 0, 15, 11, 5)                               # A
    L.hero(10, 1); L.pad(12, 3); L.mk('heli', 8, 8, 0.25)
    L.sign(8, 2, "That orange button out there makes the bridge, for eight seconds. Hover over, press, hover back, then run with the package!")
    L.plat(21, 15, 23, 17, 5); L.mk('timed', 22, 16, 81)  # 8 s, signal 1: 6 out over the lava
    b1.fill(9, 4, 12, 11, 4, 23, METAL)
    L.plat(6, 24, 15, 33, 5)                              # B
    L.check(8, 26); L.mk('heli', 13, 31, 0.75)
    L.sign(8, 31, "Hover through the window. The button on the far side opens the door for the package.")
    L.wall(6, 5, 34, 15, 11, 34); L.clear(8, 6, 34, 10, 7, 34)   # a window at hover height...
    L.clear(12, 5, 34, 14, 8, 34); door(L, 'door', 12, 5, 34, 2)  # ...and a door
    b2.fill(12, 4, 35, 14, 4, 40, METAL)                  # (the door's bridge)
    L.plat(6, 41, 15, 50, 5); L.mk('stay', 9, 42, 2)      # C, 6 past the wall
    L.check(8, 45); L.mk('heli', 13, 48, 0.75)
    L.plat(9, 57, 12, 60, 6); L.plat(9, 67, 12, 70, 7)    # islets, 6 apart and a step up: throw and hover
    L.plat(6, 76, 15, 84, 8)                              # D
    L.mailbox(10, 81)
    L.star(22, 30, dy=1.0, y=5)                           # far out
    L.star(10, 37, dy=0.5, y=6)                           # in the window's way: hover through it
    L.star(18, 64, dy=2.0, y=6)
    return L


def bonus7():
    L = Level(27, 'gecko gauntlet', 22, 30, 60, 'snow', bonus=55)
    p = Path(L, 5, 14, 0, 2)
    p.run(12)                                             # z0-11
    L.hero(9, 1); L.pad(11, 3)
    L.wall(12, 2, 9, 14, 4, 9); gecko(L, 13, 2.3, 9)
    L.sign(9, 4, "A tall climb with geckos patrolling the wall. Climb sideways round them!")
    L.plat(5, 12, 14, 24, 14)                             # a 12-high wall
    L.clear(5, 2, 12, 7, 13, 14); lift(L, 'lift 1', 5, 12, 2, 14, period=8, when='signal(1)')   # (the shaft at the left edge)
    for x, y in ((9, 5), (13, 8), (10, 11)):
        gecko(L, x, y, 12)                                # patrolling the face
    L.mk('stay', 12, 17, 1); L.check(9, 20)
    L.plat(5, 25, 14, 36, 24)                             # another 10 up
    L.clear(5, 14, 25, 7, 23, 27); lift(L, 'lift 2', 5, 25, 14, 24, period=8, when='signal(2)')
    gecko(L, 12, 14.3, 25)
    for x, y in ((13, 17), (9, 20)):
        gecko(L, x, y, 25)
    L.mk('stay', 12, 30, 2); L.check(9, 33)
    L.plat(5, 37, 14, 48, 24)
    L.mailbox(9, 45)
    L.markers.append({"v": 5, "pos": [13.6, 9.5, 11.4], "yaw": 0})    # on the first wall's face
    L.markers.append({"v": 5, "pos": [8.6, 22.0, 24.4], "yaw": 0})    # near the top of the second
    L.plat(16, 44, 17, 45, 28); L.star(16, 44)            # a spire beside the mailbox
    return L


def bonus8():
    L = Level(28, 'spring storm', 24, 28, 84, 'snow', bonus=65)
    L.plat(6, 0, 15, 9, 2)
    L.hero(10, 1); L.pad(12, 3); L.mk('spring', 13, 6)
    L.sign(8, 2, "Island to island by spring. Set the spring at the edge, then bounce across carrying the package!")
    islands = [(15, 21, 6), (27, 33, 10), (41, 47, 6), (53, 59, 10)]   # rising gaps 5, the falling one 7
    for z0, z1, t in islands:
        L.plat(7, z0, 13, z1, t)
        L.mk('spring', 12, z0 + 2)
        L.check(9, z0 + 3)
    L.plat(6, 65, 15, 73, 14)
    L.mailbox(10, 71)
    L.star(10, 12, dy=7.0, y=2)                           # high over the first gap
    L.star(18, 37, dy=2.0, y=10)
    L.star(10, 62, dy=6.0, y=10)
    return L


def bonus9():
    L = Level(29, 'gem rush', 26, 16, 90, 'gold', bonus=75)
    p = Path(L, 3, 22, 0, 2)
    p.run(16)                                             # z0-15
    L.hero(12, 1); L.pad(14, 3)
    L.sign(10, 2, "Five green gems open the first door, five blue the second. They're in tricky places!")
    L.plat(3, 10, 3, 10, 5); L.gem(3, 10, 0)              # on 1x1 posts, 3 up: high jumps
    L.plat(22, 12, 22, 12, 5); L.gem(22, 12, 0)
    L.gem(12, 8, 0, dy=2.6)
    L.plat(7, 14, 8, 15, 4); L.plat(7, 14, 7, 14, 7); L.gem(7, 14, 0)   # a post on a ledge
    L.gem(18, 4, 0)
    gate_wall(L, 3, 22, 16, 2, 4, 11, 'green door', 0); L.wall(3, 6, 16, 22, 7, 16)
    p.run(4)                                              # z16-19
    z = pillars(L, 12, 22, 6, 2, 2, rise=0, size=1)       # a pillar run with blue gems off to the sides
    for zz, dy in ((24, 1.2), (27, 1.6), (30, 1.2), (33, 1.6)):   # over the gaps between pillars
        L.gem(12, zz, 1, dy=dy, y=2)
    p.z = z; p.run(14)                                    # z40-53
    L.check(12, 42)
    L.plat(20, 48, 20, 48, 5); L.gem(20, 48, 1)
    gate_wall(L, 3, 22, 54, 2, 4, 11, 'blue door', 1); L.wall(3, 6, 54, 22, 7, 54)
    p.run(12)                                             # z54-65
    L.mailbox(12, 63)
    L.star(3, 18, dy=1.0)
    L.star(22, 44, dy=2.5)
    L.plat(4, 58, 4, 58, 5); L.plat(4, 60, 4, 60, 8); L.star(4, 60)   # a post on a post
    return L


def final():
    L = Level(30, 'special delivery', 26, 30, 128, 'gold', final=True, ending='special')
    br = onoff(L, 'bridge', 'signal(2)')
    L.fill(0, 0, 0, L.w - 1, 0, L.d - 1, LAVA)
    L.plat(7, 0, 16, 11, 2)
    L.hero(11, 1); L.pad(13, 3); L.mk('chicken', 9, 8)
    L.sign(9, 2, "The very last package. It's addressed to you, Zoe! Everything you've got, all at once.")
    z, top = 16, 3
    for i in range(3):                                    # glides over lava
        L.plat(10, z, 13, z + 3, top); L.mk('chicken', 10, z + 2, 0.25)
        z += 9; top += 1
    L.plat(7, z, 16, z + 9, top); L.check(11, z + 2)      # z43-52 top 6
    L.mk('timed', 15, z + 7, 41)                          # 4 s relay
    gate_wall(L, 7, 16, z + 10, top, 4, 10, 'relay', 1)
    z += 10
    L.plat(7, z, 16, z + 7, top)                          # z53-60
    for zz in (z + 2, z + 5):                             # rockets across
        L.plat(3, zz - 1, 5, zz + 1, top); L.mk('launcher', 4, zz, 0.25)
    L.wall(17, top, z, 18, top + 2, z + 7)
    z += 8
    L.plat(7, z, 16, z + 13, top + 10)                    # a 10-high wall: gecko up, button, lift
    L.clear(10, top, z, 12, top + 9, z + 2); lift(L, 'lift', 10, z, top, top + 10, period=8, when='signal(3)')
    L.wall(7, top, z - 2, 8, top + 2, z - 2); gecko(L, 7, top + 0.3, z - 2)
    for x, y in ((13, top + 4), (8, top + 7)):
        gecko(L, x, y, z)
    L.mk('stay', 14, z + 5, 3); L.check(9, z + 8)
    top += 10; z += 14                                    # z75 top 16
    L.mk('spring', 14, z - 3)
    z += 6                                                # a 6-gap: spring across with the package
    L.plat(7, z, 16, z + 9, top); L.check(9, z + 2)       # z81-90
    br.fill(10, top, z + 10, 12, top, z + 17, METAL)      # a bridge brought up by a shell (a step up)...
    L.mk('turtle', 9, z + 6, 0.25)
    L.wall(7, top, z + 10, 7, top + 1, z + 17); L.wall(16, top, z + 10, 16, top + 1, z + 17)
    L.plat(8, z + 10, 15, z + 17, top, LAVA)              # ...sliding down the lava lane to its button
    z += 18
    L.plat(7, z, 16, z + 9, top); L.mk('stay', 11, z, 2); L.check(9, z + 4)   # z103-112
    L.clear(7, 0, z + 10, 16, top + 1, z + 11)            # a 2-gap, then a step up 2: throw, then spin-jump
    L.plat(7, z + 12, 16, z + 13, top + 2)
    z += 14
    L.plat(7, z, 16, z + 11, top + 2)
    L.wall(7, top + 2, z + 1, 16, top + 4, z + 1); L.wall(7, top + 2, z + 1, 7, top + 4, z + 11)
    L.wall(16, top + 2, z + 1, 16, top + 4, z + 11); L.wall(7, top + 2, z + 11, 16, top + 4, z + 11)
    L.mk('spring', 14, z - 2)
    L.mailbox(11, z + 6)
    return L


def bonus():
    return [bonus1(), bonus2(), bonus3(), bonus4(), bonus5(), bonus6(), bonus7(), bonus8(), bonus9(), final()]
