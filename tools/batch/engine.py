import math, sys, os, json, subprocess, random
import cairocffi as cairo
from gfx import *
CFG = json.load(open(os.environ['CFG']))
from acts import ACTS
ACT = ACTS[CFG['act']]()

# ---------------- schedules ----------------
def spread(n, a, b):
    d = (b - a) / n
    return (a, [d] * n)

def m_durs(n, total=150):
    w = [1 + 1.3 * (i / max(1, n - 1)) ** 3 for i in range(n)]
    sc = total / sum(w)
    return [x * sc for x in w]

M_START = 40
M_DURS = m_durs(CFG['m_reps'])
M_END = M_START + sum(M_DURS)            # 190
D1 = spread(CFG['d_reps'], 42, 242)
O1 = spread(CFG['o_reps'], 40, 250)
D30 = spread(CFG['d_reps2'], 305, 512)
O30 = spread(CFG['o_reps2'], 302, 512)
T_DAY1_END, T_TR_END, T_END = 255, 300, 515
LAST_DAY = CFG['day']
STEP = CFG.get('step', 1)
M_TOTAL, D_TOT29, O_TOT29 = CFG['m_total'], CFG['d_tot'], CFG['o_tot']

def schedule_f(t, start, durs):
    if t < start: return 0.0, 0, False
    u = t - start
    for i, d in enumerate(durs):
        if u < d: return u / d, i, True
        u -= d
    return 0.0, len(durs), False

def schedule(t, start, durs):
    f, i, a = schedule_f(t, start, durs)
    return (P1(f) if a else 0.0), i, a

def fmt(n): return f"{int(n):,}"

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
        rnd = random.Random({'M': 11, 'D': 23, 'O': 37}[k] + CFG.get('seed', 0))
        for _ in range(9):
            bx, by, br = rnd.uniform(LANE_X + 300, LANE_X + LANE_W), rnd.uniform(y + 30, y + 250), rnd.uniform(18, 60)
            gg = cairo.RadialGradient(bx, by, 0, bx, by, br)
            gg.add_color_stop_rgba(0, *COL[k], 0.07); gg.add_color_stop_rgba(1, *COL[k], 0)
            c.set_source(gg); c.arc(bx, by, br, 0, 6.29); c.fill()
        fy = y + 305
        gl = cairo.LinearGradient(0, fy - 60, 0, fy + 60)
        gl.add_color_stop_rgba(0, *COL[k], 0); gl.add_color_stop_rgba(0.5, *COL[k], 0.06); gl.add_color_stop_rgba(1, *COL[k], 0)
        c.set_source(gl); c.rectangle(LANE_X, fy - 60, LANE_W, 120); c.fill()
        c.restore()
        lg = cairo.LinearGradient(LANE_X + 330, 0, LANE_X + LANE_W - 20, 0)
        lg.add_color_stop_rgba(0, 1, 1, 1, 0); lg.add_color_stop_rgba(0.25, 1, 1, 1, 0.35)
        lg.add_color_stop_rgba(0.85, 1, 1, 1, 0.35); lg.add_color_stop_rgba(1, 1, 1, 1, 0)
        c.set_source(lg); c.set_line_width(3); c.move_to(LANE_X + 330, fy); c.line_to(LANE_X + LANE_W - 20, fy); c.stroke()
    v = cairo.RadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250)
    v.add_color_stop_rgba(0, 0, 0, 0, 0); v.add_color_stop_rgba(1, 0, 0, 0, 0.7)
    c.set_source(v); c.paint()
    return s

BG = make_bg()

def day_at(t): return 1 + (LAST_DAY - 1) * ease_in_out(clamp((t - 260) / 32))

def raw_count(k, t):
    """counter in rep units (used for ticks); display = see counter_value"""
    return counter_value(k, t)

def counter_value(k, t):
    if k == 'M':
        if t < T_DAY1_END: return schedule(t, M_START, M_DURS)[1] * STEP
        d = day_at(t); q = CFG['quit_day']
        return min(M_TOTAL, round(CFG['m_reps'] * STEP + (M_TOTAL - CFG['m_reps'] * STEP) * clamp((d - 1) / max(1, q - 1))))
    s1, s30, tot = (D1, D30, D_TOT29) if k == 'D' else (O1, O30, O_TOT29)
    if t < T_DAY1_END: return schedule(t, *s1)[1] * STEP
    if t < T_TR_END:
        base = schedule(T_DAY1_END, *s1)[1] * STEP
        f = clamp((t - 260) / 32); f = f if k == 'D' else f ** 2.2
        return round(lerp(base, tot, f))
    return tot + schedule(t, *s30)[1] * STEP

