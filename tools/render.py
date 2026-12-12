import math, sys, subprocess, random
import cairocffi as cairo
import numpy as np

W, H, FPS = 1080, 1920, 30
N = 660  # 22 s

WHITE = (1, 1, 1)
COL = {
    'M': (1.0, 0.76, 0.22),   # motivation amber
    'D': (0.45, 0.82, 1.0),   # discipline cyan
    'O': (1.0, 0.16, 0.2),    # obsession red
}
NAMES = {'M': 'MOTIVATION', 'D': 'DISCIPLINE', 'O': 'OBSESSION'}
LANE_X, LANE_W, LANE_H = 40, 1000, 370
LANE_Y = {'M': 440, 'D': 830, 'O': 1220}
FOOT_X = 425
SC = 1.3

# ---------------- helpers ----------------
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))

def ease_out(t):
    t = clamp(t); return 1 - (1 - t) ** 3

def ease_in_out(t):
    t = clamp(t); return t * t * (3 - 2 * t)

def ease_out_back(t, s=1.7):
    t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1

def lerp(a, b, t):
    return a + (b - a) * t

def lerp_pose(p, q, t):
    return {k: (lerp(p[k][0], q[k][0], t), lerp(p[k][1], q[k][1], t)) for k in p}

def mix(c, d, t):
    return tuple(lerp(a, b, t) for a, b in zip(c, d))

def rrect(ctx, x, y, w, h, r):
    ctx.new_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    ctx.close_path()

def glow_stroke(ctx, path_fn, color, width, alpha=1.0, glow=1.0, core=None):
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    for wm, a in ((5.5, 0.045), (3.2, 0.09), (1.9, 0.2)):
        ctx.set_source_rgba(*color, a * alpha * glow)
        ctx.set_line_width(width * wm); path_fn(); ctx.stroke()
    ctx.set_source_rgba(*(core or mix(color, WHITE, 0.75)), alpha)
    ctx.set_line_width(width); path_fn(); ctx.stroke()

def text(ctx, s, x, y, size, color, font='Anton', align='center', alpha=1.0, glow=0.0, scale=1.0, weight=cairo.FONT_WEIGHT_NORMAL):
    if alpha <= 0.003:
        return
    ctx.save()
    ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, weight)
    ctx.set_font_size(size)
    xb, yb, tw, th, xa, ya = ctx.text_extents(s)
    ctx.translate(x, y); ctx.scale(scale, scale)
    if align == 'center':
        ox = -(xb + tw / 2)
    elif align == 'right':
        ox = -(xb + tw)
    else:
        ox = -xb
    oy = -(yb + th / 2)  # vertically centered on y
    if glow > 0:
        for wm, a in ((size * 0.28, 0.05), (size * 0.15, 0.1), (size * 0.07, 0.18)):
            ctx.new_path(); ctx.move_to(ox, oy); ctx.text_path(s)
            ctx.set_source_rgba(*color, a * glow * alpha); ctx.set_line_width(wm)
            ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke()
    ctx.new_path(); ctx.move_to(ox, oy); ctx.text_path(s)
    ctx.set_source_rgba(*color, alpha); ctx.fill()
    ctx.restore()
    return tw

# ---------------- poses ----------------
A_UP, A_LO = 62.0*SC, 62.0*SC
L_BODY = 262.0*SC
HEAD_R = 24.0*SC

def ik_elbow(S, Hh, floor=None):
    dx, dy = Hh[0] - S[0], Hh[1] - S[1]
    d = math.hypot(dx, dy); d = min(d, A_UP + A_LO - 0.5)
    base = math.atan2(dy, dx)
    c = clamp((A_UP ** 2 + d ** 2 - A_LO ** 2) / (2 * A_UP * d), -1, 1)
    ang = math.acos(c)
    cands = [(S[0] + A_UP * math.cos(base + s * ang), S[1] + A_UP * math.sin(base + s * ang)) for s in (1, -1)]
    return min(cands, key=lambda e: e[0])  # elbow points back toward feet

