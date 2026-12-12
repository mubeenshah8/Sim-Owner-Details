#!/bin/sh
# Prepares a fresh workspace to render Stick To It shorts. Run from the repo root.
set -e
pip install --break-system-packages -q cairocffi opencv-python-headless fonttools brotli numpy pillow
mkdir -p /tmp/fontdl ~/.fonts /home/claude/reel/stills
cd /tmp/fontdl
npm pack @fontsource/anton @fontsource/oswald --silent >/dev/null
for f in *.tgz; do mkdir -p "${f%.tgz}"; tar xzf "$f" -C "${f%.tgz}"; done
python3 -c "
from fontTools.ttLib import TTFont
for src,dst in [('fontsource-anton-5.3.1/package/files/anton-latin-400-normal.woff2','Anton-Regular.ttf'),('fontsource-oswald-5.3.1/package/files/oswald-latin-600-normal.woff2','Oswald-SemiBold.ttf'),('fontsource-oswald-5.3.1/package/files/oswald-latin-400-normal.woff2','Oswald-Regular.ttf')]:
    import glob; s=glob.glob(src.replace('5.3.1','*'))[0]; f=TTFont(s); f.flavor=None; f.save('/root/.fonts/'+dst)
"
fc-cache -f >/dev/null
cd - >/dev/null
cp tools/render.py tools/audio2.py /home/claude/reel/
echo setup-ok
