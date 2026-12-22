# Glow Stick Motivation — daily Shorts playbook

Channel: **Glow Stick Motivation** (formerly Hulk Desi Stories), Google account hulkdesistories@gmail.com.
Uploads go through the **Windsor.ai** connector: connector `youtube`, account id `190274`
(channel id UCIOxm2KpTP8_Z4UHqxBHaLQ). Never upload to any other channel (not "Mubeen Reels").

## Style (keep it identical every day)
- 1080x1920, 30 fps, 20–24 s, English, no voiceover.
- Dark background, glowing white stickmen, 3 stacked lanes (MOTIVATION amber / DISCIPLINE cyan / OBSESSION red),
  big counter per lane, short glowing lines of dialogue, title at top (Anton font), subtitle (Oswald).
- Story beat: Day 1 (everyone starts, Motivation is loud and quits) -> fast-forward -> Day 30 (totals show who kept going)
  -> three verdict lines -> "WHICH ONE ARE YOU?" end card.
- Motivational music + SFX are synthesized by `tools/audio2.py` (original, no copyright). Loudness -14 LUFS.
- Original content only: no copyrighted characters, logos, songs or other channels' titles.

## Each day: change the concept, not the style
Pick a concept not in `log.csv`. Ideas: running (miles), reading (pages), waking at 5 AM (days streak),
saving money ($), studying (hours), climbing stairs (floors), skipping rope, coding (lines), learning guitar (songs),
no phone (hours), drinking water (glasses), squats, journaling, cold showers. Also vary the frame:
"Day 1 vs Day 100", "Week 1 vs Week 12", "Who reaches the top?", "Who finishes the marathon?".

To make a new concept, copy `tools/render.py` and change: titles/subtitles, lane names if wanted, counter numbers
(`M_DURS`, `D1`, `O1`, `D30`, `O30`, totals, "QUIT ON DAY n"), the `LINES` dialogue, verdict lines, and the figure
animation (write a new pose function for the activity, e.g. running cycle, reading at a desk, climbing steps).
Keep the elbow/knee joints bending the natural way.

## Quality gate (must pass before upload)
1. Render stills at ~6 key frames (intro, Day 1 action, quit moment, fast-forward, Day 30, verdicts) and LOOK at them:
   no overlapping text, figures readable, nothing under the bottom 300 px (Shorts UI).
2. Render the full video, then extract a contact sheet of consecutive frames around every transition and check there is
   no jerk, flash glitch, blank frame or figure dropping out.
3. Make the thumbnail with `tools/thumb.py` and look at it.

## Publish
1. Copy the mp4 and thumbnail into `shorts/` named `YYYY-MM-DD-slug.mp4` / `-thumb.png` (date = publish date),
   commit on branch `shorts-media` and push.
2. Windsor `execute_action` `upload_video` with
   `video_url = https://raw.githubusercontent.com/mubeenshah8/Sim-Owner-Details/shorts-media/shorts/<file>.mp4`,
   title ending in `#shorts` (max 100 chars), description (hook line + the 3 verdicts + CTA + 5 hashtags), 8–10 tags,
   `made_for_kids=false`, `privacy_status=private`, `category_id=22`, and `publish_at` from the schedule below.

3. `update_video_thumbnail` with the raw thumbnail URL.
4. Append a row to `log.csv`, commit, push.

## Schedule (chosen for reach; audience = US/UK English)
- Target time is US Eastern (America/New_York), just before the evening Shorts peak:
  Mon–Fri **6:00 PM ET**, Sat–Sun **1:00 PM ET**.
- Each run schedules ONE video for the next ET calendar day after the latest `publish_et` in `log.csv`.
- Write `publish_at` with the correct New York offset for that date (-05:00 in winter, -04:00 during US daylight time,
  2nd Sunday of March to 1st Sunday of November).

## Upload queue (shorts/QUEUE.json)
On 2026-12-23 a batch of 50 finished, quality-checked Shorts (2026-12-24 .. 2027-02-11, one per day) was pushed to
`shorts/` with their metadata in `shorts/QUEUE.json` (in order). Windsor's free plan allows 1 YouTube upload per day,
so each daily run uploads queued items in order (as many as Windsor allows, usually one) instead of rendering a new
video, logs each one, and removes it from the queue. When the queue is empty, delete QUEUE.json and go back to
making a new video every day. The batch renderer lives in `tools/batch/` (engine.py, gfx.py, acts.py, concepts.py).