def pushup_pose(floor, p):
    """p: 0 = arms straight (top), 1 = chest near floor"""
    h_up, h_dn = A_UP + A_LO - 8, 74.0*SC
    h = lerp(h_up, h_dn, p)
    fx = FOOT_X
    sx = fx + math.sqrt(L_BODY ** 2 - h ** 2)
    S = (sx, floor - h)
    hand_x = fx + math.sqrt(L_BODY ** 2 - h_dn ** 2) + 20
    Hh = (hand_x, floor - 3)
    E = ik_elbow(S, Hh, floor)
    F = (fx, floor - 4)
    ux, uy = (S[0] - F[0]) / L_BODY, (S[1] - F[1]) / L_BODY
    # head slightly lifted relative to body line
    hx, hy = ux * 0.97 - uy * -0.0, uy - 0.12
    n = math.hypot(hx, hy); hx, hy = hx / n, hy / n
    head = (S[0] + hx * (14*SC + HEAD_R), S[1] + hy * (14*SC + HEAD_R))
    return {
        'foot': F,
        'knee': (F[0] + ux * L_BODY * 0.3, F[1] + uy * L_BODY * 0.3),
        'hip': (F[0] + ux * L_BODY * 0.56, F[1] + uy * L_BODY * 0.56),
        'shoulder': S, 'head': head, 'elbow': E, 'hand': Hh,
    }

def lying_pose(floor):
    fx = FOOT_X
    S = (fx + L_BODY - 2, floor - 15*SC)
    return {
        'foot': (fx, floor - 5), 'knee': (fx + 80*SC, floor - 8*SC), 'hip': (fx + 148*SC, floor - 11*SC),
        'shoulder': S, 'head': (S[0] + 40*SC, floor - HEAD_R - 1),
        'elbow': (S[0] + 52*SC, floor - 7*SC), 'hand': (S[0] + 108*SC, floor - 5*SC),
    }

def sit_pose(floor, t):
    fx = FOOT_X + 10
    bob = math.sin(t * 0.08) * 1.5
    raw = {
        'foot': (300, 5), 'knee': (215, 58), 'hip': (125, 13),
        'shoulder': (98, 136 - bob), 'head': (122, 178 - bob),
        'elbow': (128, 82), 'hand': (178, 108 - bob * 0.5),
    }
    return {k: (fx + v[0] * SC, floor - v[1] * SC) for k, v in raw.items()}

def draw_figure(ctx, pose, alpha=1.0, arm_col=None, arm_glow=1.0, body_col=WHITE):
    if alpha <= 0.01:
        return
    P = pose
    hx, hy = P['head']; sx, sy = P['shoulder']
    dx, dy = hx - sx, hy - sy; d = math.hypot(dx, dy)
    neck = (sx + dx / d * (d - HEAD_R), sy + dy / d * (d - HEAD_R))

    def body():
        ctx.new_path(); ctx.move_to(*P['foot']); ctx.line_to(*P['knee']); ctx.line_to(*P['hip'])
        ctx.line_to(*P['shoulder']); ctx.line_to(*neck)
    def head():
        ctx.new_path(); ctx.arc(hx, hy, HEAD_R - 4, 0, 2 * math.pi)
    def arm():
        ctx.new_path(); ctx.move_to(*P['shoulder']); ctx.line_to(*P['elbow']); ctx.line_to(*P['hand'])

    glow_stroke(ctx, body, body_col, 12, alpha)
    glow_stroke(ctx, head, body_col, 11, alpha)
    # filled head core
    ctx.new_path(); ctx.arc(hx, hy, HEAD_R - 4, 0, 2 * math.pi)
    ctx.set_source_rgba(*mix(body_col, WHITE, 0.75), alpha); ctx.fill()
    if arm_col:
        glow_stroke(ctx, arm, arm_col, 12, alpha, glow=arm_glow * 1.8, core=mix(arm_col, WHITE, 0.35))
    else:
        glow_stroke(ctx, arm, body_col, 12, alpha)

