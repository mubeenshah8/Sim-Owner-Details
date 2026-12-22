import math
from gfx import (ik, Fig, P1, clamp, lerp, ease_in_out, ease_out, mix, WHITE, TORSO, NECK, HR, UA, FA, THIGH, SHIN,
                    line, poly, circle, ball, light, rrect, text, glow_stroke)
import cairocffi as cairo

def bump(f, c, w):
    return math.exp(-((f - c) / w) ** 2)

def ang_pt(o, ang, L):
    """point at distance L from o, ang from vertical-up (positive = +x)"""
    return (o[0] + L * math.sin(ang), o[1] + L * math.cos(ang))

class Act:
    X0, s, lw, far_alpha, static = 520, 0.74, 10, 0.42, False
    glyph = (150, 230)
    kind = 'stand'
    def __init__(self):
        self.fig = Fig(self.X0, self.s)
    def p(self, st):
        return P1(st['f']) if st['act'] else 0.0
    def sc(self, F, x, h):
        return self.fig.scr(F, (x, h))
    def S(self, hip, ta):
        return (hip[0] + TORSO * math.sin(ta), hip[1] + TORSO * math.cos(ta))
    def head(self, S, ha):
        return (S[0] + (NECK + HR) * math.sin(ha), S[1] + (NECK + HR) * math.cos(ha))
    def b(self, F, hip, ta, ha, feet, hands, **kw):
        return self.fig.build(F, hip, ta, ha, list(feet), list(hands), **kw)
    def props(self, c, F, st, a, pose, front=False):
        pass
    # ---- quit poses by body type
    def quit(self, F, st):
        k = self.kind
        if k == 'stand':
            hip = (-12, 136); ta = 0.95; S = self.S(hip, ta)
            return self.b(F, hip, ta, 1.25, [(10, 0), (-4, 0)], [(42, 76), (34, 78)], epick=('down', 'down'))
        if k == 'desk':
            return self.b(F, (0, 14), -0.12, -0.67, [(148, 5), (140, 5)], [(54, 43), (63, 44)], kpick=('up', 'up'))
        if k == 'floor':
            return self.b(F, (0, 12), 0.75, 1.5, [(120, 4), (110, 4)], [(70, 30), (64, 30)], kpick=('up', 'up'))
        if k == 'stool':
            return self.b(F, (0, 88), -0.15, -0.5, [(85, 0), (75, 0)], [(30, 60), (24, 62)], kpick=('up', 'up'))
        if k == 'lie':
            return self.b(F, (0, 12), 1.5, 1.6, [(-120, 4), (-112, 4)], [(60, 14), (50, 14)], kpick=('up', 'up'))
        if k == 'prone':
            return self.b(F, (110, 10), 1.53, 1.75, [(-38, 5), (-32, 5)], [(250, 8), (240, 8)], kpick=('up', 'up'))
        if k == 'kneel':
            return self.b(F, (-25, 45), -0.12, 0.1, [(-75, 4), (-70, 4)], [(20, 50), (14, 50)], knees=[(15, 6), (10, 6)])
        return self.b(F, (0, 12), 1.5, 1.6, [(-120, 4), (-112, 4)], [(60, 14), (50, 14)], kpick=('up', 'up'))

def floor_dashes(c, F, act, t, speed, col, a, x0=420, x1=1000):
    if not act: return
    for j in range(7):
        x = x1 - ((j * 97 + t * speed) % (x1 - x0))
        c.set_source_rgba(1, 1, 1, 0.18 * a); c.rectangle(x, F + 10, 26, 3); c.fill()

# ======================= DESK (seated on floor, low desk) =======================
class Desk(Act):
    X0, s, lw, kind = 470, 1.3, 12, 'desk'
    glyph = (195, 125)
    prop = 'laptop'
    def taps(self, f, n=3):
        near = 0.5 + 0.5 * math.cos(2 * math.pi * n * f)
        return near, 1 - near
    def hands(self, st):
        f, act = st['f'], st['act']
        if not act:
            return (110, 85), (128, 84)
        n, fa = self.taps(f)
        return (114 - 4.6 * n, 78 + 11.5 * n), (131 - 4.6 * fa, 76.5 + 11.5 * fa)
    def pose(self, F, st):
        hn, hf = self.hands(st)
        nod = 0.03 * math.sin(2 * math.pi * st['f']) if st['act'] else 0.02 * math.sin(st['t'] * 0.07)
        return self.b(F, (0, 14), 0.24, 0.52 + nod, [(148, 5), (140, 5)], [hn, hf], kpick=('up', 'up'))
    def desk(self, c, F, a, top=(90, 194)):
        x0, _ = self.sc(F, top[0], 71); x1, ty = self.sc(F, top[1], 71)
        line(c, (x0 + 14, ty), (x0 + 14, F - 3), WHITE, 6, a * 0.45, 0.5)
        line(c, (x1 - 14, ty), (x1 - 14, F - 3), WHITE, 6, a * 0.45, 0.5)
        line(c, (x0, ty), (x1, ty), WHITE, 8, a * 0.8, 0.6)
        return ty
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']; ty = self.desk(c, F, a)
        q = st.get('quit', 0)
        by = ty - 7
        line(c, self.sc(F, 97, 76.5), self.sc(F, 158, 76.5), WHITE, 7, a, 0.6)
        lid = 1 - ease_in_out((q - 0.55) / 0.4) if q else 1.0
        ang = lerp(math.pi - 0.03, 1.36, lid)
        hx, _ = self.sc(F, 158, 0)
        tip = (hx + 78 * math.cos(ang), by - 78 * math.sin(ang))
        if lid > 0.3:
            light(c, ((hx + tip[0]) / 2 - 30, (by + tip[1]) / 2), 170, col, 0.2 * a * lid)
        line(c, (hx, by), tip, col, 9, a, 0.6 + 1.2 * lid, core=mix(mix(col, WHITE, 0.55), (0.5, 0.5, 0.55), 1 - lid))

class Laptop(Desk):
    pass

class Piano(Desk):
    def hands(self, st):
        f, act = st['f'], st['act']
        if not act: return (112, 74), (138, 73)
        n, fa = self.taps(f, 2)
        drift = 14 * math.sin(2 * math.pi * f)
        return (110 + drift - 3 * n, 66 + 12 * n), (138 + drift - 3 * fa, 65 + 12 * fa)
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']
        x0, ty = self.sc(F, 92, 58); x1, _ = self.sc(F, 230, 58)
        line(c, (x0 + 10, ty), (x0 + 10, F - 3), WHITE, 6, a * 0.45, 0.5)
        line(c, (x1 - 10, ty), (x1 - 10, F - 3), WHITE, 6, a * 0.45, 0.5)
        rrect(c, x0, ty - 16, x1 - x0, 16, 4); c.set_source_rgba(*col, 0.12 * a); c.fill()
        poly(c, [(x0, ty), (x1, ty), (x1, ty - 16), (x0, ty - 16)], col, 5, a, 0.9, close=True)
        for j in range(1, 14):
            xx = x0 + (x1 - x0) * j / 14
            c.set_source_rgba(1, 1, 1, 0.5 * a); c.rectangle(xx - 1, ty - 16, 2, 10); c.fill()
        line(c, (x1 - 40, ty - 16), (x1 - 52, ty - 70), WHITE, 5, a * 0.7, 0.5)   # music stand

