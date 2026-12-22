# Glow Stick Motivation - batch engine. Same style/timeline as tools/render.py,
# with the concept (numbers, texts, activity animation) loaded from a JSON config.
import math, sys, os, json, subprocess, random
import cairocffi as cairo


W, H, FPS = 1080, 1920, 30
N = 660
WHITE = (1, 1, 1)
COL = {'M': (1.0, 0.76, 0.22), 'D': (0.45, 0.82, 1.0), 'O': (1.0, 0.16, 0.2)}
NAMES = {'M': 'MOTIVATION', 'D': 'DISCIPLINE', 'O': 'OBSESSION'}
LANE_X, LANE_W, LANE_H = 40, 1000, 370
LANE_Y = {'M': 440, 'D': 830, 'O': 1220}
DLG_X, DLG_MAXW = 785, 430

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease_out(t): t = clamp(t); return 1 - (1 - t) ** 3
def ease_in_out(t): t = clamp(t); return t * t * (3 - 2 * t)
def ease_out_back(t, s=1.7): t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1
def lerp(a, b, t): return a + (b - a) * t
def mix(c, d, t): return tuple(lerp(a, b, t) for a, b in zip(c, d))
def P1(f): return 0.5 - 0.5 * math.cos(2 * math.pi * f)

def lerp_pose(p, q, t):
    return {k: (lerp(p[k][0], q[k][0], t), lerp(p[k][1], q[k][1], t)) for k in p if k in q}

def rrect(ctx, x, y, w, h, r):
    ctx.new_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0); ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi); ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    ctx.close_path()

def glow_stroke(ctx, path_fn, color, width, alpha=1.0, glow=1.0, core=None):
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    for wm, a in ((5.5, 0.045), (3.2, 0.09), (1.9, 0.2)):
        ctx.set_source_rgba(*color, a * alpha * glow); ctx.set_line_width(width * wm); path_fn(); ctx.stroke()
    ctx.set_source_rgba(*(core or mix(color, WHITE, 0.75)), alpha); ctx.set_line_width(width); path_fn(); ctx.stroke()

def text_width(ctx, s, size, font='Anton', weight=cairo.FONT_WEIGHT_NORMAL):
    ctx.save(); ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, weight); ctx.set_font_size(size)
    w = ctx.text_extents(s)[2]; ctx.restore(); return w

def text(ctx, s, x, y, size, color, font='Anton', align='center', alpha=1.0, glow=0.0, scale=1.0, weight=cairo.FONT_WEIGHT_NORMAL, maxw=None):
    if alpha <= 0.003: return
    if maxw:
        tw0 = text_width(ctx, s, size, font, weight)
        if tw0 > maxw: size = size * maxw / tw0
    ctx.save(); ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, weight); ctx.set_font_size(size)
    xb, yb, tw, th, xa, ya = ctx.text_extents(s)
    ctx.translate(x, y); ctx.scale(scale, scale)
    ox = -(xb + tw / 2) if align == 'center' else (-(xb + tw) if align == 'right' else -xb)
    oy = -(yb + th / 2)
    if glow > 0:
        for wm, a in ((size * 0.28, 0.05), (size * 0.15, 0.1), (size * 0.07, 0.18)):
            ctx.new_path(); ctx.move_to(ox, oy); ctx.text_path(s)
            ctx.set_source_rgba(*color, a * glow * alpha); ctx.set_line_width(wm); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke()
    ctx.new_path(); ctx.move_to(ox, oy); ctx.text_path(s); ctx.set_source_rgba(*color, alpha); ctx.fill()
    ctx.restore(); return tw

# ---------------- skeleton ----------------
THIGH, SHIN, TORSO, NECK, HR, UA, FA = 75.0, 75.0, 112.0, 12.0, 24.0, 58.0, 58.0

