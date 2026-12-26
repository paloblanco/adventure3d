# A corridor builder for levels that run along +z. Keeps the current front row (z), the corridor's
# sides (x0..x1) and its floor height (top). Design limits (measured): carrying the package you can
# climb 2-high steps and clear 3-cell gaps (no spin while carrying); without it, a mid-air spin gets
# you over 3 cells and onto 2 with room to spare; a high jump (bonus levels only) clears 3 up.
class Path:
    def __init__(s, L, x0, x1, z, top):
        s.L, s.x0, s.x1, s.z, s.top = L, x0, x1, z, top
    @property
    def mid(s): return (s.x0 + s.x1) // 2
    def run(s, n, t=None, depth=None):
        """n rows of floor at the current height; returns (first row, last row)"""
        z0 = s.z
        s.L.plat(s.x0, z0, s.x1, z0 + n - 1, s.top, t, depth)
        s.z += n
        return z0, s.z - 1
    def gap(s, n): z0 = s.z; s.z += n; return z0, s.z - 1
    def up(s, d): s.top += d; return s
    def go(s, x0, x1): s.x0, s.x1 = x0, x1; return s
    def stairs(s, steps, rows=2, d=1):
        """steps of `d` up (or down, d<0), `rows` deep each"""
        for _ in range(steps):
            s.top += d
            s.run(rows)
        return s