class Writing(Desk):
    tool = 'pen'
    def hands(self, st):
        f, act = st['f'], st['act']
        if not act: return (114, 80), (150, 76)
        w = 2 * math.pi * 4 * f
        return (106 + 22 * f + 4 * math.sin(w), 78 + 4 * abs(math.cos(w))), (150, 76)
    def pose(self, F, st):
        hn, hf = self.hands(st)
        return self.b(F, (0, 14), 0.3, 0.75, [(148, 5), (140, 5)], [hn, hf], kpick=('up', 'up'))
    def props(self, c, F, st, a, pose, front=False):
        col = st['col']
        if not front:
            if a <= 0.01: return
            ty = self.desk(c, F, a)
            p0 = self.sc(F, 100, 72.5); p1 = self.sc(F, 172, 72.5)
            line(c, p0, p1, col, 6, a, 1.2, core=mix(col, WHITE, 0.6))
            light(c, ((p0[0] + p1[0]) / 2, p0[1]), 90, col, 0.12 * a)
            if self.tool == 'chess':
                for j in range(6):
                    q = self.sc(F, 104 + j * 12, 72.5)
                    c.set_source_rgba(1, 1, 1, (0.6 if j % 2 else 0.15) * a); c.rectangle(q[0] - 7, q[1] - 2, 14, 4); c.fill()
        else:
            if a <= 0.01: return
            hx, hy = pose['hand']
            if self.tool in ('pen', 'pencil'):
                line(c, (hx + 4, hy + 6), (hx - 10, hy - 26), col, 5, a, 1.0, core=mix(col, WHITE, 0.5))

class Chess(Writing):
    tool = 'chess'
    def hands(self, st):
        f, act = st['f'], st['act']
        if not act: return (110, 82), (160, 76)
        u = ease_in_out((f - 0.15) / 0.7)
        x = lerp(108, 150, u) if (st['i'] % 2 == 0) else lerp(150, 108, u)
        return (x, 80 + 26 * math.sin(math.pi * clamp((f - 0.1) / 0.8))), (165, 76)
    def props(self, c, F, st, a, pose, front=False):
        Writing.props(self, c, F, st, a, pose, front)
        if a <= 0.01: return
        col = st['col']
        if front:
            f = st['f']
            carry = st['act'] and 0.12 < f < 0.88
            pieces = [(132, 0.6), (174, 0.45)]
            for px, al in pieces:
                q = self.sc(F, px, 75)
                circle(c, (q[0], q[1] - 12), 6, WHITE, 4, a * al, 0.4)
            if carry:
                hx, hy = pose['hand']
                circle(c, (hx, hy + 8), 7, col, 5, a, 1.2, fill=0.8)
            else:
                i = st['i'] if st['act'] else st['i']
                x = 108 if (i % 2 == 0) == (not (st['act'] and st['f'] >= 0.88)) else 150
                q = self.sc(F, x, 75)
                circle(c, (q[0], q[1] - 12), 7, col, 5, a, 1.2, fill=0.8)

