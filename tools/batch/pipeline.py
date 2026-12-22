import os, sys, json, glob, subprocess
import numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
B = '/home/claude/b50'
def sh(cmd, env=None):
    r = subprocess.run(cmd, env={**os.environ, **(env or {})}, capture_output=True, text=True, cwd=B)
    if r.returncode: raise RuntimeError(' '.join(cmd[:3]) + '\n' + r.stderr[-800:])
    return r.stdout
def qa(mp4):
    cap = cv2.VideoCapture(mp4); prev = None; n = 0; worst = []; dark = []
    while True:
        ok, f = cap.read()
        if not ok: break
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)
        if g.mean() < 3 and n > 8: dark.append(n)
        if prev is not None:
            d = float(np.abs(g - prev).mean())
            if n not in (6, 7, 300, 301, 602, 603): worst.append((d, n))
        prev = g; n += 1
    worst.sort(reverse=True)
    return n, worst[:3], dark
def run(cfgp):
    c = json.load(open(cfgp)); base = f"{B}/out/{c['file']}"; env = {'CFG': cfgp}
    if os.path.exists(base + '.mp4') and os.path.exists(base + '-thumb.png'):
        return c['file'], 'cached', qa(base + '.mp4')
    sh(['python3', 'engine.py', 'video', base + '.silent.mp4'], env)
    sh(['python3', 'audio50.py', base + '.wav'], env)
    sh(['ffmpeg', '-y', '-loglevel', 'error', '-i', base + '.silent.mp4', '-i', base + '.wav', '-filter_complex',
        '[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
        '-shortest', '-movflags', '+faststart', base + '.mp4'])
    sh(['python3', 'engine.py', 'thumb', base + '-thumb.png'], env)
    os.remove(base + '.silent.mp4'); os.remove(base + '.wav')
    return c['file'], 'ok', qa(base + '.mp4')
cfgs = sorted(glob.glob(f'{B}/cfg/*.json'))
if len(sys.argv) > 1: cfgs = [x for x in cfgs if any(os.path.basename(x).startswith(s) for s in sys.argv[1].split(','))]
with ThreadPoolExecutor(2) as ex:
    futs = {ex.submit(run, x): x for x in cfgs}
    for fu in futs:
        try:
            name, st, (n, worst, dark) = fu.result()
            flag = 'FLAG' if (worst and worst[0][0] > 35) or dark or n != 660 else ''
            print(name, st, n, [(round(d, 1), i) for d, i in worst], dark[:5], flag, flush=True)
        except Exception as e:
            print('ERROR', futs[fu], e, flush=True)