def bump(k, t):
    for b in range(7):
        if t - b - 1 < 0: break
        if counter_value(k, t - b) != counter_value(k, t - b - 1):
            return 1 + 0.14 * (1 - b / 7) if t < T_DAY1_END or t >= T_TR_END else 1.0
    return 1.0

def recent_reps(k, t, span=22):
    out = []
    for b in range(span):
        tt = t - b
        if tt - 1 < 0: break
        if T_DAY1_END <= tt < T_TR_END: continue
        if counter_value(k, tt) != counter_value(k, tt - 1):
            out.append((b, counter_value(k, tt)))
    return out

def fade_window(t, a, b, fin=8, fout=8): return clamp((t - a) / fin) * clamp((b - t) / fout)

LINES = {k: [tuple(x) for x in v] for k, v in CFG['lines'].items()}
LINE_T = {'M': [(40, 88), (200, 252), (318, 395), (420, 505)], 'D': [(150, 230), (330, 470)], 'O': [(120, 200), (205, 252), (340, 500)]}

def motion(k, t):
    """(f, active, rep_index) for lane k at frame t"""
    if k == 'M':
        f, i, a = schedule_f(t, M_START, M_DURS); return f, a, i
    s1, s30 = (D1, D30) if k == 'D' else (O1, O30)
    if t < T_DAY1_END:
        f, i, a = schedule_f(t, *s1); return f, a, i
    if t < T_TR_END:
        per = 8 if k == 'D' else 6
        u = (t - T_DAY1_END) / per
        damp = clamp((T_TR_END - 4 - t) / 6)
        return (u % 1.0) * damp if damp < 1 else u % 1.0, damp > 0.05, int(u)
    if t < T_END:
        f, i, a = schedule_f(t, *s30); return f, a, i
    return 0.0, False, 0

GLYPH = CFG.get('glyph') or ('+' + fmt(STEP))