def draw_phone(ctx, pose, alpha):
    if alpha <= 0.01:
        return
    hx, hy = pose['hand']
    # screen light on face
    g = cairo.RadialGradient(hx - 10, hy - 30, 0, hx - 10, hy - 30, 120)
    g.add_color_stop_rgba(0, 0.55, 0.75, 1.0, 0.22 * alpha); g.add_color_stop_rgba(1, 0.55, 0.75, 1.0, 0)
    ctx.set_source(g); ctx.rectangle(hx - 140, hy - 160, 280, 280); ctx.fill()
    ctx.save(); ctx.translate(hx + 6, hy - 14); ctx.rotate(-0.5)
    rrect(ctx, -14, -26, 28, 52, 6)
    ctx.set_source_rgba(0.75, 0.88, 1.0, alpha); ctx.fill()
    ctx.restore()

# ---------------- schedules ----------------
def schedule(t, start, durs):
    """returns (phase p, reps completed, active)"""
    if t < start:
        return 0.0, 0, False
    u = t - start
    for i, d in enumerate(durs):
        if u < d:
            f = u / d
            return 0.5 - 0.5 * math.cos(2 * math.pi * f), i, True
        u -= d
    return 0.0, len(durs), False

M_DURS = [11] * 10 + [17, 26]          # 12 reps, slowing down
M_START = 40
M_END = M_START + sum(M_DURS)          # 190
D1 = (42, [20] * 10)                   # 10 reps
O1 = (40, [14] * 15)                   # 15 reps
D30 = (305, [16] * 13)                 # +13
O30 = (302, [10] * 21)                 # +21

T_DAY1_END, T_TR_END, T_END = 255, 300, 515
M_TOTAL, D_TOT29, O_TOT29 = 47, 290, 1219

def fmt(n):
    return f"{int(n):,}"

# ---------------- static background ----------------
random.seed(7)
PARTS = [(random.uniform(0, W), random.uniform(0, H), random.uniform(1.2, 3.2), random.uniform(0.2, 0.7), random.uniform(0, 6.28)) for _ in range(70)]

def make_bg():
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    c.set_source_rgb(0.022, 0.022, 0.028); c.paint()
    g = cairo.RadialGradient(W / 2, 260, 0, W / 2, 260, 900)
    g.add_color_stop_rgba(0, 0.09, 0.09, 0.11, 1); g.add_color_stop_rgba(1, 0.09, 0.09, 0.11, 0)
    c.set_source(g); c.paint()
    for k, y in LANE_Y.items():
        rrect(c, LANE_X, y, LANE_W, LANE_H, 22)
        c.set_source_rgba(0.045, 0.045, 0.055, 1); c.fill_preserve()
        c.set_source_rgba(1, 1, 1, 0.07); c.set_line_width(2); c.stroke()
        c.save(); rrect(c, LANE_X, y, LANE_W, LANE_H, 22); c.clip()
        # bokeh in lane colour
        rnd = random.Random(hash(k) % 1000)
        for _ in range(9):
            bx, by, br = rnd.uniform(LANE_X + 300, LANE_X + LANE_W), rnd.uniform(y + 30, y + 250), rnd.uniform(18, 60)
            gg = cairo.RadialGradient(bx, by, 0, bx, by, br)
            gg.add_color_stop_rgba(0, *COL[k], 0.07); gg.add_color_stop_rgba(1, *COL[k], 0)
            c.set_source(gg); c.arc(bx, by, br, 0, 6.29); c.fill()
        # floor glow
        fy = y + 305
        gl = cairo.LinearGradient(0, fy - 60, 0, fy + 60)
        gl.add_color_stop_rgba(0, *COL[k], 0); gl.add_color_stop_rgba(0.5, *COL[k], 0.06); gl.add_color_stop_rgba(1, *COL[k], 0)
        c.set_source(gl); c.rectangle(LANE_X, fy - 60, LANE_W, 120); c.fill()
        c.restore()
        # floor line
        lg = cairo.LinearGradient(LANE_X + 330, 0, LANE_X + LANE_W - 20, 0)
        lg.add_color_stop_rgba(0, 1, 1, 1, 0); lg.add_color_stop_rgba(0.25, 1, 1, 1, 0.35)
        lg.add_color_stop_rgba(0.85, 1, 1, 1, 0.35); lg.add_color_stop_rgba(1, 1, 1, 1, 0)
        c.set_source(lg); c.set_line_width(3); c.move_to(LANE_X + 330, fy); c.line_to(LANE_X + LANE_W - 20, fy); c.stroke()
    # vignette
    v = cairo.RadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250)
    v.add_color_stop_rgba(0, 0, 0, 0, 0); v.add_color_stop_rgba(1, 0, 0, 0, 0.7)
    c.set_source(v); c.paint()
    return s