def ik(a, b, L1, L2, pick):
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = math.hypot(dx, dy)
    base = math.atan2(dy, dx)
    if d >= L1 + L2 - 0.01:
        j = (a[0] + L1 * math.cos(base), a[1] + L1 * math.sin(base))
        e = (a[0] + (L1 + L2 - 0.01) * math.cos(base), a[1] + (L1 + L2 - 0.01) * math.sin(base))
        return j, e
    d = max(d, abs(L1 - L2) + 0.01)
    c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1); ang = math.acos(c)
    cs = [(a[0] + L1 * math.cos(base + s * ang), a[1] + L1 * math.sin(base + s * ang)) for s in (1, -1)]
    key = {'fwd': lambda p: p[0], 'back': lambda p: -p[0], 'down': lambda p: -p[1], 'up': lambda p: p[1]}[pick]
    return max(cs, key=key), b

class Fig:
    """builds a pose in raw units (x right, h up) and maps it to the lane"""
    def __init__(self, X0, s):
        self.X0, self.s = X0, s
    def scr(self, F, p):
        return (self.X0 + p[0] * self.s, F - p[1] * self.s)
    def build(self, F, hip, ta, ha, feet, hands, kpick=('fwd', 'fwd'), epick=('down', 'down'), shoulder=None, elbows=None, knees=None):
        S = shoulder or (hip[0] + TORSO * math.sin(ta), hip[1] + TORSO * math.cos(ta))
        head = (S[0] + (NECK + HR) * math.sin(ha), S[1] + (NECK + HR) * math.cos(ha))
        out = {'hip': hip, 'shoulder': S, 'head': head}
        for i, ft in enumerate(feet):
            if knees and knees[i] is not None:
                kn, f2 = knees[i], ft
            else:
                kn, f2 = ik(hip, ft, THIGH, SHIN, kpick[i])
            out['knee' if i == 0 else 'knee2'] = kn; out['foot' if i == 0 else 'foot2'] = f2
        for i, hd in enumerate(hands):
            if elbows and elbows[i] is not None:
                el, h2 = elbows[i], hd
            else:
                el, h2 = ik(S, hd, UA, FA, epick[i])
            out['elbow' if i == 0 else 'elbow2'] = el; out['hand' if i == 0 else 'hand2'] = h2
        r = {k: self.scr(F, v) for k, v in out.items()}
        r['_hr'] = (HR * self.s, 0)
        return r
    def arm_from(self, S, ang_upper, ang_lower):
        """explicit arm: angles measured from straight down, positive = forward (+x)"""
        E = (S[0] + UA * math.sin(ang_upper), S[1] - UA * math.cos(ang_upper))
        Hd = (E[0] + FA * math.sin(ang_lower), E[1] - FA * math.cos(ang_lower))
        return E, Hd

def draw_figure(ctx, P, alpha=1.0, arm_col=None, arm_glow=1.0, far_alpha=0.42, lw=12):
    if alpha <= 0.01: return
    hr = P.get('_hr', (31, 0))[0]
    hx, hy = P['head']; sx, sy = P['shoulder']
    dx, dy = hx - sx, hy - sy; d = math.hypot(dx, dy) or 1
    neck = (sx + dx / d * max(0, d - hr), sy + dy / d * max(0, d - hr))
    def path(*pts):
        def f():
            ctx.new_path(); ctx.move_to(*pts[0])
            for q in pts[1:]: ctx.line_to(*q)
        return f
    if 'foot2' in P:
        glow_stroke(ctx, path(P['foot2'], P['knee2'], P['hip']), WHITE, lw - 1, alpha * far_alpha)
    if 'hand2' in P:
        if arm_col:
            glow_stroke(ctx, path(P['shoulder'], P['elbow2'], P['hand2']), arm_col, lw - 1, alpha * max(far_alpha, 0.45), glow=arm_glow, core=mix(arm_col, WHITE, 0.2))
        else:
            glow_stroke(ctx, path(P['shoulder'], P['elbow2'], P['hand2']), WHITE, lw - 1, alpha * far_alpha)
    glow_stroke(ctx, path(P['foot'], P['knee'], P['hip'], P['shoulder'], neck), WHITE, lw, alpha)
    def head():
        ctx.new_path(); ctx.arc(hx, hy, max(8, hr - 4), 0, 2 * math.pi)
    glow_stroke(ctx, head, WHITE, lw - 1, alpha)
    head(); ctx.set_source_rgba(*mix(WHITE, WHITE, 0.75), alpha); ctx.fill()
    if arm_col:
        glow_stroke(ctx, path(P['shoulder'], P['elbow'], P['hand']), arm_col, lw, alpha, glow=arm_glow * 1.8, core=mix(arm_col, WHITE, 0.35))
    else:
        glow_stroke(ctx, path(P['shoulder'], P['elbow'], P['hand']), WHITE, lw, alpha)

