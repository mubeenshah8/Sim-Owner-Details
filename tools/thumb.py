# usage: python3 thumb.py FRAME OUT.png "LEFT" "MID" "RIGHT" "SUBTITLE"
import sys
args = sys.argv[1:]
sys.argv = ['x', 'none']
exec(open('/home/claude/reel/render.py').read().split("if __name__")[0])
fr, out, left, mid, right, sub = int(args[0]), args[1], args[2], args[3], args[4], args[5]
s = draw_frame(fr); c = cairo.Context(s)
c.save(); c.rectangle(0, 0, W, 425); c.clip(); c.set_source_surface(BG, 0, 0); c.paint(); c.restore()
text(c, left, 255, 215, 150, WHITE, glow=1.0)
text(c, mid, 520, 220, 76, COL['O'], glow=1.3)
text(c, right, 800, 215, 150, WHITE, glow=1.0)
text(c, sub, W/2, 360, 54, COL['O'], font='Oswald', glow=0.8, weight=cairo.FONT_WEIGHT_BOLD)
s.write_to_png(out)