BG = make_bg()

# ---------------- frame ----------------
def counter_value(k, t):
    if k == 'M':
        if t < T_DAY1_END:
            return schedule(t, M_START, M_DURS)[1]
        d = day_at(t)
        return min(M_TOTAL, round(12 + (M_TOTAL - 12) * clamp((d - 1) / 3)))
    s1, s30, tot = (D1, D30, D_TOT29) if k == 'D' else (O1, O30, O_TOT29)
    if t < T_DAY1_END:
        return schedule(t, *s1)[1]
    if t < T_TR_END:
        base = schedule(T_DAY1_END, *s1)[1]
        f = clamp((t - 260) / 32)
        f = f if k == 'D' else f ** 2.2
        return round(lerp(base, tot, f))
    return tot + schedule(t, *s30)[1]

def day_at(t):
    return 1 + 29 * ease_in_out(clamp((t - 260) / 32))

def bump_old(k, t):
    """pop scale when counter increments"""
    v = counter_value(k, t)
    for back in range(0, 7):
        if counter_value(k, t - back - 1) != v if t - back - 1 >= 0 else False:
            return 1 + 0.18 * (1 - back / 7)
        v2 = counter_value(k, t - back - 1) if t - back - 1 >= 0 else v
        if v2 != v:
            break
    return 1.0

def bump(k, t):
    v = counter_value(k, t)
    for b in range(7):
        if t - b - 1 < 0:
            break
        if counter_value(k, t - b) != counter_value(k, t - b - 1):
            return 1 + 0.14 * (1 - b / 7) if t < T_DAY1_END or t >= T_TR_END else 1.0
    return 1.0

def fade_window(t, a, b, fin=8, fout=8):
    return clamp((t - a) / fin) * clamp((b - t) / fout)

LINES = {
    'M': [(40, 88, "LET'S GOOO!"), (200, 252, "I'LL FINISH TOMORROW..."), (318, 395, "NOT TODAY."), (420, 505, "MAYBE NEXT MONDAY.")],
    'D': [(150, 230, "ONE MORE."), (330, 470, "JUST ANOTHER DAY.")],
    'O': [(120, 200, "AGAIN."), (205, 252, "AGAIN."), (340, 500, "NOT DONE YET.")],
}