class Flashcards(Act):
    X0, s, lw, kind = 470, 1.3, 12, 'floor'
    glyph = (150, 150)
    def pose(self, F, st):
        f = st['f'] if st['act'] else 0
        lift = 6 * math.sin(math.pi * f)
        return self.b(F, (0, 14), 0.08, 0.6, [(148, 5), (140, 5)], [(72, 96 + lift), (80, 98 + lift)], kpick=('up', 'up'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']
        hx, hy = pose['hand']
        f = st['f'] if st['act'] else 0
        wv = abs(math.cos(math.pi * f))
        w, h = 58 * wv + 4, 40
        cx, cy = hx + 14, hy - 22
        rrect(c, cx - w / 2, cy - h / 2, w, h, 5); c.set_source_rgba(*col, 0.25 * a); c.fill()
        poly(c, [(cx - w / 2, cy - h / 2), (cx + w / 2, cy - h / 2), (cx + w / 2, cy + h / 2), (cx - w / 2, cy + h / 2)], col, 4, a, 1.0, close=True)
        light(c, (cx, cy), 80, col, 0.15 * a)

# ======================= STOOL (guitar / drums) =======================
class Stool(Act):
    X0, s, lw, kind = 470, 0.92, 11, 'stool'
    glyph = (180, 210)
    def stool(self, c, F, a):
        l, ty = self.sc(F, -28, 85); r, _ = self.sc(F, 28, 85)
        line(c, (l, ty), (r, ty), WHITE, 7, a * 0.8)
        line(c, (l + 6, ty), (l - 2, F - 2), WHITE, 5, a * 0.5); line(c, (r - 6, ty), (r + 2, F - 2), WHITE, 5, a * 0.5)

class Guitar(Stool):
    def pose(self, F, st):
        f, act = st['f'], st['act']
        strum = 30 * P1(f) if act else 0
        return self.b(F, (0, 90), 0.08, 0.35, [(85, 0), (75, 0)], [(40, 140 - strum), (150, 165)], kpick=('up', 'up'), epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']
        if not front:
            self.stool(c, F, a); return
        cx, cy = self.sc(F, 45, 118)
        c.save(); c.translate(cx, cy); c.rotate(-0.25); c.scale(1.35, 1.0)
        def body():
            c.new_path(); c.arc(0, 0, 24, 0, 2 * math.pi)
        c.restore()
        c.save(); c.translate(cx, cy); c.rotate(-0.25); c.scale(1.35, 1.0); c.new_path(); c.arc(0, 0, 24, 0, 6.29); c.restore()
        c.set_source_rgba(*col, 0.25 * a); c.fill()
        c.save(); c.translate(cx, cy); c.rotate(-0.25); c.scale(1.35, 1.0); c.new_path(); c.arc(0, 0, 24, 0, 6.29); c.restore()
        c.set_source_rgba(*mix(col, WHITE, 0.4), a); c.set_line_width(5); c.stroke()
        line(c, (cx + 18, cy - 6), self.sc(F, 185, 172), col, 6, a, 1.0, core=mix(col, WHITE, 0.5))
        if st['act'] and P1(st['f']) > 0.4:
            light(c, (cx, cy), 90, col, 0.25 * a)

class Drums(Stool):
    def pose(self, F, st):
        f, act = st['f'], st['act']
        if act:
            n = max(0.0, math.sin(2 * math.pi * f)); fa = max(0.0, -math.sin(2 * math.pi * f))
        else:
            n = fa = 0.3
        return self.b(F, (0, 90), 0.1, 0.3, [(85, 0), (75, 0)], [(70, 100 + 45 * n), (82, 102 + 45 * fa)], kpick=('up', 'up'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']
        if not front:
            self.stool(c, F, a)
            l, ty = self.sc(F, 100, 78); r, _ = self.sc(F, 170, 78)
            m = ((l + r) / 2, ty)
            line(c, (m[0], ty + 18), (m[0], F - 2), WHITE, 5, a * 0.5)
            c.save(); c.translate(m[0], ty); c.scale(1.0, 0.32); c.new_path(); c.arc(0, 0, (r - l) / 2, 0, 6.29); c.restore()
            c.set_source_rgba(*col, 0.25 * a); c.fill_preserve(); c.set_source_rgba(*mix(col, WHITE, 0.4), a); c.set_line_width(5); c.stroke()
            line(c, (l, ty), (l, ty + 20), col, 5, a, 0.8); line(c, (r, ty), (r, ty + 20), col, 5, a, 0.8)
            hit = st['act'] and (abs(math.sin(2 * math.pi * st['f'])) < 0.3) and st['f'] > 0.05
            if hit: light(c, m, 110, col, 0.35 * a)
            return
        for hk, ek in (('hand2', 'elbow2'), ('hand', 'elbow')):
            hx, hy = pose[hk]; ex, ey = pose[ek]
            dx, dy = hx - ex, hy - ey; d = math.hypot(dx, dy) or 1
            al = a if hk == 'hand' else a * 0.5
            line(c, (hx, hy), (hx + dx / d * 46, hy + dy / d * 46 + 10), col, 5, al, 1.0, core=mix(col, WHITE, 0.5))

# ======================= STANDING music =======================
class Violin(Act):
    glyph = (120, 280)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        bx = 40 * P1(f) if act else 10
        hip = (0, 146); S = self.S(hip, 0.03)
        return self.b(F, hip, 0.03, 0.6, [(10, 0), (-10, 0)], [(S[0] + 18 + bx, S[1] - 36), (S[0] + 96, S[1] + 8)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        S = pose['shoulder']
        v0 = (S[0] + 22 * s, S[1] + 4 * s)
        v1 = (S[0] + 98 * s, S[1] - 2 * s)
        c.save(); c.translate(*v0); c.rotate(-0.08); c.scale(1.6, 1.0); c.new_path(); c.arc(0, 0, 14 * s, 0, 6.29); c.restore()
        c.set_source_rgba(*col, 0.35 * a); c.fill()
        line(c, v0, v1, col, 5, a, 1.0, core=mix(col, WHITE, 0.5))
        hx, hy = pose['hand']
        line(c, (hx - 10 * s, hy + 40 * s), (hx + 70 * s, hy - 40 * s), WHITE, 4, a * 0.9, 0.8)

class Mic(Act):
    glyph = (90, 310)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        sway = 5 * math.sin(2 * math.pi * f) if act else 0
        hip = (sway, 146); ta = 0.03 + 0.02 * sway / 5
        S = self.S(hip, ta); hd = self.head(S, 0.05 - 0.12 * P1(f) * act)
        return self.b(F, hip, ta, 0.05 - 0.12 * (P1(f) if act else 0), [(10, 0), (-10, 0)], [(hd[0] + 24, hd[1] - 30), (S[0] + 40, S[1] - 50 + 40 * (P1(f) if act else 0))])
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        hx, hy = pose['hand']
        top = (hx + 4 * s, hy - 26 * s)
        line(c, (hx, hy + 6 * s), top, WHITE, 5, a, 0.6)
        ball(c, top, 8 * s, col, a)
        if st['act'] and P1(st['f']) > 0.3:
            light(c, pose['head'], 120, col, 0.15 * a)

# ======================= MEDITATION =======================
class Meditate(Act):
    X0, s, lw, kind = 480, 1.25, 12, 'floor'
    glyph = (40, 220)
    def pose(self, F, st):
        br = P1(st['f']) if st['act'] else 0.3 + 0.1 * math.sin(st['t'] * 0.05)
        hip = (0, 12)
        S = (0, 12 + TORSO + 4 * br)
        return self.b(F, hip, 0.0, 0.0, [(36, 8), (44, 8)], [(64, 36), (70, 36)], shoulder=S, knees=[(80, 22), (74, 20)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']
        br = P1(st['f']) if st['act'] else 0.3
        light(c, pose['head'], 150 + 40 * br, col, (0.12 + 0.18 * br) * a)
        light(c, pose['shoulder'], 230, col, 0.06 * a)

# ======================= STRENGTH (standing) =======================
class Curl(Act):
    glyph = (90, 230)
    def pose(self, F, st):
        p = self.p(st)
        hip = (0, 146); ta = 0.03 - 0.04 * p; S = self.S(hip, ta)
        e1, h1 = self.fig.arm_from(S, 0.12, lerp(0.15, 2.65, p))
        e2, h2 = self.fig.arm_from(S, 0.05, lerp(0.15, 2.65, p))
        return self.b(F, hip, ta, 0.05, [(10, 0), (-8, 0)], [h1, h2], elbows=[e1, e2])
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']
        for hk, al in (('hand2', 0.5), ('hand', 1.0)):
            hx, hy = pose[hk]
            line(c, (hx - 10, hy), (hx + 10, hy), WHITE, 5, a * al)
            for dx in (-12, 12):
                line(c, (hx + dx, hy - 9), (hx + dx, hy + 9), col, 7, a * al, 1.2, core=mix(col, WHITE, 0.4))

class Press(Curl):
    def pose(self, F, st):
        p = self.p(st)
        hip = (0, 146); S = self.S(hip, 0.03)
        h1 = (S[0] + 20 - 10 * p, S[1] + 8 + 104 * p)
        h2 = (S[0] + 12 - 8 * p, S[1] + 10 + 102 * p)
        return self.b(F, hip, 0.03, 0.05 - 0.15 * p, [(10, 0), (-8, 0)], [h1, h2], epick=('down', 'down'))

class Box(Act):
    glyph = (200, 260)
    bag = False
    def pose(self, F, st):
        f, act = st['f'], st['act']
        p = P1(f) if act else 0
        hip = (0, 138); ta = 0.12 + 0.08 * p; S = self.S(hip, ta)
        bob = 3 * math.sin(st['t'] * 0.25)
        guard_n = (S[0] + 42, S[1] + 16 + bob); guard_f = (S[0] + 30, S[1] + 22 + bob)
        punch = (S[0] + 114, S[1] + 6)
        hn, hf = guard_n, guard_f
        if act:
            if st['i'] % 2 == 0: hn = (lerp(guard_n[0], punch[0], p), lerp(guard_n[1], punch[1], p))
            else: hf = (lerp(guard_f[0], punch[0] - 4, p), lerp(guard_f[1], punch[1] + 2, p))
        return self.b(F, hip, ta, 0.15, [(36, 0), (-34, 0)], [hn, hf], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        p = P1(st['f']) if st['act'] else 0
        for hk, al in (('hand2', 0.5), ('hand', 1.0)):
            if front: ball(c, pose[hk], 9 * s, col, a * al)
        if self.bag and not front:
            hit = st['act'] and st['f'] > 0.45
            sw = 16 * math.sin(math.pi * clamp((st['f'] - 0.45) / 0.55)) if hit else 0
            S = pose['shoulder']
            bx = S[0] + 128 * s + sw
            top = (S[0] + 128 * s, F - 380 * s)
            line(c, top, (bx, F - 300 * s), WHITE, 4, a * 0.6)
            rrect(c, bx - 26 * s, F - 300 * s, 52 * s, 170 * s, 14 * s); c.set_source_rgba(*col, 0.22 * a); c.fill()
            rrect(c, bx - 26 * s, F - 300 * s, 52 * s, 170 * s, 14 * s); c.set_source_rgba(*mix(col, WHITE, 0.4), a); c.set_line_width(5); c.stroke()
            if st['act'] and 0.4 < st['f'] < 0.65: light(c, (bx - 20 * s, F - 240 * s), 100, col, 0.3 * a)

class Bag(Box):
    bag = True

class Jacks(Act):
    far_alpha = 1.0
    glyph = (90, 300)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        p = P1(f) if act else 0
        lift = 14 * math.sin(math.pi * f) if act else 0
        hip = (0, 146 + lift); S = self.S(hip, 0)
        th = lerp(0.2, 2.85, p)
        hn = ang_pt(S, math.pi - th, 112); hf = ang_pt(S, -(math.pi - th), 112)
        return self.b(F, hip, 0, 0, [(10 + 40 * p, lift), (-10 - 40 * p, lift)], [hn, hf], kpick=('fwd', 'back'), epick=('fwd', 'back'))

class Deadlift(Act):
    glyph = (150, 200)
    def pose(self, F, st):
        p = self.p(st)
        hip = (-40 * p, 146 - 52 * p); ta = 0.05 + 1.0 * p; S = self.S(hip, ta)
        hd = (S[0] + 8, max(S[1] - 114, 33))
        return self.b(F, hip, ta, ta * 0.55, [(14, 0), (2, 0)], [hd, (hd[0] + 3, hd[1])], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']
        hx, hy = pose['hand']
        c.new_path(); c.arc(hx, hy, 32 * self.s, 0, 6.29); c.set_source_rgba(*col, 0.25 * a); c.fill()
        circle(c, (hx, hy), 32 * self.s, col, 6, a, 1.2)
        circle(c, (hx, hy), 6, WHITE, 4, a)

class Kettlebell(Act):
    glyph = (190, 220)
    def pose(self, F, st):
        p = self.p(st)
        hip = (-30 * p, 146 - 36 * p); ta = 0.05 + 0.85 * p; S = self.S(hip, ta)
        th = lerp(1.5, -0.35 + ta * 0.0, p)
        hd = ang_pt(S, math.pi - th, 112)
        return self.b(F, hip, ta, ta * 0.5, [(18, 0), (4, 0)], [hd, (hd[0] + 2, hd[1] + 2)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        hx, hy = pose['hand']
        circle(c, (hx, hy - 2), 7 * s, WHITE, 4, a)
        ball(c, (hx, hy + 18 * s), 17 * s, col, a)

class WallSit(Act):
    static = True
    glyph = (100, 220)
    def pose(self, F, st):
        sh = (2 + 6 * st.get('hold', 0)) * math.sin(st['t'] * 1.9)
        hip = (-30, 75 + sh * 0.3)
        return self.b(F, hip, 0.0, 0.08, [(55, 0), (50, 0)], [(28 + sh, 84), (22 + sh, 84)], knees=[(45, 75), (40, 75)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        x, _ = self.sc(F, -55, 0)
        line(c, (x, F), (x, F - 330 * self.s), WHITE, 6, a * 0.5, 0.5)

class Lunge(Act):
    glyph = (130, 230)
    def pose(self, F, st):
        p = self.p(st)
        hip = (0, 146 - 58 * p); S = self.S(hip, 0.04)
        return self.b(F, hip, 0.04, 0.06, [(62, 0), (-62, 0)], [(8, hip[1] + 8), (4, hip[1] + 10)], kpick=('fwd', 'down'), epick=('back', 'back'))

class BoxJump(Act):
    glyph = (150, 260)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        if not act: f = 0
        fx, fh = 0.0, 0.0
        if f < 0.25: pass
        elif f < 0.5:
            e = (f - 0.25) / 0.25; fx = 120 * e; fh = 75 * e + 45 * math.sin(math.pi * e)
        elif f < 0.65: fx, fh = 120, 75
        else:
            e = ease_in_out((f - 0.65) / 0.35); fx = 120 * (1 - e); fh = 75 * (1 - e) + 22 * math.sin(math.pi * e)
        cr = min(1.0, bump(f, 0.2, 0.07) + bump(f, 0.55, 0.06) + bump(f, 0.98, 0.05)) if act else 0
        hip = (fx - 14 * cr, fh + 146 - 45 * cr); ta = 0.04 + 0.55 * cr; S = self.S(hip, ta)
        arm = lerp(0.3, -0.9, cr) + (2.2 if 0.27 < f < 0.45 else 0) * act
        th = arm
        hn = ang_pt(S, math.pi - th, 110); hf = (hn[0] - 6, hn[1])
        return self.b(F, hip, ta, ta * 0.5, [(fx + 10, fh), (fx - 4, fh)], [hn, hf], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']
        x0, y0 = self.sc(F, 80, 75); x1, _ = self.sc(F, 175, 75)
        rrect(c, x0, y0, x1 - x0, F - y0, 6); c.set_source_rgba(*col, 0.15 * a); c.fill()
        poly(c, [(x0, F), (x0, y0), (x1, y0), (x1, F)], col, 6, a, 1.0)

class Water(Act):
    glyph = (90, 300)
    def pose(self, F, st):
        p = self.p(st)
        hip = (0, 146); ta = 0.03 - 0.06 * p; S = self.S(hip, ta)
        ha = 0.05 - 0.55 * p; hd = self.head(S, ha)
        h1 = (lerp(S[0] + 40, hd[0] + 22, p), lerp(S[1] - 60, hd[1] - 14, p))
        return self.b(F, hip, ta, ha, [(10, 0), (-8, 0)], [h1, (S[0] - 4, S[1] - 112)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        hx, hy = pose['hand']
        p = self.p(st); tilt = -1.3 * p
        fill = 1 - (st['f'] if st['act'] else 0)
        c.save(); c.translate(hx + 6 * s, hy - 6 * s); c.rotate(tilt)
        w, h = 22 * s, 34 * s
        c.rectangle(-w / 2, h / 2 - h * fill * 0.9, w, h * fill * 0.9); c.set_source_rgba(*col, 0.5 * a); c.fill()
        c.new_path(); c.move_to(-w / 2, -h / 2); c.line_to(-w / 2 * 0.8, h / 2); c.line_to(w / 2 * 0.8, h / 2); c.line_to(w / 2, -h / 2)
        c.set_source_rgba(*mix(col, WHITE, 0.6), a); c.set_line_width(4); c.stroke()
        c.restore()

# ======================= BALL SKILLS =======================
class Hoop(Act):
    glyph = (330, 300)
    RIM = (331, 262)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        if not act: f = 0
        dip = math.sin(math.pi * clamp(f / 0.3)) if act else 0
        ext = ease_out((f - 0.28) / 0.14) * (1 - ease_in_out((f - 0.6) / 0.3)) if act else 0
        hip = (0, 146 - 25 * dip); S = self.S(hip, 0.05)
        chest = (S[0] + 30, S[1] - 20 - 15 * dip)
        up = (S[0] + 34, S[1] + 98)
        h1 = (lerp(chest[0], up[0], ext), lerp(chest[1], up[1], ext))
        return self.b(F, hip, 0.05, 0.1 + 0.25 * ext, [(10, 0), (-8, 0)], [h1, (h1[0] - 8, h1[1] - 4)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            line(c, self.sc(F, 352, 230), self.sc(F, 352, 310), WHITE, 6, a * 0.8)
            line(c, self.sc(F, 352, 0), self.sc(F, 352, 230), WHITE, 5, a * 0.35)
            line(c, self.sc(F, 316, 262), self.sc(F, 350, 262), col, 6, a, 1.3)
            return
        f = st['f'] if st['act'] else 0
        hx, hy = pose['hand']
        r = 13 * s
        if f < 0.42 or not st['act']:
            ball(c, (hx + 4 * s, hy - 12 * s), r, col, a)
        elif f < 0.85:
            e = (f - 0.42) / 0.43
            p0 = (pose['hand'][0], pose['hand'][1] - 12 * s); p1 = self.sc(F, self.RIM[0], self.RIM[1] + 8)
            x = lerp(p0[0], p1[0], e); y = lerp(p0[1], p1[1], e) - 110 * s * math.sin(math.pi * e) * 1.4
            ball(c, (x, y), r, col, a)
        else:
            e = (f - 0.85) / 0.15
            p1 = self.sc(F, self.RIM[0], self.RIM[1] - 70 * e)
            ball(c, p1, r, col, a * (1 - e))
            light(c, self.sc(F, self.RIM[0], self.RIM[1]), 90, col, 0.35 * a * (1 - e))
            ball(c, (hx + 4 * s, hy - 12 * s), r, col, a * e)

class Dribble(Act):
    glyph = (90, 200)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        hb = 0.5 + 0.5 * math.cos(2 * math.pi * f) if act else 1
        hip = (0, 136); S = self.S(hip, 0.2)
        return self.b(F, hip, 0.2, 0.3, [(24, 0), (-20, 0)], [(S[0] + 42, 92 + 14 * hb), (S[0] + 10, S[1] - 70)], epick=('back', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        f = st['f'] if st['act'] else 0
        hx, hy = pose['hand']
        h = 14 + (92 - 14) * abs(math.cos(math.pi * f)) if st['act'] else 92
        x, y = self.sc(F, 0, h)
        ball(c, (hx + 4 * s, y - 2), 13 * s, col, a)

class Kickups(Act):
    glyph = (60, 230)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        fh = 28 * (0.5 + 0.5 * math.cos(2 * math.pi * f)) if act else 0
        hip = (0, 146); S = self.S(hip, 0.04)
        return self.b(F, hip, 0.04, 0.4, [(34, fh), (-6, 0)], [(S[0] + 52, S[1] - 64), (S[0] - 40, S[1] - 66)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']
        f = st['f'] if st['act'] else 0
        h = 42 + 150 * math.sin(math.pi * f) if st['act'] else 12
        ball(c, self.sc(F, 46, h), 14 * self.s, col, a)

class Juggle(Act):
    far_alpha = 1.0
    glyph = (60, 330)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        k = 6 * math.sin(2 * math.pi * f) if act else 0
        hip = (0, 146); S = self.S(hip, 0)
        return self.b(F, hip, 0, 0.0, [(12, 0), (-12, 0)], [(38, 150 + k), (-38, 150 - k)], kpick=('fwd', 'back'), epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        q0 = (st['i'] + st['f']) / 6 if st['act'] else 0
        for j in range(3):
            q = (q0 + j / 3) % 1
            if not st['act']:
                pos = [(38, 162), (-38, 162), (30, 168)][j]
            elif q < 0.5:
                e = q / 0.5; pos = (lerp(38, -38, e), 160 + 120 * math.sin(math.pi * e))
            else:
                e = (q - 0.5) / 0.5; pos = (lerp(-38, 38, e), 160 + 90 * math.sin(math.pi * e))
            ball(c, self.sc(F, *pos), 11 * s, col, a)

class Tennis(Act):
    glyph = (200, 240)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        if not act: f = 0
        sw = ease_in_out((f - 0.3) / 0.3) if act else 0
        back = clamp(f / 0.3) * (1 - sw) if act else 0
        hip = (0, 140); ta = 0.1 + 0.1 * sw; S = self.S(hip, ta)
        th = lerp(1.2, -1.0, back) if sw == 0 else lerp(-1.0, 2.3, sw)
        hn = ang_pt(S, math.pi - th, 105)
        return self.b(F, hip, ta, 0.2, [(30, 0), (-30, 0)], [hn, (S[0] + 30, S[1] - 40)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if not front or a <= 0.01: return
        col = st['col']; s = self.s
        hx, hy = pose['hand']; ex, ey = pose['elbow']
        dx, dy = hx - ex, hy - ey; d = math.hypot(dx, dy) or 1
        tip = (hx + dx / d * 46 * s, hy + dy / d * 46 * s)
        line(c, (hx, hy), tip, WHITE, 5, a)
        c.save(); c.translate(tip[0] + dx / d * 22 * s, tip[1] + dy / d * 22 * s); c.rotate(math.atan2(dy, dx)); c.scale(1.4, 1.0)
        c.new_path(); c.arc(0, 0, 18 * s, 0, 6.29); c.restore()
        c.set_source_rgba(*mix(col, WHITE, 0.4), a); c.set_line_width(5); c.stroke()
        f = st['f'] if st['act'] else 0
        if st['act']:
            if f < 0.45:
                e = f / 0.45; pos = (lerp(520, 95, e), 150 + 60 * math.sin(math.pi * e))
            else:
                e = (f - 0.45) / 0.55; pos = (lerp(95, 560, e), 150 + 120 * math.sin(math.pi * e * 0.9))
            ball(c, self.sc(F, *pos), 10 * s, col, a)
            if 0.42 < f < 0.52: light(c, self.sc(F, 95, 150), 80, col, 0.3 * a)

class Archery(Act):
    glyph = (600, 280)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        hip = (0, 146); S = self.S(hip, 0.04)
        bow = (S[0] + 106, S[1] - 4)
        anchor = (S[0] + 18, S[1] + 22)
        if not act: hn = (S[0] + 94, S[1] - 6)
        elif f < 0.12: hn = (S[0] + 94, S[1] - 6)
        elif f < 0.58: e = ease_in_out((f - 0.12) / 0.46); hn = (lerp(S[0] + 94, anchor[0], e), lerp(S[1] - 6, anchor[1], e))
        elif f < 0.7: hn = (anchor[0] - 14, anchor[1] + 4)
        else: e = ease_in_out((f - 0.7) / 0.3); hn = (lerp(anchor[0] - 14, S[0] + 94, e), lerp(anchor[1] + 4, S[1] - 6, e))
        return self.b(F, hip, 0.04, 0.12, [(22, 0), (-24, 0)], [hn, bow], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            tc = self.sc(F, 600, 200)
            for r, al in ((44, 0.6), (28, 0.8), (12, 1.0)):
                circle(c, tc, r * s * 1.2, col, 5, a * al, 1.0)
            line(c, (tc[0], tc[1] + 52 * s), (tc[0] - 20 * s, F), WHITE, 4, a * 0.4)
            line(c, (tc[0], tc[1] + 52 * s), (tc[0] + 20 * s, F), WHITE, 4, a * 0.4)
            return
        bx, by = pose['hand2']; hx, hy = pose['hand']
        top, bot = (bx, by - 62 * s), (bx, by + 62 * s)
        c.new_path(); c.move_to(*top); c.curve_to(bx + 34 * s, by - 30 * s, bx + 34 * s, by + 30 * s, *bot)
        c.set_source_rgba(*mix(col, WHITE, 0.5), a); c.set_line_width(5); c.stroke()
        f = st['f'] if st['act'] else 0
        drawn = st['act'] and 0.12 < f < 0.58
        sx = hx if drawn else bx - 4
        poly(c, [top, (sx, hy if drawn else by), bot], WHITE, 2, a * 0.8, 0.3)
        if drawn or not st['act'] or f < 0.12:
            line(c, (sx, hy if drawn else by), (bx + 22 * s, by), WHITE, 4, a, 0.6)
        elif f < 0.82:
            e = (f - 0.58) / 0.24; tc = self.sc(F, 600, 200)
            x = lerp(bx, tc[0] - 40 * s, e); y = lerp(by, tc[1], e)
            line(c, (x, y), (x + 46 * s, y), col, 5, a, 1.2)
        else:
            tc = self.sc(F, 600, 200)
            line(c, (tc[0] - 40 * s, tc[1]), (tc[0], tc[1]), col, 5, a * (1 - (f - 0.82) / 0.18), 1.2)
            light(c, tc, 90, col, 0.3 * a * (1 - (f - 0.82) / 0.18))

class Golf(Act):
    glyph = (380, 160)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        if not act: th = 0
        elif f < 0.4: th = -0.4 * ease_in_out(f / 0.4)
        elif f < 0.55: th = lerp(-0.4, 0.35, (f - 0.4) / 0.15)
        elif f < 0.8: th = 0.35
        else: th = 0.35 * (1 - ease_in_out((f - 0.8) / 0.2))
        hip = (-10, 138); ta = 0.55; S = self.S(hip, ta)
        hd = ang_pt(S, math.pi - th, 92)
        return self.b(F, hip, ta, 1.0, [(14, 0), (0, 0)], [hd, (hd[0] - 3, hd[1] + 3)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            hole = self.sc(F, 400, 0)
            line(c, hole, (hole[0], hole[1] - 120 * s), WHITE, 4, a * 0.7)
            poly(c, [(hole[0], hole[1] - 120 * s), (hole[0] + 40 * s, hole[1] - 105 * s), (hole[0], hole[1] - 90 * s)], col, 4, a, 1.2, close=True)
            return
        hx, hy = pose['hand']; S = pose['shoulder']
        dx, dy = hx - S[0], hy - S[1]; d = math.hypot(dx, dy) or 1
        head = (hx + dx / d * 60 * s, min(F - 6, hy + dy / d * 60 * s))
        head = (head[0], F - 8)
        line(c, (hx, hy), head, WHITE, 4, a)
        line(c, (head[0] - 6, head[1]), (head[0] + 12, head[1]), col, 6, a, 1.2)
        f = st['f'] if st['act'] else 0
        x = 62 if not st['act'] or f < 0.5 else lerp(62, 400, ease_out((f - 0.5) / 0.4))
        al = 1 if f < 0.92 else 1 - (f - 0.92) / 0.08
        ball(c, self.sc(F, x, 7), 8 * s, col, a * al)
        if st['act'] and f > 0.9: ball(c, self.sc(F, 62, 7), 8 * s, col, a * (f - 0.9) / 0.1)

class Walk(Act):
    glyph = (60, 330)
    pack = False
    def pose(self, F, st):
        f, act = st['f'], st['act']
        if act:
            w = 2 * math.pi * f
            hip = (0, 144 + 4 * math.cos(2 * w)); ta = 0.08 + (0.06 if self.pack else 0)
            f1 = (55 * math.sin(w), 20 * max(0, math.cos(w)))
            f2 = (-55 * math.sin(w), 20 * max(0, -math.cos(w)))
            S = self.S(hip, ta)
            h1 = ang_pt(S, math.pi + 0.45 * math.sin(w), 104); h2 = ang_pt(S, math.pi - 0.45 * math.sin(w), 104)
        else:
            hip = (0, 146); ta = 0.05; S = self.S(hip, ta)
            f1, f2 = (8, 0), (-8, 0); h1 = (S[0] + 6, S[1] - 110); h2 = (S[0] - 4, S[1] - 110)
        return self.b(F, hip, ta, 0.1, [f1, f2], [h1, h2], epick=('back', 'back'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            floor_dashes(c, F, st['act'], st['t'], 9, col, a)
            if self.pack:
                S = pose['shoulder']; hp = pose['hip']
                cx = (S[0] + hp[0]) / 2 - 26 * s; cy = (S[1] + hp[1]) / 2 - 6 * s
                rrect(c, cx - 22 * s, cy - 40 * s, 40 * s, 76 * s, 10 * s); c.set_source_rgba(*col, 0.3 * a); c.fill()
                rrect(c, cx - 22 * s, cy - 40 * s, 40 * s, 76 * s, 10 * s); c.set_source_rgba(*mix(col, WHITE, 0.4), a); c.set_line_width(5); c.stroke()

class Hike(Walk):
    pack = True

class Easel(Act):
    glyph = (160, 300)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        hip = (0, 146); S = self.S(hip, 0.06)
        if act:
            u = (st['i'] * 0.37) % 1
            hn = (118 + 50 * f, 150 + 60 * u + 14 * math.sin(2 * math.pi * f))
        else: hn = (S[0] + 30, S[1] - 70)
        return self.b(F, hip, 0.06, 0.25, [(12, 0), (-10, 0)], [hn, (S[0] + 10, S[1] - 90)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            l, tp = self.sc(F, 112, 250); r, bt = self.sc(F, 210, 130)
            line(c, self.sc(F, 140, 130), self.sc(F, 120, 0), WHITE, 5, a * 0.5)
            line(c, self.sc(F, 185, 130), self.sc(F, 205, 0), WHITE, 5, a * 0.5)
            rrect(c, l, tp, r - l, bt - tp, 4); c.set_source_rgba(1, 1, 1, 0.06 * a); c.fill()
            poly(c, [(l, tp), (r, tp), (r, bt), (l, bt)], WHITE, 5, a * 0.8, 0.5, close=True)
            n = st['i'] if st['act'] else (st['i'] if st['k'] == 'M' else 6)
            for j in range(max(0, n - 14), n):
                u = (j * 0.37) % 1; v = (j * 0.61) % 1
                p0 = self.sc(F, 120 + 60 * v, 140 + 100 * u)
                line(c, p0, (p0[0] + 26 * s, p0[1] - 8 * s), col, 5, a * 0.9, 1.0)
            return
        hx, hy = pose['hand']
        line(c, (hx, hy), (hx - 16 * s, hy + 28 * s), col, 4, a, 1.0)

class Chop(Act):
    glyph = (130, 220)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        lift = 0.5 + 0.5 * math.cos(2 * math.pi * 3 * f) if act else 0.4
        hip = (0, 146); S = self.S(hip, 0.25)
        return self.b(F, hip, 0.25, 0.65, [(12, 0), (-8, 0)], [(92 + 6 * f * act, 118 + 34 * lift), (136, 106)], epick=('down', 'down'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            l, ty = self.sc(F, 45, 96); r, _ = self.sc(F, 175, 96)
            line(c, (l, ty), (r, ty), WHITE, 7, a * 0.8)
            line(c, (l + 8, ty), (l + 8, F - 2), WHITE, 5, a * 0.45); line(c, (r - 8, ty), (r - 8, F - 2), WHITE, 5, a * 0.45)
            line(c, self.sc(F, 70, 100), self.sc(F, 165, 100), WHITE, 5, a * 0.5)
            line(c, self.sc(F, 105, 104), self.sc(F, 150, 104), col, 8, a, 1.2)
            return
        hx, hy = pose['hand']
        line(c, (hx, hy), (hx + 2 * s, hy + 26 * s), col, 5, a, 1.0, core=mix(col, WHITE, 0.6))
        if st['act'] and (0.5 + 0.5 * math.cos(2 * math.pi * 3 * st['f'])) < 0.15:
            light(c, (hx, hy + 30 * s), 60, col, 0.3 * a)

class Shower(Act):
    static = True
    glyph = (130, 200)
    def pose(self, F, st):
        sh = (1.5 + 4 * st.get('hold', 0)) * math.sin(st['t'] * 2.3)
        hip = (sh * 0.5, 146); S = self.S(hip, 0.0)
        return self.b(F, hip, 0.0 + sh * 0.004, 0.05, [(10, 0), (-8, 0)], [(S[0] - 6 + sh, S[1] - 14), (S[0] + 12 + sh, S[1] - 12)], epick=('fwd', 'fwd'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if front:
            for j in range(12):
                x = 10 + (j * 13) % 90 - 40
                y = 300 - ((st['t'] * 9 + j * 47) % 290)
                p0 = self.sc(F, x, y); p1 = self.sc(F, x - 2, y - 18)
                line(c, p0, p1, col, 3, a * 0.8, 1.0)
            return
        poly(c, [self.sc(F, -90, 330), self.sc(F, 10, 330), self.sc(F, 10, 312)], WHITE, 5, a * 0.7)
        line(c, self.sc(F, -10, 310), self.sc(F, 30, 310), col, 7, a, 1.2)
        light(c, self.sc(F, 10, 150), 200, col, 0.08 * a)

# ======================= FLOOR / LYING =======================
class Situp(Act):
    X0, s, lw, kind = 560, 1.15, 11, 'lie'
    glyph = (40, 180)
    def pose(self, F, st):
        p = self.p(st)
        hip = (0, 12); ta = lerp(1.47, -0.3, p); S = self.S(hip, ta); hd = self.head(S, ta + 0.1)
        hn = (hd[0] + 6 * math.cos(ta), hd[1] - 4); hf = (hd[0] + 10 * math.cos(ta), hd[1] - 2)
        return self.b(F, hip, ta, ta + 0.1, [(-108, 4), (-100, 4)], [hn, hf], kpick=('up', 'up'), epick=('up', 'up'))

class Bench(Act):
    X0, s, lw, kind = 470, 1.1, 11, 'lie'
    glyph = (120, 230)
    def pose(self, F, st):
        p = self.p(st)
        hip = (0, 58); S = (112, 62)
        hn = (S[0] - 4, S[1] + 24 + 88 * (1 - p)); hf = (hn[0] + 4, hn[1])
        return self.b(F, hip, 1.53, 1.6, [(-92, 0), (-84, 0)], [hn, hf], shoulder=S, kpick=('up', 'up'), epick=('back', 'back'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            l, ty = self.sc(F, -30, 52); r, _ = self.sc(F, 160, 52)
            line(c, (l, ty), (r, ty), WHITE, 8, a * 0.8)
            line(c, (l + 10, ty), (l + 10, F - 2), WHITE, 5, a * 0.45); line(c, (r - 10, ty), (r - 10, F - 2), WHITE, 5, a * 0.45)
            return
        hx, hy = pose['hand']
        c.new_path(); c.arc(hx, hy, 30 * s, 0, 6.29); c.set_source_rgba(*col, 0.25 * a); c.fill()
        circle(c, (hx, hy), 30 * s, col, 6, a, 1.2); circle(c, (hx, hy), 6, WHITE, 4, a)

class Plank(Act):
    X0, s, lw, kind, static = 425, 1.3, 12, 'prone', True
    glyph = (200, 160)
    def body(self, F, st, knee_drive=0.0, far_drive=0.0):
        sh = (1 + 4 * st.get('hold', 0)) * math.sin(st['t'] * 2.1) if self.static else 0
        Sh = 110 + sh
        L = THIGH + SHIN + TORSO
        bx = math.sqrt(L * L - (Sh - 3) ** 2)
        foot = (0, 3); S = (bx, Sh)
        ux, uy = (S[0] - foot[0]) / L, (S[1] - foot[1]) / L
        hip = (ux * (THIGH + SHIN), 3 + uy * (THIGH + SHIN))
        knee = (ux * SHIN, 3 + uy * SHIN)
        hand = (bx + 6, 3)
        feet = [foot, foot]; knees = [knee, knee]
        if knee_drive or far_drive:
            for j, d in enumerate((knee_drive, far_drive)):
                ft = (lerp(0, hip[0] - 20, d), 3 + 26 * math.sin(math.pi * d))
                kn, ft2 = ik(hip, ft, THIGH, SHIN, 'down')
                feet[j] = ft2; knees[j] = kn
        return self.b(F, hip, math.atan2(S[0] - hip[0], S[1] - hip[1]), 1.75, feet, [hand, (hand[0] + 6, 3)], shoulder=S, knees=knees, epick=('back', 'back'))
    def pose(self, F, st):
        return self.body(F, st)

class Climbers(Plank):
    static = False
    def pose(self, F, st):
        if not st['act']: return self.body(F, st)
        f = st['f']
        return self.body(F, st, max(0, math.sin(2 * math.pi * f)), max(0, -math.sin(2 * math.pi * f)))

class Pullup(Act):
    X0, s, lw, kind = 520, 0.62, 10, 'stand'
    glyph = (120, 300)
    BAR = 335
    def pose(self, F, st):
        p = self.p(st)
        if st['k'] == 'M' and st.get('quit'):
            pass
        Sh = lerp(self.BAR - 112, self.BAR - 30, p)
        S = (-8, Sh); hip = (-12, Sh - TORSO)
        return self.b(F, hip, math.atan2(S[0] - hip[0], S[1] - hip[1]), 0.0, [(hip[0] - 34, hip[1] - 128), (hip[0] - 26, hip[1] - 130)], [(2, self.BAR), (12, self.BAR)], shoulder=S, kpick=('fwd', 'fwd'), epick=('fwd', 'fwd'))
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']
        line(c, self.sc(F, -70, self.BAR), self.sc(F, 80, self.BAR), WHITE, 7, a * 0.85)
        line(c, self.sc(F, -70, self.BAR), self.sc(F, -70, 0), WHITE, 5, a * 0.35)
        line(c, self.sc(F, 80, self.BAR), self.sc(F, 80, 0), WHITE, 5, a * 0.35)

class Dips(Act):
    X0, s, lw, kind = 520, 0.7, 10, 'stand'
    glyph = (100, 300)
    BAR = 160
    def pose(self, F, st):
        p = self.p(st)
        Sh = lerp(self.BAR + 108, self.BAR + 45, p)
        S = (-6 + 10 * p, Sh); hip = (S[0] - 14 - 8 * p, Sh - TORSO)
        return self.b(F, hip, math.atan2(S[0] - hip[0], S[1] - hip[1]), 0.15 + 0.2 * p, [(hip[0] - 50, hip[1] - 100), (hip[0] - 44, hip[1] - 102)], [(4, self.BAR), (10, self.BAR)], shoulder=S, kpick=('fwd', 'fwd'), epick=('back', 'back'))
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        line(c, self.sc(F, -60, self.BAR), self.sc(F, 70, self.BAR), WHITE, 7, a * 0.85)
        line(c, self.sc(F, -50, self.BAR), self.sc(F, -50, 0), WHITE, 5, a * 0.4)
        line(c, self.sc(F, 60, self.BAR), self.sc(F, 60, 0), WHITE, 5, a * 0.4)

class Handstand(Act):
    X0, s, lw, kind, static = 520, 0.6, 10, 'lie', True
    glyph = (90, 300)
    def pose(self, F, st):
        wb = (2 + 9 * st.get('hold', 0)) * math.sin(st['t'] * 0.9)
        S = (6 + wb * 0.3, 112); hip = (8 + wb, 224)
        f1 = (hip[0] + 55 + wb, hip[1] + 138); f2 = (hip[0] - 55 + wb, hip[1] + 138)
        k1 = ((hip[0] + f1[0]) / 2, (hip[1] + f1[1]) / 2); k2 = ((hip[0] + f2[0]) / 2, (hip[1] + f2[1]) / 2)
        return self.b(F, hip, math.pi, math.pi, [f1, f2], [(0, 2), (14, 2)], shoulder=S, knees=[k1, k2], epick=('fwd', 'fwd'))
    def quit(self, F, st):
        return self.b(F, (60, 12), -1.5, -1.6, [(200, 4), (190, 4)], [(-20, 14), (-10, 14)], kpick=('up', 'up'))

class Bike(Act):
    X0, s, lw, kind = 520, 0.75, 10, 'stand'
    glyph = (60, 330)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        an = -2 * math.pi * f if act else -0.6
        cr = (0, 45)
        f1 = (cr[0] + 22 * math.cos(an), cr[1] + 22 * math.sin(an)); f2 = (cr[0] - 22 * math.cos(an), cr[1] - 22 * math.sin(an))
        hip = (-22, 150)
        return self.b(F, hip, 0.62, 0.3, [f1, f2], [(70, 166), (74, 164)], kpick=('fwd', 'fwd'), epick=('down', 'down'))
    def quit(self, F, st):
        return self.b(F, (-22, 150), 1.05, 1.6, [(18, 30), (-18, 60)], [(70, 166), (74, 164)], kpick=('fwd', 'fwd'))
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']; s = self.s
        floor_dashes(c, F, st['act'], st['t'], 12, col, a)
        rot = st['t'] * 0.35 if st['act'] else 0
        for wx in (-78, 96):
            cc = self.sc(F, wx, 44)
            circle(c, cc, 42 * s, col, 6, a, 1.0)
            for j in range(3):
                an = rot + j * math.pi / 3
                line(c, (cc[0] - 38 * s * math.cos(an), cc[1] - 38 * s * math.sin(an)), (cc[0] + 38 * s * math.cos(an), cc[1] + 38 * s * math.sin(an)), WHITE, 2, a * 0.4, 0.2)
        poly(c, [self.sc(F, -78, 44), self.sc(F, 0, 45), self.sc(F, -20, 140), self.sc(F, -78, 44)], WHITE, 5, a * 0.8)
        poly(c, [self.sc(F, -20, 140), self.sc(F, 72, 150), self.sc(F, 0, 45)], WHITE, 5, a * 0.8)
        poly(c, [self.sc(F, 96, 44), self.sc(F, 72, 150), self.sc(F, 66, 170), self.sc(F, 80, 172)], WHITE, 5, a * 0.8)
        line(c, self.sc(F, -36, 146), self.sc(F, -6, 146), WHITE, 7, a)

class Row(Act):
    X0, s, lw, kind = 470, 1.0, 11, 'stool'
    glyph = (230, 160)
    def drive(self, st):
        if not st['act']: return 0.0
        f = st['f']
        return ease_in_out(f / 0.45) if f < 0.45 else 1 - ease_in_out((f - 0.45) / 0.55)
    def pose(self, F, st):
        d = self.drive(st)
        sx = lerp(48, 2, d); hip = (sx, 32); ta = lerp(0.45, -0.35, d); S = self.S(hip, ta)
        catch = (140, 78); fin = (S[0] + 30, S[1] - 42)
        hn = (lerp(catch[0], fin[0], d), lerp(catch[1], fin[1], d))
        return self.b(F, hip, ta, ta * 0.3, [(150, 30), (146, 30)], [hn, (hn[0] + 2, hn[1] + 2)], kpick=('up', 'up'), epick=('down', 'down'))
    def quit(self, F, st):
        return self.b(F, (20, 32), -0.75, -0.9, [(150, 30), (146, 30)], [(40, 40), (46, 40)], kpick=('up', 'up'))
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            line(c, self.sc(F, -90, 18), self.sc(F, 200, 18), WHITE, 6, a * 0.7)
            line(c, self.sc(F, 150, 18), self.sc(F, 160, 46), WHITE, 6, a * 0.7)
            fw = self.sc(F, 225, 55)
            circle(c, fw, 32 * s, col, 6, a, 1.0 + 0.8 * self.drive(st))
            line(c, self.sc(F, 200, 18), self.sc(F, 225, 25), WHITE, 5, a * 0.6)
            hp = pose['hip']
            line(c, (hp[0] - 22 * s, hp[1] + 6 * s), (hp[0] + 22 * s, hp[1] + 6 * s), WHITE, 7, a)
            return
        hx, hy = pose['hand']; fw = self.sc(F, 225, 55)
        line(c, (hx, hy), fw, WHITE, 2, a * 0.6, 0.3)
        line(c, (hx, hy - 10 * s), (hx, hy + 10 * s), col, 6, a, 1.2)

class Kneel(Act):
    X0, s, lw, kind = 500, 0.95, 11, 'kneel'
    def kneel(self, F, ta, ha, hands, epick=('down', 'down')):
        return self.b(F, (0, 80), ta, ha, [(-72, 6), (-66, 6)], hands, knees=[(0, 6), (-6, 6)], epick=epick)

class Hammer(Kneel):
    glyph = (130, 200)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        S = self.S((0, 80), 0.45)
        up = (S[0] + 22, S[1] + 52); hit = (98, 54)
        if not act: hn = (S[0] + 40, S[1] - 30)
        elif f < 0.6: hn = (lerp(hit[0], up[0], ease_out(f / 0.6)), lerp(hit[1], up[1], ease_out(f / 0.6)))
        elif f < 0.72: e = (f - 0.6) / 0.12; hn = (lerp(up[0], hit[0], e * e), lerp(up[1], hit[1], e * e))
        else: hn = hit
        return self.kneel(F, 0.45, 0.8, [hn, (114, 36)])
    def props(self, c, F, st, a, pose, front=False):
        if a <= 0.01: return
        col = st['col']; s = self.s
        if not front:
            line(c, self.sc(F, 70, 6), self.sc(F, 190, 6), WHITE, 8, a * 0.7)
            n = st['i'] % 5
            for j in range(n):
                q = self.sc(F, 150 + j * 9, 10); c.set_source_rgba(*col, 0.8 * a); c.arc(q[0], q[1], 3, 0, 6.29); c.fill()
            prog = clamp((st['f'] - 0.6) / 0.15) if st['act'] else 0
            nh = 22 * (1 - prog * 0.8)
            line(c, self.sc(F, 120, 10), self.sc(F, 120, 10 + nh), WHITE, 4, a)
            if st['act'] and 0.7 < st['f'] < 0.85: light(c, self.sc(F, 120, 14), 80, col, 0.4 * a)
            return
        hx, hy = pose['hand']; ex, ey = pose['elbow']
        dx, dy = hx - ex, hy - ey; d = math.hypot(dx, dy) or 1
        tip = (hx + dx / d * 34 * s, hy + dy / d * 34 * s)
        line(c, (hx, hy), tip, WHITE, 5, a)
        nx, ny = -dy / d, dx / d
        line(c, (tip[0] - nx * 12 * s, tip[1] - ny * 12 * s), (tip[0] + nx * 12 * s, tip[1] + ny * 12 * s), col, 9, a, 1.2)

class Garden(Kneel):
    glyph = (150, 160)
    def spot(self, j):
        return 95 + 26 * (j % 6)
    def pose(self, F, st):
        f, act = st['f'], st['act']
        S = self.S((0, 80), 0.55)
        if not act: hn = (S[0] + 40, S[1] - 40)
        else:
            x = self.spot(st['i'])
            d = math.sin(math.pi * clamp((f - 0.1) / 0.6))
            hn = (lerp(S[0] + 40, x, d), lerp(S[1] - 40, 14, d))
        return self.kneel(F, 0.55, 0.9, [hn, (60, 60)])
    def props(self, c, F, st, a, pose, front=False):
        if front or a <= 0.01: return
        col = st['col']; s = self.s
        line(c, self.sc(F, 80, 4), self.sc(F, 250, 4), (0.6, 0.45, 0.3), 9, a * 0.8, 0.4)
        i = st['i']
        for j in range(max(0, i - 5), i):
            age = i - j + (st['f'] if st['act'] else 0)
            g = clamp(age / 3)
            base = self.sc(F, self.spot(j), 8)
            top = (base[0], base[1] - 34 * s * g)
            line(c, base, top, col, 4, a, 1.0)
            if g > 0.4:
                line(c, top, (top[0] + 10 * s, top[1] - 6 * s), col, 4, a, 1.0)
                line(c, top, (top[0] - 10 * s, top[1] - 6 * s), col, 4, a, 1.0)

class Stretch(Act):
    glyph = (60, 300)
    def pose(self, F, st):
        p = self.p(st)
        hip = (-55 * p, 146 - 6 * p); ta = 2.25 * p; S = self.S(hip, ta)
        phi = lerp(0.05, math.pi - 0.05, p)
        hd = ang_pt(S, phi, 114); hd = (hd[0], max(6, hd[1]))
        return self.b(F, hip, ta, ta + 0.15, [(2, 0), (-6, 0)], [hd, (hd[0] - 4, hd[1])], epick=('down', 'down'))

ACTS = {
    'laptop': Laptop, 'piano': Piano, 'writing': Writing, 'chess': Chess, 'flash': Flashcards,
    'guitar': Guitar, 'drums': Drums, 'violin': Violin, 'mic': Mic, 'meditate': Meditate,
    'curl': Curl, 'press': Press, 'box': Box, 'bag': Bag, 'jacks': Jacks, 'deadlift': Deadlift,
    'kettlebell': Kettlebell, 'wallsit': WallSit, 'lunge': Lunge, 'boxjump': BoxJump, 'water': Water,
    'hoop': Hoop, 'dribble': Dribble, 'kickups': Kickups, 'juggle': Juggle, 'tennis': Tennis,
    'archery': Archery, 'golf': Golf, 'walk': Walk, 'hike': Hike, 'easel': Easel, 'chop': Chop,
    'shower': Shower, 'situp': Situp, 'bench': Bench, 'plank': Plank, 'climbers': Climbers,
    'pullup': Pullup, 'dips': Dips, 'handstand': Handstand, 'bike': Bike, 'row': Row,
    'hammer': Hammer, 'garden': Garden, 'stretch': Stretch,
}