def line(ctx, a, b, col=WHITE, w=6, alpha=1.0, glow=0.6, core=None):
    def f(): ctx.new_path(); ctx.move_to(*a); ctx.line_to(*b)
    glow_stroke(ctx, f, col, w, alpha, glow, core)

def poly(ctx, pts, col=WHITE, w=6, alpha=1.0, glow=0.6, close=False, core=None):
    def f():
        ctx.new_path(); ctx.move_to(*pts[0])
        for q in pts[1:]: ctx.line_to(*q)
        if close: ctx.close_path()
    glow_stroke(ctx, f, col, w, alpha, glow, core)

def circle(ctx, c, r, col=WHITE, w=6, alpha=1.0, glow=0.8, fill=None):
    def f(): ctx.new_path(); ctx.arc(c[0], c[1], r, 0, 2 * math.pi)
    glow_stroke(ctx, f, col, w, alpha, glow)
    if fill is not None:
        f(); ctx.set_source_rgba(*col, fill * alpha); ctx.fill()

def ball(ctx, c, r, col, alpha):
    g = cairo.RadialGradient(c[0], c[1], 0, c[0], c[1], r * 3)
    g.add_color_stop_rgba(0, *col, 0.35 * alpha); g.add_color_stop_rgba(1, *col, 0)
    ctx.set_source(g); ctx.arc(c[0], c[1], r * 3, 0, 6.29); ctx.fill()
    ctx.new_path(); ctx.arc(c[0], c[1], r, 0, 6.29); ctx.set_source_rgba(*mix(col, WHITE, 0.55), alpha); ctx.fill()

def light(ctx, c, r, col, a):
    if a <= 0.01: return
    g = cairo.RadialGradient(c[0], c[1], 0, c[0], c[1], r)
    g.add_color_stop_rgba(0, *col, a); g.add_color_stop_rgba(1, *col, 0)
    ctx.set_source(g); ctx.rectangle(c[0] - r, c[1] - r, 2 * r, 2 * r); ctx.fill()

def phone_sit(fig, F, t):
    """generic couch/phone pose at the activity's own scale (Motivation after quitting)"""
    bob = math.sin(t * 0.08) * 1.5
    fig = Fig(560, fig.s)
    hip = (-60, 14)
    S = (hip[0] - 25, hip[1] + TORSO * 0.96 - bob)
    hd = (S[0] + 55, S[1] - 25 - bob * 0.5)
    p = fig.build(F, hip, -0.22, 0.35, [(165, 4), (150, 4)], [hd, (hd[0] + 8, hd[1] - 4)], kpick=('up', 'up'), epick=('down', 'down'), shoulder=S)
    return p

def draw_phone(ctx, pose, alpha, s=1.0):
    if alpha <= 0.01: return
    hx, hy = pose['hand']
    light(ctx, (hx - 10, hy - 30), 120 * s, (0.55, 0.75, 1.0), 0.22 * alpha)
    ctx.save(); ctx.translate(hx + 6 * s, hy - 14 * s); ctx.rotate(-0.5)
    rrect(ctx, -14 * s, -26 * s, 28 * s, 52 * s, 6 * s); ctx.set_source_rgba(0.75, 0.88, 1.0, alpha); ctx.fill()
    ctx.restore()