def draw_frame(t):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    shake = 0
    for ti in (6, 300, 522, 547, 572, 602):
        if ti <= t < ti + 10: shake = (1 - (t - ti) / 10) * 9
    if shake: c.translate(math.sin(t * 2.7) * shake, math.cos(t * 3.1) * shake)
    c.set_source_surface(BG, 0, 0); c.paint()
    for (px, py, pr, pa, ph) in PARTS:
        y = (py - t * 0.9 * pa * 2) % H; x = px + math.sin(t * 0.02 + ph) * 12
        c.set_source_rgba(1, 1, 1, 0.08 * pa + 0.04 * math.sin(t * 0.05 + ph) ** 2); c.arc(x, y, pr, 0, 6.29); c.fill()
    ff = 1.0 if T_DAY1_END <= t < T_TR_END else 0.0

    for k in ('M', 'D', 'O'):
        y0 = LANE_Y[k]; F = y0 + 305; col = COL[k]
        la = clamp((t - 8 - {'M': 0, 'D': 5, 'O': 10}[k]) / 16)
        if la <= 0: continue
        c.save(); c.translate(0, (1 - ease_out(la)) * 60)
        rrect(c, LANE_X, y0, LANE_W, LANE_H, 22); c.clip()
        c.set_source_rgba(*col, la); c.arc(LANE_X + 42, y0 + 48, 9, 0, 6.29); c.fill()
        c.set_source_rgba(*col, 0.25 * la); c.arc(LANE_X + 42, y0 + 48, 17, 0, 6.29); c.fill()
        text(c, NAMES[k], LANE_X + 64, y0 + 48, 34, col, font='Oswald', align='left', alpha=la, glow=0.6, weight=cairo.FONT_WEIGHT_BOLD)
        val = counter_value(k, t)
        text(c, fmt(val), LANE_X + 36, y0 + 150, 112, col, align='left', alpha=la, glow=1.0, scale=bump(k, t), maxw=360)
        lab = CFG['unit_today'] if t < T_DAY1_END + 8 else CFG['unit_total']
        lab_a = la * (1 - 0.8 * fade_window(t, T_DAY1_END, T_DAY1_END + 16, 8, 8))
        text(c, lab, LANE_X + 40, y0 + 232, 26, (0.75, 0.75, 0.8), font='Oswald', align='left', alpha=lab_a, maxw=340)
        if k == 'M' and t >= 286:
            text(c, f"QUIT ON DAY {CFG['quit_day']}", LANE_X + 40, y0 + 272, 26, (1, 0.35, 0.35), font='Oswald', align='left', alpha=clamp((t - 286) / 10) * la, weight=cairo.FONT_WEIGHT_BOLD)

        arm_col, arm_glow = None, 1.0
        if k == 'O':
            arm_col, arm_glow = COL['O'], (0.8 + 0.4 * math.sin(t * 0.3) ** 2) * (1.5 if t >= T_TR_END else 1.0)
        st = {'k': k, 't': t, 'col': col, 'ff': ff}
        if k == 'M':
            props_a = la * (1 - clamp((t - T_DAY1_END) / 10))
            if t < M_END:
                f, act, i = motion('M', t)
                st.update(f=f, act=act, i=i, la=la, hold=clamp((t - M_START) / (M_END - M_START)))
                pose = ACT.pose(F, st)
                ACT.props(c, F, st, props_a, pose, front=False); draw_figure(c, pose, la, lw=ACT.lw); ACT.props(c, F, st, props_a, pose, front=True)
            elif t < T_DAY1_END + 10:
                u = ease_in_out((t - M_END) / 12)
                st.update(f=0.0, act=False, i=CFG['m_reps'], la=la, quit=u, hold=1.0)
                p0 = ACT.pose(F, st); pose = lerp_pose(p0, ACT.quit(F, st), u); pose['_hr'] = p0['_hr']
                a = 1 - clamp((t - T_DAY1_END) / 10)
                ACT.props(c, F, st, props_a, pose, front=False); draw_figure(c, pose, la * a, lw=ACT.lw); ACT.props(c, F, st, props_a, pose, front=True)
            if t >= T_DAY1_END + 2:
                a = clamp((t - T_DAY1_END - 8) / 14)
                sp = phone_sit(ACT.fig, F, t)
                draw_phone(c, sp, a, ACT.fig.s / 1.1); draw_figure(c, sp, a, lw=ACT.lw)
        else:
            f, act, i = motion(k, t)
            hold = 1.0
            if ACT.static:
                s1, s30 = (D1, D30) if k == 'D' else (O1, O30)
                hold = clamp((t - s1[0]) / 200) if t < T_TR_END else clamp((t - 300) / 200)
            st.update(f=f, act=act, i=i, la=la, hold=hold * (0.6 if k == 'O' else 0.8))
            pose = ACT.pose(F, st)
            ACT.props(c, F, st, la, pose, front=False)
            draw_figure(c, pose, la, arm_col=arm_col, arm_glow=arm_glow, lw=ACT.lw, far_alpha=ACT.far_alpha)
            ACT.props(c, F, st, la, pose, front=True)

        if not ff:
            gx0, gy0 = ACT.fig.scr(F, ACT.glyph)
            for age, v in recent_reps(k, t):
                g = GLYPH if isinstance(GLYPH, str) else GLYPH[(v // STEP) % len(GLYPH)]
                gx = min(990, gx0 + ((v // STEP) * 37 % 5) * 18 + age * 1.2)
                gy = max(F - 172, gy0) - age * 1.5
                text(c, g, gx, gy, 30, col, font=('DejaVu Sans' if any(ord(ch) > 127 for ch in g) else 'Oswald'), alpha=la * clamp(age / 3) * clamp((22 - age) / 10) * 0.9, glow=0.8, weight=cairo.FONT_WEIGHT_BOLD)

        for (a0, a1), line_ in zip(LINE_T[k], CFG['lines'][k]):
            fa_ = fade_window(t, a0, a1)
            if fa_ > 0:
                text(c, line_, DLG_X, y0 + 66 - 10 * (1 - ease_out((t - a0) / 10)), 34, col if k == 'O' else WHITE, font='Oswald', alpha=fa_ * la, glow=0.5, weight=cairo.FONT_WEIGHT_BOLD, maxw=DLG_MAXW)
        if ff:
            for j in range(6):
                yy = y0 + ((j * 67 + t * 31) % LANE_H)
                c.set_source_rgba(1, 1, 1, 0.05); c.rectangle(LANE_X, yy, LANE_W, 2); c.fill()
        c.restore()

    if t >= T_END:
        dim = ease_out((t - T_END) / 12) * 0.88
        c.set_source_rgba(0, 0, 0, dim); c.rectangle(-20, 420, W + 40, 1200); c.fill()
        for (k, t0), line_ in zip((('M', 520), ('D', 545), ('O', 570)), CFG['verdicts']):
            if t >= t0:
                f = (t - t0) / 10
                text(c, line_, W / 2, LANE_Y[k] + LANE_H / 2, 70, COL[k], alpha=clamp(f * 2), glow=1.2, scale=lerp(1.35, 1.0, ease_out_back(f)), maxw=930)

    if t < T_DAY1_END:
        f = t / 12
        text(c, 'DAY 1', W / 2, 235, 172, WHITE, alpha=clamp(f * 2), glow=1.0, scale=lerp(1.6, 1.0, ease_out_back(f, 1.2)))
        text(c, CFG['sub1'], W / 2, 360, 44, (0.78, 0.78, 0.82), font='Oswald', alpha=clamp((t - 14) / 10), weight=cairo.FONT_WEIGHT_BOLD, maxw=960)
    elif t < T_TR_END:
        text(c, f'DAY {int(round(day_at(t)))}', W / 2, 235, 172, WHITE, alpha=1, glow=1.0)
        text(c, '>>  FAST FORWARD  >>', W / 2, 360, 40, (0.6, 0.6, 0.66), font='Oswald', alpha=0.6 + 0.4 * (t // 4 % 2), weight=cairo.FONT_WEIGHT_BOLD)
    elif t < 600:
        f = (t - T_TR_END) / 12; a_out = 1 - clamp((t - 592) / 8)
        text(c, f'DAY {LAST_DAY}', W / 2, 235, 172, WHITE, alpha=a_out, glow=1.0, scale=lerp(1.5, 1.0, ease_out_back(f, 1.2)))
        text(c, CFG['question'], W / 2, 360, 46, COL['O'], font='Oswald', alpha=clamp((t - 312) / 10) * a_out, glow=0.7, weight=cairo.FONT_WEIGHT_BOLD, maxw=960)
    else:
        f = (t - 600) / 10
        text(c, 'WHICH ONE', W / 2, 200, 118, WHITE, alpha=clamp(f * 2), glow=1.0, scale=lerp(1.4, 1.0, ease_out_back(f)))
        text(c, 'ARE YOU?', W / 2, 320, 118, COL['O'], alpha=clamp(f * 2 - 0.4), glow=1.2, scale=lerp(1.4, 1.0, ease_out_back(f - 0.15)))

    for ti, strength in ((6, 0.35), (300, 0.45), (602, 0.3)):
        if ti <= t < ti + 8:
            c.identity_matrix(); c.set_source_rgba(1, 1, 1, strength * (1 - (t - ti) / 8)); c.paint()
    if t < 6:
        c.identity_matrix(); c.set_source_rgba(0, 0, 0, 1 - t / 6); c.paint()
    return s

def thumb(out):
    s = draw_frame(400); c = cairo.Context(s)
    c.save(); c.rectangle(0, 0, W, 425); c.clip(); c.set_source_surface(BG, 0, 0); c.paint(); c.restore()
    right = f'DAY {LAST_DAY}'
    big = 138 if LAST_DAY >= 100 else 150
    text(c, 'DAY 1', 215 if LAST_DAY >= 100 else 245, 215, big, WHITE, glow=1.0)
    text(c, 'VS', 432 if LAST_DAY >= 100 else 505, 222, 72, COL['O'], glow=1.3)
    text(c, right, 745 if LAST_DAY >= 100 else 790, 215, big, WHITE, glow=1.0, maxw=520)
    text(c, CFG['thumb_sub'], W / 2, 360, 54, COL['O'], font='Oswald', glow=0.8, weight=cairo.FONT_WEIGHT_BOLD, maxw=1000)
    s.write_to_png(out)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        outdir = sys.argv[3]
        for fr in sys.argv[2].split(','):
            draw_frame(int(fr)).write_to_png(f'{outdir}/f{int(fr):04d}.png')
    elif mode == 'thumb':
        thumb(sys.argv[2])
    elif mode == 'video':
        out = sys.argv[2]; tmp = out.replace('.mp4', '.tmp.mp4')
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
        for fr in range(N):
            s = draw_frame(fr); s.flush(); p.stdin.write(bytes(s.get_data()))
        p.stdin.close(); rc = p.wait()
        if rc == 0: os.replace(tmp, out)
        print('rc', rc)