def draw_frame(t):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    # screen shake on impacts
    shake = 0
    for ti in (6, 300, 522, 547, 572, 602):
        if ti <= t < ti + 10:
            shake = (1 - (t - ti) / 10) * 9
    if shake:
        c.translate(math.sin(t * 2.7) * shake, math.cos(t * 3.1) * shake)
    c.set_source_surface(BG, 0, 0); c.paint()

    # dust
    for (px, py, pr, pa, ph) in PARTS:
        y = (py - t * 0.9 * pa * 2) % H
        x = px + math.sin(t * 0.02 + ph) * 12
        c.set_source_rgba(1, 1, 1, 0.08 * pa + 0.04 * math.sin(t * 0.05 + ph) ** 2)
        c.arc(x, y, pr, 0, 6.29); c.fill()

    intro = ease_out(t / 26)
    ff = 1.0 if T_DAY1_END <= t < T_TR_END else 0.0  # fast-forward flag

    for k in ('M', 'D', 'O'):
        y0 = LANE_Y[k]; floor = y0 + 305; col = COL[k]
        la = clamp((t - 8 - {'M': 0, 'D': 5, 'O': 10}[k]) / 16)
        if la <= 0:
            continue
        c.save()
        c.translate(0, (1 - ease_out(la)) * 60)
        rrect(c, LANE_X, y0, LANE_W, LANE_H, 22); c.clip()
        # label
        c.set_source_rgba(*col, la); c.arc(LANE_X + 42, y0 + 48, 9, 0, 6.29); c.fill()
        c.set_source_rgba(*col, 0.25 * la); c.arc(LANE_X + 42, y0 + 48, 17, 0, 6.29); c.fill()
        text(c, NAMES[k], LANE_X + 64, y0 + 48, 34, col, font='Oswald', align='left', alpha=la, glow=0.6, weight=cairo.FONT_WEIGHT_BOLD)
        # counter
        val = counter_value(k, t)
        text(c, fmt(val), LANE_X + 36, y0 + 150, 112, col, align='left', alpha=la, glow=1.0, scale=bump(k, t))
        lab = 'REPS TODAY' if t < T_DAY1_END + 8 else 'TOTAL REPS'
        lab_a = la * (1 - 0.8 * fade_window(t, T_DAY1_END, T_DAY1_END + 16, 8, 8))
        text(c, lab, LANE_X + 40, y0 + 232, 26, (0.75, 0.75, 0.8), font='Oswald', align='left', alpha=lab_a)
        if k == 'M' and t >= 286:
            qa = clamp((t - 286) / 10)
            text(c, 'QUIT ON DAY 4', LANE_X + 40, y0 + 272, 26, (1, 0.35, 0.35), font='Oswald', align='left', alpha=qa * la, weight=cairo.FONT_WEIGHT_BOLD)

        # figure
        arm_col, arm_glow = None, 1.0
        if k == 'M':
            if t < M_END:
                p, _, _ = schedule(t, M_START, M_DURS)
                pose = pushup_pose(floor, p)
                draw_figure(c, pose, la)
            elif t < T_DAY1_END + 10:
                f = ease_in_out((t - M_END) / 14)
                dn = pushup_pose(floor, 1.0)
                pose = lerp_pose(pushup_pose(floor, ease_out((t - M_END) / 6)), dn, 0) if t < M_END + 6 else lerp_pose(dn, lying_pose(floor), ease_in_out((t - M_END - 6) / 10))
                a = 1 - clamp((t - T_DAY1_END) / 10)
                draw_figure(c, pose, la * a)
            if t >= T_DAY1_END + 2:
                a = clamp((t - T_DAY1_END - 8) / 14)
                sp = sit_pose(floor, t)
                draw_phone(c, sp, a)
                draw_figure(c, sp, a)
        else:
            if k == 'O':
                arm_col, arm_glow = COL['O'], 0.8 + 0.4 * math.sin(t * 0.3) ** 2
            s1, s30 = (D1, D30) if k == 'D' else (O1, O30)
            if t < T_DAY1_END:
                p, _, act = schedule(t, *s1)
            elif t < T_TR_END:
                per = 8 if k == 'D' else 6
                u = (t - T_DAY1_END) / per
                p = (0.5 - 0.5 * math.cos(2 * math.pi * u)) * clamp((T_TR_END - 4 - t) / 6)
            elif t < T_END:
                p, _, act = schedule(t, *s30)
            else:
                p = 0.04 + 0.04 * math.sin(t * 0.12)
            if t < T_DAY1_END and not act:
                p = 0.03 + 0.03 * math.sin(t * 0.12)
            pose = pushup_pose(floor, p)
            if k == 'O' and t >= T_TR_END:
                arm_glow *= 1.5
            draw_figure(c, pose, la, arm_col=arm_col, arm_glow=arm_glow)

        # dialogue
        for (a0, a1, line) in LINES[k]:
            fa = fade_window(t, a0, a1)
            if fa > 0:
                lc = col if k == 'O' else WHITE
                text(c, line, 700, y0 + 70 - 10 * (1 - ease_out((t - a0) / 10)), 34, lc, font='Oswald', alpha=fa * la, glow=0.5, weight=cairo.FONT_WEIGHT_BOLD)

        # fast-forward streaks
        if ff:
            for j in range(6):
                yy = y0 + ((j * 67 + t * 31) % LANE_H)
                c.set_source_rgba(1, 1, 1, 0.05); c.rectangle(LANE_X, yy, LANE_W, 2); c.fill()
        c.restore()

    # end verdicts
    if t >= T_END:
        dim = ease_out((t - T_END) / 12) * 0.88
        c.set_source_rgba(0, 0, 0, dim); c.rectangle(-20, 420, W + 40, 1200); c.fill()
        verdicts = [('M', 520, 'MOTIVATION STARTS IT.'), ('D', 545, 'DISCIPLINE KEEPS IT.'), ('O', 570, 'OBSESSION FINISHES IT.')]
        for k, t0, line in verdicts:
            if t >= t0:
                f = (t - t0) / 10
                text(c, line, W / 2, LANE_Y[k] + LANE_H / 2, 70, COL[k], alpha=clamp(f * 2), glow=1.2, scale=lerp(1.35, 1.0, ease_out_back(f)))

    # ---- title area ----
    if t < T_DAY1_END:
        f = t / 12
        sc = lerp(1.6, 1.0, ease_out_back(f, 1.2))
        text(c, 'DAY 1', W / 2, 235, 172, WHITE, alpha=clamp(f * 2), glow=1.0, scale=sc)
        text(c, 'NEW HABIT. SAME START.', W / 2, 360, 44, (0.78, 0.78, 0.82), font='Oswald', alpha=clamp((t - 14) / 10), weight=cairo.FONT_WEIGHT_BOLD)
    elif t < T_TR_END:
        d = int(round(day_at(t)))
        text(c, f'DAY {d}', W / 2, 235, 172, WHITE, alpha=1, glow=1.0)
        text(c, '>>  FAST FORWARD  >>', W / 2, 360, 40, (0.6, 0.6, 0.66), font='Oswald', alpha=0.6 + 0.4 * (t // 4 % 2), weight=cairo.FONT_WEIGHT_BOLD)
    elif t < 600:
        f = (t - T_TR_END) / 12
        sc = lerp(1.5, 1.0, ease_out_back(f, 1.2))
        a_out = 1 - clamp((t - 592) / 8)
        text(c, 'DAY 30', W / 2, 235, 172, WHITE, alpha=a_out, glow=1.0, scale=sc)
        sa = clamp((t - 312) / 10) * a_out
        tw = text(c, "WHO'S STILL GOING?", W / 2, 360, 46, COL['O'], font='Oswald', alpha=sa, glow=0.7, weight=cairo.FONT_WEIGHT_BOLD)
    else:
        f = (t - 600) / 10
        text(c, 'WHICH ONE', W / 2, 200, 118, WHITE, alpha=clamp(f * 2), glow=1.0, scale=lerp(1.4, 1.0, ease_out_back(f)))
        text(c, 'ARE YOU?', W / 2, 320, 118, COL['O'], alpha=clamp(f * 2 - 0.4), glow=1.2, scale=lerp(1.4, 1.0, ease_out_back(f - 0.15)))

    # flashes
    for ti, strength in ((6, 0.35), (300, 0.45), (602, 0.3)):
        if ti <= t < ti + 8:
            c.identity_matrix()
            c.set_source_rgba(1, 1, 1, strength * (1 - (t - ti) / 8)); c.paint()
    # fade from black
    if t < 6:
        c.identity_matrix(); c.set_source_rgba(0, 0, 0, 1 - t / 6); c.paint()
    return s

def to_bytes(s):
    s.flush()
    return bytes(s.get_data())

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        for fr in sys.argv[2].split(','):
            draw_frame(int(fr)).write_to_png(f'/home/claude/reel/stills/f{int(fr):04d}.png')
    elif mode == 'video':
        out = sys.argv[2]
        tmp = out.replace('.mp4', '.tmp.mp4')
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
        for fr in range(N):
            p.stdin.write(to_bytes(draw_frame(fr)))
        p.stdin.close(); rc = p.wait()
        if rc == 0:
            import os; os.replace(tmp, out)
        print('rc', rc)
