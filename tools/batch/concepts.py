import json, datetime, os

# (slug, act, day, Name, unit_today, unit_total, step, quit_day, sub1, question,
#  M lines[4], D lines[2], O lines[3], verdicts[3], thumb_sub, hook, tags, opts)
C = [
 ('pullups', 'pullup', 180, 'Pull-Ups', 'PULL-UPS TODAY', 'TOTAL PULL-UPS', 1, 2, 'NEW BAR. SAME START.', "WHO'S STILL PULLING?",
  ["LET'S GET IT!", "MY ARMS ARE DONE...", "BAR'S TOO HIGH.", "I'LL JOIN A GYM."], ["ONE MORE.", "SAME BAR. EVERY DAY."], ["AGAIN.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION GRABS THE BAR.', 'DISCIPLINE PULLS DAILY.', 'OBSESSION OWNS THE BAR.'], "OF PULL-UPS: WHO'S STILL GOING?", 'Three people grab the pull-up bar on the same day. Only one owns it.', ['pull ups', 'calisthenics'], {}),
 ('novel', 'laptop', 180, 'Writing a Novel', 'WORDS TODAY', 'TOTAL WORDS', 50, 3, 'NEW STORY. SAME START.', "WHO'S STILL WRITING?",
  ["CHAPTER ONE, BABY!", "WRITER'S BLOCK...", "NO INSPIRATION.", "MAYBE NEXT YEAR."], ["ONE MORE PAGE.", "300 WORDS. EVERY DAY."], ["WRITE.", "AGAIN.", "NOT FINISHED YET."],
  ['MOTIVATION STARTS CHAPTER ONE.', 'DISCIPLINE WRITES EVERY DAY.', 'OBSESSION FINISHES THE BOOK.'], "OF WRITING: WHO'S STILL GOING?", 'Three people start writing a novel on the same day. Only one finishes it.', ['writing', 'author', 'writing a book'], {'glyph': ['+50']}),
 ('jumping-jacks', 'jacks', 30, 'Jumping Jacks', 'JACKS TODAY', 'TOTAL JACKS', 1, 2, 'NEW HABIT. SAME START.', "WHO'S STILL JUMPING?",
  ["EASY! WATCH THIS!", "I'M OUT OF BREATH...", "TOO TIRED TODAY.", "CARDIO ISN'T FOR ME."], ["KEEP THE PACE.", "SAME TIME. EVERY DAY."], ["FASTER.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION JUMPS IN.', 'DISCIPLINE KEEPS JUMPING.', 'OBSESSION NEVER STOPS.'], "OF JUMPING JACKS: WHO'S STILL GOING?", 'Three people start jumping jacks on the same day. Only one never stops.', ['jumping jacks', 'cardio', 'home workout'], {}),
 ('guitar', 'guitar', 100, 'Guitar', 'STRUMS TODAY', 'TOTAL STRUMS', 1, 3, 'NEW GUITAR. SAME START.', "WHO'S STILL PLAYING?",
  ["ROCKSTAR MODE!", "MY FINGERS HURT...", "NO TALENT, BRO.", "GUITAR'S FOR SALE."], ["ONE MORE CHORD.", "20 MINUTES. EVERY DAY."], ["PLAY.", "AGAIN.", "NOT CLEAN YET."],
  ['MOTIVATION BUYS THE GUITAR.', 'DISCIPLINE PRACTICES DAILY.', 'OBSESSION PLAYS THE STAGE.'], "OF GUITAR: WHO'S STILL GOING?", 'Three people pick up a guitar on the same day. Only one makes it to the stage.', ['guitar', 'learning guitar', 'music practice'], {}),
 ('deadlifts', 'deadlift', 120, 'Deadlifts', 'KG LIFTED TODAY', 'TOTAL KG LIFTED', 60, 2, 'NEW BARBELL. SAME START.', "WHO'S STILL LIFTING?",
  ["LIGHT WEIGHT!", "MY BACK HURTS...", "GYM'S TOO FAR.", "MAYBE NEXT MONTH."], ["ONE MORE REP.", "SAME BAR. EVERY WEEK."], ["LIFT.", "AGAIN.", "ADD MORE WEIGHT."],
  ['MOTIVATION LIFTS ONCE.', 'DISCIPLINE LIFTS WEEKLY.', 'OBSESSION BREAKS RECORDS.'], "OF DEADLIFTS: WHO'S STILL GOING?", 'Three people pick up a barbell on the same day. Only one keeps adding weight.', ['deadlift', 'gym', 'strength training'], {'glyph': ['+60KG']}),
 ('journaling', 'writing', 365, 'Journaling', 'PAGES TODAY', 'TOTAL PAGES', 1, 3, 'NEW NOTEBOOK. SAME START.', "WHO'S STILL WRITING?",
  ["DEAR DIARY!", "NOTHING TO WRITE...", "TOO BUSY TODAY.", "I'LL REMEMBER IT."], ["ONE MORE PAGE.", "EVERY NIGHT. NO MATTER WHAT."], ["WRITE.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION BUYS THE NOTEBOOK.', 'DISCIPLINE WRITES NIGHTLY.', 'OBSESSION FILLS THE SHELF.'], "OF JOURNALING: WHO'S STILL GOING?", 'Three people start journaling on the same day. Only one fills the shelf.', ['journaling', 'self growth', 'daily habits'], {}),
 ('shadow-boxing', 'box', 100, 'Shadow Boxing', 'PUNCHES TODAY', 'TOTAL PUNCHES', 1, 2, 'NEW GLOVES. SAME START.', "WHO'S STILL SWINGING?",
  ["FLOAT LIKE A...", "MY SHOULDERS BURN...", "BOXING IS HARD.", "I'LL WATCH FIGHTS."], ["JAB. CROSS. REPEAT.", "SAME ROUNDS. EVERY DAY."], ["FASTER.", "AGAIN.", "ONE MORE ROUND."],
  ['MOTIVATION THROWS ONE PUNCH.', 'DISCIPLINE TRAINS EVERY DAY.', 'OBSESSION WINS THE FIGHT.'], "OF BOXING: WHO'S STILL GOING?", 'Three people start shadow boxing on the same day. Only one wins the fight.', ['boxing', 'shadow boxing', 'fight training'], {}),
 ('cold-emails', 'laptop', 60, 'Cold Emails', 'EMAILS SENT TODAY', 'TOTAL EMAILS SENT', 1, 3, 'NEW BUSINESS. SAME START.', "WHO'S STILL SENDING?",
  ["CLIENTS, HERE I COME!", "NOBODY REPLIES...", "EMAIL IS DEAD.", "I'LL WAIT FOR LUCK."], ["ONE MORE EMAIL.", "20 EMAILS. EVERY DAY."], ["SEND.", "SEND.", "NEXT CLIENT."],
  ['MOTIVATION SENDS ONE EMAIL.', 'DISCIPLINE SENDS DAILY.', 'OBSESSION BUILDS THE BUSINESS.'], "OF COLD EMAILS: WHO'S STILL GOING?", 'Three people start sending cold emails on the same day. Only one builds a business.', ['business', 'entrepreneur', 'cold email'], {'glyph': ['@', '+1', '>>']}),
 ('free-throws', 'hoop', 100, 'Free Throws', 'SHOTS MADE TODAY', 'TOTAL SHOTS MADE', 1, 3, 'NEW BALL. SAME START.', "WHO'S STILL SHOOTING?",
  ["SPLASH!", "I KEEP MISSING...", "THE RIM IS BENT.", "BASKETBALL IS LUCK."], ["SAME FORM. AGAIN.", "100 SHOTS. EVERY DAY."], ["SHOOT.", "AGAIN.", "NOT PERFECT YET."],
  ['MOTIVATION TAKES A SHOT.', 'DISCIPLINE SHOOTS DAILY.', 'OBSESSION NEVER MISSES.'], "OF FREE THROWS: WHO'S STILL GOING?", 'Three people start practicing free throws on the same day. Only one stops missing.', ['basketball', 'free throws', 'hoops'], {'reps': (8, 8, 11, 11, 14)}),
 ('meditation', 'meditate', 60, 'Meditation', 'MINUTES TODAY', 'TOTAL MINUTES', 1, 3, 'NEW HABIT. SAME START.', "WHO'S STILL CALM?",
  ["INNER PEACE, LET'S GO!", "MY MIND WON'T STOP...", "TOO RESTLESS.", "I'LL RELAX LATER."], ["BREATHE IN. BREATHE OUT.", "10 MINUTES. EVERY MORNING."], ["BREATHE.", "AGAIN.", "DEEPER."],
  ['MOTIVATION SITS DOWN.', 'DISCIPLINE SITS DAILY.', 'OBSESSION FINDS PEACE.'], "OF MEDITATION: WHO'S STILL GOING?", 'Three people start meditating on the same day. Only one finds real peace.', ['meditation', 'mindfulness', 'calm mind'], {'reps': (10, 8, 12, 10, 15)}),
 ('dumbbell-curls', 'curl', 90, 'Dumbbell Curls', 'CURLS TODAY', 'TOTAL CURLS', 1, 2, 'NEW DUMBBELLS. SAME START.', "WHO'S STILL CURLING?",
  ["BICEPS INCOMING!", "MY ARMS ARE JELLY...", "DUMBBELLS ARE HEAVY.", "MAYBE PROTEIN FIRST."], ["SLOW AND CLEAN.", "SAME SETS. EVERY DAY."], ["CURL.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION CURLS ONCE.', 'DISCIPLINE CURLS DAILY.', 'OBSESSION BUILDS THE ARMS.'], "OF CURLS: WHO'S STILL GOING?", 'Three people pick up dumbbells on the same day. Only one builds the arms.', ['biceps', 'dumbbell workout', 'arm workout'], {}),
 ('piano', 'piano', 120, 'Piano', 'NOTES TODAY', 'TOTAL NOTES PLAYED', 10, 3, 'NEW KEYS. SAME START.', "WHO'S STILL PLAYING?",
  ["MOZART MODE!", "THIS IS TOO SLOW...", "NO MUSIC GENE.", "I'LL JUST LISTEN."], ["ONE MORE SCALE.", "30 MINUTES. EVERY DAY."], ["PLAY.", "AGAIN.", "NOT CLEAN YET."],
  ['MOTIVATION PRESSES A KEY.', 'DISCIPLINE PRACTICES DAILY.', 'OBSESSION PLAYS THE CONCERT.'], "OF PIANO: WHO'S STILL GOING?", 'Three people sit at a piano on the same day. Only one plays the concert.', ['piano', 'learning piano', 'music practice'], {'glyph': ['\u266a', '\u266b']}),
 ('sit-ups', 'situp', 100, 'Sit-Ups', 'SIT-UPS TODAY', 'TOTAL SIT-UPS', 1, 2, 'NEW HABIT. SAME START.', "WHO'S STILL GOING?",
  ["ABS LOADING!", "MY STOMACH HURTS...", "FLOOR'S TOO COLD.", "ABS ARE GENETIC."], ["ONE MORE.", "SAME SETS. EVERY DAY."], ["UP.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION DOES ONE SET.', 'DISCIPLINE TRAINS DAILY.', 'OBSESSION GETS THE ABS.'], "OF SIT-UPS: WHO'S STILL GOING?", 'Three people start doing sit-ups on the same day. Only one gets the abs.', ['sit ups', 'abs workout', 'core'], {}),
 ('studying', 'writing', 45, 'Studying for Exams', 'QUESTIONS TODAY', 'TOTAL QUESTIONS SOLVED', 1, 2, 'NEW SEMESTER. SAME START.', "WHO'S STILL STUDYING?",
  ["TOP OF THE CLASS!", "THIS IS TOO HARD...", "I'LL CRAM LATER.", "EXAMS ARE LUCK."], ["ONE MORE QUESTION.", "2 HOURS. EVERY DAY."], ["SOLVE.", "AGAIN.", "NOT READY YET."],
  ['MOTIVATION OPENS THE BOOK.', 'DISCIPLINE STUDIES DAILY.', 'OBSESSION TOPS THE EXAM.'], "OF STUDYING: WHO'S STILL GOING?", 'Three students start studying on the same day. Only one tops the exam.', ['study motivation', 'exams', 'student'], {}),
 ('kettlebell', 'kettlebell', 90, 'Kettlebell Swings', 'SWINGS TODAY', 'TOTAL SWINGS', 1, 2, 'NEW KETTLEBELL. SAME START.', "WHO'S STILL SWINGING?",
  ["LET'S SWING!", "MY GRIP IS GONE...", "IT'S TOO HEAVY.", "I'LL DO YOGA."], ["HIPS. SNAP. REPEAT.", "SAME SETS. EVERY DAY."], ["SWING.", "AGAIN.", "HEAVIER."],
  ['MOTIVATION SWINGS ONCE.', 'DISCIPLINE SWINGS DAILY.', 'OBSESSION GETS STRONG.'], "OF KETTLEBELL: WHO'S STILL GOING?", 'Three people pick up a kettlebell on the same day. Only one gets strong.', ['kettlebell', 'home workout', 'strength'], {}),
 ('language', 'flash', 200, 'Learning a Language', 'NEW WORDS TODAY', 'TOTAL WORDS LEARNED', 1, 3, 'NEW LANGUAGE. SAME START.', "WHO'S STILL LEARNING?",
  ["HOLA! BONJOUR!", "TOO MANY WORDS...", "MY MEMORY IS BAD.", "GOOGLE TRANSLATE."], ["ONE MORE WORD.", "20 WORDS. EVERY DAY."], ["NEXT.", "AGAIN.", "NOT FLUENT YET."],
  ['MOTIVATION LEARNS "HELLO".', 'DISCIPLINE LEARNS DAILY.', 'OBSESSION BECOMES FLUENT.'], "OF A NEW LANGUAGE: WHO'S STILL GOING?", 'Three people start learning a new language on the same day. Only one becomes fluent.', ['language learning', 'learn spanish', 'study'], {}),
 ('wall-sits', 'wallsit', 45, 'Wall Sits', 'SECONDS HELD TODAY', 'TOTAL SECONDS HELD', 10, 2, 'NEW CHALLENGE. SAME START.', "WHO'S STILL HOLDING?",
  ["EASY. JUST SITTING.", "MY LEGS ARE SHAKING!", "WALLS ARE BORING.", "I'LL SIT ON A CHAIR."], ["HOLD. BREATHE.", "SAME WALL. EVERY DAY."], ["HOLD.", "HOLD.", "LONGER."],
  ['MOTIVATION HITS THE WALL.', 'DISCIPLINE HOLDS DAILY.', 'OBSESSION OUTLASTS THE PAIN.'], "OF WALL SITS: WHO'S STILL GOING?", 'Three people start wall sits on the same day. Only one outlasts the pain.', ['wall sit', 'leg workout', 'challenge'], {'reps': (6, 8, 12, 10, 16)}),
 ('cycling', 'bike', 90, 'Cycling', 'KM TODAY', 'TOTAL KM', 1, 3, 'NEW BIKE. SAME START.', "WHO'S STILL RIDING?",
  ["TOUR DE FRANCE!", "MY LEGS ARE DEAD...", "IT'S TOO WINDY.", "I'LL TAKE THE BUS."], ["ONE MORE KM.", "SAME ROUTE. EVERY DAY."], ["PEDAL.", "FASTER.", "NOT THERE YET."],
  ['MOTIVATION BUYS THE BIKE.', 'DISCIPLINE RIDES DAILY.', 'OBSESSION CROSSES THE COUNTRY.'], "OF CYCLING: WHO'S STILL GOING?", 'Three people start cycling on the same day. Only one crosses the country.', ['cycling', 'bike ride', 'cardio'], {}),
 ('drawing', 'writing', 150, 'Drawing', 'SKETCHES TODAY', 'TOTAL SKETCHES', 1, 3, 'NEW SKETCHBOOK. SAME START.', "WHO'S STILL DRAWING?",
  ["PICASSO MODE!", "IT LOOKS UGLY...", "NO TALENT.", "I'LL BUY ART."], ["ONE MORE SKETCH.", "ONE PAGE. EVERY DAY."], ["DRAW.", "AGAIN.", "NOT GOOD ENOUGH."],
  ['MOTIVATION BUYS THE PENCILS.', 'DISCIPLINE SKETCHES DAILY.', 'OBSESSION BECOMES AN ARTIST.'], "OF DRAWING: WHO'S STILL GOING?", 'Three people start drawing on the same day. Only one becomes an artist.', ['drawing', 'sketching', 'art practice'], {}),
 ('shoulder-press', 'press', 60, 'Shoulder Press', 'PRESSES TODAY', 'TOTAL PRESSES', 1, 2, 'NEW DUMBBELLS. SAME START.', "WHO'S STILL PRESSING?",
  ["BOULDER SHOULDERS!", "I CAN'T LIFT MY ARMS...", "TOO SORE TODAY.", "SHOULDERS ARE FINE."], ["PRESS. CONTROL.", "SAME SETS. EVERY DAY."], ["PRESS.", "AGAIN.", "HEAVIER."],
  ['MOTIVATION PRESSES ONCE.', 'DISCIPLINE PRESSES DAILY.', 'OBSESSION BUILDS SHOULDERS.'], "OF SHOULDER PRESS: WHO'S STILL GOING?", 'Three people start shoulder pressing on the same day. Only one builds the shoulders.', ['shoulder workout', 'dumbbell press', 'gym'], {}),
 ('drinking-water', 'water', 30, 'Drinking Water', 'GLASSES TODAY', 'TOTAL GLASSES', 1, 3, 'NEW BOTTLE. SAME START.', "WHO'S STILL DRINKING?",
  ["HYDRATION HERO!", "TOO MANY BATHROOM TRIPS...", "I FORGOT AGAIN.", "COFFEE COUNTS, RIGHT?"], ["ONE MORE GLASS.", "8 GLASSES. EVERY DAY."], ["DRINK.", "AGAIN.", "STAY HYDRATED."],
  ['MOTIVATION BUYS THE BOTTLE.', 'DISCIPLINE DRINKS DAILY.', 'OBSESSION GLOWS UP.'], "OF DRINKING WATER: WHO'S STILL GOING?", 'Three people start drinking more water on the same day. Only one glows up.', ['drink water', 'healthy habits', 'hydration'], {'reps': (8, 6, 10, 8, 12)}),
 ('chess', 'chess', 100, 'Chess', 'PUZZLES TODAY', 'TOTAL PUZZLES SOLVED', 1, 3, 'NEW BOARD. SAME START.', "WHO'S STILL PLAYING?",
  ["GRANDMASTER SOON!", "I KEEP LOSING...", "CHESS IS RIGGED.", "I'LL PLAY LUDO."], ["ONE MORE PUZZLE.", "10 PUZZLES. EVERY DAY."], ["THINK.", "AGAIN.", "CHECKMATE NEXT."],
  ['MOTIVATION MOVES A PAWN.', 'DISCIPLINE STUDIES DAILY.', 'OBSESSION BECOMES A MASTER.'], "OF CHESS: WHO'S STILL GOING?", 'Three people start playing chess on the same day. Only one becomes a master.', ['chess', 'chess puzzles', 'strategy'], {'reps': (10, 8, 12, 10, 15)}),
 ('lunges', 'lunge', 45, 'Lunges', 'LUNGES TODAY', 'TOTAL LUNGES', 1, 2, 'NEW HABIT. SAME START.', "WHO'S STILL LUNGING?",
  ["LEG DAY!", "MY KNEES SAY NO...", "STAIRS ARE ENOUGH.", "I'LL SKIP LEG DAY."], ["STEP. DROP. RISE.", "SAME SETS. EVERY DAY."], ["LOWER.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION TAKES ONE STEP.', 'DISCIPLINE TRAINS DAILY.', 'OBSESSION NEVER SKIPS LEG DAY.'], "OF LUNGES: WHO'S STILL GOING?", 'Three people start doing lunges on the same day. Only one never skips leg day.', ['lunges', 'leg day', 'home workout'], {}),
 ('drums', 'drums', 120, 'Drums', 'BEATS TODAY', 'TOTAL BEATS', 4, 3, 'NEW STICKS. SAME START.', "WHO'S STILL DRUMMING?",
  ["BOOM! TSS!", "MY WRISTS HURT...", "NEIGHBORS COMPLAINED.", "I'LL TAP THE TABLE."], ["KEEP THE TEMPO.", "SAME GROOVE. EVERY DAY."], ["FASTER.", "AGAIN.", "TIGHTER."],
  ['MOTIVATION HITS THE DRUM.', 'DISCIPLINE KEEPS THE BEAT.', 'OBSESSION PLAYS THE ARENA.'], "OF DRUMS: WHO'S STILL GOING?", 'Three people pick up drumsticks on the same day. Only one plays the arena.', ['drums', 'drummer', 'music practice'], {}),
 ('planks', 'plank', 60, 'Planks', 'SECONDS HELD TODAY', 'TOTAL SECONDS HELD', 10, 2, 'NEW CHALLENGE. SAME START.', "WHO'S STILL HOLDING?",
  ["2 MINUTES? EASY.", "I'M SHAKING!", "MY ELBOWS HURT.", "PLANKS ARE OVERRATED."], ["HOLD. BREATHE.", "SAME HOLD. EVERY DAY."], ["HOLD.", "HOLD.", "LONGER."],
  ['MOTIVATION DROPS DOWN.', 'DISCIPLINE HOLDS DAILY.', 'OBSESSION BECOMES STEEL.'], "OF PLANKS: WHO'S STILL GOING?", 'Three people start planking on the same day. Only one becomes steel.', ['plank', 'core workout', 'challenge'], {'reps': (6, 8, 12, 10, 16)}),
 ('dribbling', 'dribble', 90, 'Dribbling', 'DRIBBLES TODAY', 'TOTAL DRIBBLES', 10, 3, 'NEW BALL. SAME START.', "WHO'S STILL DRIBBLING?",
  ["ANKLE BREAKER!", "IT KEEPS ROLLING AWAY...", "THE COURT IS CLOSED.", "I'LL PLAY 2K."], ["LOW AND CONTROLLED.", "SAME DRILLS. EVERY DAY."], ["FASTER.", "AGAIN.", "LOWER."],
  ['MOTIVATION BOUNCES THE BALL.', 'DISCIPLINE DRILLS DAILY.', 'OBSESSION OWNS THE COURT.'], "OF DRIBBLING: WHO'S STILL GOING?", 'Three people start dribbling drills on the same day. Only one owns the court.', ['basketball', 'dribbling', 'ball handling'], {}),
 ('editing-videos', 'laptop', 100, 'Editing Videos', 'CUTS TODAY', 'TOTAL CUTS', 1, 3, 'NEW CHANNEL. SAME START.', "WHO'S STILL EDITING?",
  ["VIRAL TOMORROW!", "THIS TAKES FOREVER...", "MY LAPTOP IS SLOW.", "THE ALGORITHM HATES ME."], ["ONE MORE CUT.", "ONE VIDEO. EVERY WEEK."], ["CUT.", "AGAIN.", "NOT PERFECT YET."],
  ['MOTIVATION UPLOADS ONCE.', 'DISCIPLINE UPLOADS WEEKLY.', 'OBSESSION BUILDS THE CHANNEL.'], "OF EDITING: WHO'S STILL GOING?", 'Three people start a YouTube channel on the same day. Only one builds it.', ['video editing', 'youtube', 'content creator'], {'glyph': ['CUT', '+1']}),
 ('bench-press', 'bench', 150, 'Bench Press', 'REPS TODAY', 'TOTAL REPS', 1, 2, 'NEW BENCH. SAME START.', "WHO'S STILL PRESSING?",
  ["CHEST DAY!", "THE BAR IS STUCK...", "NO SPOTTER TODAY.", "MAYBE MONDAY."], ["ONE MORE REP.", "SAME BENCH. EVERY WEEK."], ["PUSH.", "AGAIN.", "ADD PLATES."],
  ['MOTIVATION LIES DOWN.', 'DISCIPLINE PRESSES WEEKLY.', 'OBSESSION MOVES THE WEIGHT.'], "OF BENCH PRESS: WHO'S STILL GOING?", 'Three people start bench pressing on the same day. Only one moves the big weight.', ['bench press', 'chest workout', 'gym'], {}),
 ('football-juggling', 'kickups', 60, 'Football Juggling', 'TOUCHES TODAY', 'TOTAL TOUCHES', 1, 3, 'NEW BALL. SAME START.', "WHO'S STILL JUGGLING?",
  ["LIKE A PRO!", "IT KEEPS DROPPING...", "THE BALL IS FLAT.", "I'LL PLAY FIFA."], ["ONE MORE TOUCH.", "SAME DRILL. EVERY DAY."], ["TOUCH.", "AGAIN.", "DON'T DROP IT."],
  ['MOTIVATION KICKS THE BALL.', 'DISCIPLINE TRAINS DAILY.', 'OBSESSION NEVER DROPS IT.'], "OF JUGGLING: WHO'S STILL GOING?", 'Three people start juggling a football on the same day. Only one never drops it.', ['football', 'soccer skills', 'keepy uppy'], {}),
 ('painting', 'easel', 200, 'Painting', 'BRUSH STROKES TODAY', 'TOTAL BRUSH STROKES', 5, 3, 'NEW CANVAS. SAME START.', "WHO'S STILL PAINTING?",
  ["MASTERPIECE TIME!", "IT LOOKS MESSY...", "PAINT IS EXPENSIVE.", "ART IS A HOBBY."], ["ONE MORE STROKE.", "ONE HOUR. EVERY DAY."], ["PAINT.", "AGAIN.", "NOT FINISHED."],
  ['MOTIVATION BUYS THE PAINT.', 'DISCIPLINE PAINTS DAILY.', 'OBSESSION FILLS THE GALLERY.'], "OF PAINTING: WHO'S STILL GOING?", 'Three people start painting on the same day. Only one fills a gallery.', ['painting', 'art', 'artist'], {}),
 ('dips', 'dips', 60, 'Dips', 'DIPS TODAY', 'TOTAL DIPS', 1, 2, 'NEW BARS. SAME START.', "WHO'S STILL DIPPING?",
  ["TRICEPS LOADING!", "MY ARMS ARE SHAKING...", "MY SHOULDERS CLICK.", "I'LL DO CURLS."], ["DOWN. UP. CONTROL.", "SAME BARS. EVERY DAY."], ["DOWN.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION TRIES ONE.', 'DISCIPLINE DIPS DAILY.', 'OBSESSION GETS STRONG.'], "OF DIPS: WHO'S STILL GOING?", 'Three people start doing dips on the same day. Only one gets strong.', ['dips', 'calisthenics', 'triceps'], {}),
 ('singing', 'mic', 90, 'Singing', 'NOTES TODAY', 'TOTAL NOTES SUNG', 1, 3, 'NEW VOICE. SAME START.', "WHO'S STILL SINGING?",
  ["SUPERSTAR MODE!", "MY VOICE CRACKED...", "I CAN'T HIT THAT NOTE.", "SHOWER SINGING ONLY."], ["ONE MORE SCALE.", "WARM UP. EVERY DAY."], ["SING.", "AGAIN.", "HIGHER."],
  ['MOTIVATION GRABS THE MIC.', 'DISCIPLINE PRACTICES DAILY.', 'OBSESSION SELLS OUT SHOWS.'], "OF SINGING: WHO'S STILL GOING?", 'Three people start singing practice on the same day. Only one sells out shows.', ['singing', 'vocal practice', 'singer'], {'glyph': ['\u266a', '\u266b']}),
 ('box-jumps', 'boxjump', 50, 'Box Jumps', 'JUMPS TODAY', 'TOTAL JUMPS', 1, 2, 'NEW BOX. SAME START.', "WHO'S STILL JUMPING?",
  ["HOPS INCOMING!", "MY SHINS HURT...", "THE BOX IS TOO HIGH.", "I'LL DO STAIRS... SOMEDAY."], ["LAND SOFT. AGAIN.", "SAME BOX. EVERY DAY."], ["JUMP.", "AGAIN.", "HIGHER BOX."],
  ['MOTIVATION JUMPS ONCE.', 'DISCIPLINE JUMPS DAILY.', 'OBSESSION RAISES THE BOX.'], "OF BOX JUMPS: WHO'S STILL GOING?", 'Three people start box jumps on the same day. Only one keeps raising the box.', ['box jumps', 'plyometrics', 'explosive'], {'reps': (8, 8, 11, 10, 14)}),
 ('math', 'writing', 75, 'Math Practice', 'PROBLEMS TODAY', 'TOTAL PROBLEMS SOLVED', 1, 2, 'NEW TEXTBOOK. SAME START.', "WHO'S STILL SOLVING?",
  ["EINSTEIN MODE!", "WHAT IS X?!", "I'M NOT A MATH PERSON.", "CALCULATOR EXISTS."], ["ONE MORE PROBLEM.", "ONE HOUR. EVERY DAY."], ["SOLVE.", "AGAIN.", "HARDER ONES."],
  ['MOTIVATION OPENS THE BOOK.', 'DISCIPLINE SOLVES DAILY.', 'OBSESSION MASTERS MATH.'], "OF MATH: WHO'S STILL GOING?", 'Three students start math practice on the same day. Only one masters it.', ['math', 'study motivation', 'student'], {}),
 ('heavy-bag', 'bag', 200, 'Heavy Bag', 'PUNCHES TODAY', 'TOTAL PUNCHES', 1, 2, 'NEW BAG. SAME START.', "WHO'S STILL HITTING?",
  ["KNOCKOUT POWER!", "MY KNUCKLES HURT...", "THE BAG HITS BACK.", "BOXING IS VIOLENT."], ["ONE. TWO. AGAIN.", "SAME BAG. EVERY DAY."], ["HIT.", "HARDER.", "ONE MORE ROUND."],
  ['MOTIVATION HITS THE BAG.', 'DISCIPLINE TRAINS DAILY.', 'OBSESSION BECOMES A CHAMPION.'], "OF THE HEAVY BAG: WHO'S STILL GOING?", 'Three people start hitting the heavy bag on the same day. Only one becomes a champion.', ['boxing', 'heavy bag', 'punching'], {}),
 ('walking', 'walk', 100, 'Walking', 'STEPS TODAY', 'TOTAL STEPS', 100, 3, 'NEW SHOES. SAME START.', "WHO'S STILL WALKING?",
  ["10K STEPS? EASY!", "MY FEET HURT...", "IT'S TOO COLD OUTSIDE.", "I'LL DRIVE."], ["ONE MORE BLOCK.", "10,000 STEPS. EVERY DAY."], ["WALK.", "FASTER.", "KEEP GOING."],
  ['MOTIVATION TAKES A WALK.', 'DISCIPLINE WALKS DAILY.', 'OBSESSION CHANGES THE BODY.'], "OF WALKING: WHO'S STILL GOING?", 'Three people start walking 10,000 steps a day on the same day. Only one changes their body.', ['walking', '10000 steps', 'weight loss'], {}),
 ('archery', 'archery', 120, 'Archery', 'ARROWS TODAY', 'TOTAL ARROWS', 1, 3, 'NEW BOW. SAME START.', "WHO'S STILL SHOOTING?",
  ["ROBIN HOOD!", "I MISSED AGAIN...", "THE WIND IS UNFAIR.", "BOWS ARE OLD SCHOOL."], ["DRAW. AIM. RELEASE.", "50 ARROWS. EVERY DAY."], ["AIM.", "AGAIN.", "BULLSEYE NEXT."],
  ['MOTIVATION SHOOTS ONE ARROW.', 'DISCIPLINE SHOOTS DAILY.', 'OBSESSION HITS THE BULLSEYE.'], "OF ARCHERY: WHO'S STILL GOING?", 'Three people pick up a bow on the same day. Only one hits the bullseye.', ['archery', 'focus', 'aim'], {'reps': (8, 8, 11, 10, 13)}),
 ('cooking', 'chop', 60, 'Cooking', 'VEGGIES CHOPPED TODAY', 'TOTAL VEGGIES CHOPPED', 1, 3, 'NEW KITCHEN. SAME START.', "WHO'S STILL COOKING?",
  ["CHEF MODE!", "I CUT MY FINGER...", "TAKEOUT IS FASTER.", "I'LL ORDER PIZZA."], ["ONE MORE MEAL.", "HOME COOKED. EVERY DAY."], ["CHOP.", "FASTER.", "NEXT DISH."],
  ['MOTIVATION BUYS THE KNIFE.', 'DISCIPLINE COOKS DAILY.', 'OBSESSION BECOMES A CHEF.'], "OF COOKING: WHO'S STILL GOING?", 'Three people start cooking at home on the same day. Only one becomes a chef.', ['cooking', 'meal prep', 'healthy eating'], {}),
 ('handstand', 'handstand', 150, 'Handstands', 'SECONDS UPSIDE DOWN TODAY', 'TOTAL SECONDS UPSIDE DOWN', 5, 2, 'NEW SKILL. SAME START.', "WHO'S STILL BALANCING?",
  ["UPSIDE DOWN, BABY!", "THE WORLD IS SPINNING...", "MY WRISTS HURT.", "GRAVITY WINS."], ["BALANCE. BREATHE.", "SAME WALL. EVERY DAY."], ["HOLD.", "HOLD.", "NO WALL NEEDED."],
  ['MOTIVATION FALLS OVER.', 'DISCIPLINE PRACTICES DAILY.', 'OBSESSION DEFIES GRAVITY.'], "OF HANDSTANDS: WHO'S STILL GOING?", 'Three people start handstand practice on the same day. Only one defies gravity.', ['handstand', 'calisthenics', 'balance'], {'reps': (6, 8, 12, 10, 16)}),
 ('golf', 'golf', 60, 'Golf Putting', 'PUTTS TODAY', 'TOTAL PUTTS', 1, 3, 'NEW PUTTER. SAME START.', "WHO'S STILL PUTTING?",
  ["HOLE IN ONE!", "IT ROLLED PAST AGAIN...", "THE GREEN IS BUMPY.", "GOLF IS FOR RETIREES."], ["SAME STROKE. AGAIN.", "50 PUTTS. EVERY DAY."], ["PUTT.", "AGAIN.", "NOT PERFECT YET."],
  ['MOTIVATION TAKES A SWING.', 'DISCIPLINE PUTTS DAILY.', 'OBSESSION SINKS EVERY PUTT.'], "OF PUTTING: WHO'S STILL GOING?", 'Three people start putting practice on the same day. Only one sinks every putt.', ['golf', 'putting', 'practice'], {'reps': (8, 8, 11, 10, 13)}),
 ('rowing', 'row', 100, 'Rowing', 'METERS TODAY', 'TOTAL METERS', 10, 3, 'NEW ROWER. SAME START.', "WHO'S STILL ROWING?",
  ["OLYMPICS, HERE I COME!", "MY BACK IS BURNING...", "THE MACHINE IS LOUD.", "I'LL BUY A BOAT."], ["LEGS. BACK. ARMS.", "SAME PACE. EVERY DAY."], ["PULL.", "HARDER.", "NOT DONE YET."],
  ['MOTIVATION SITS ON THE ROWER.', 'DISCIPLINE ROWS DAILY.', 'OBSESSION ROWS THE OCEAN.'], "OF ROWING: WHO'S STILL GOING?", 'Three people start rowing on the same day. Only one rows the ocean.', ['rowing', 'cardio', 'full body workout'], {'reps': (10, 9, 13, 11, 15)}),
 ('violin', 'violin', 90, 'Violin', 'BOW STROKES TODAY', 'TOTAL BOW STROKES', 1, 3, 'NEW VIOLIN. SAME START.', "WHO'S STILL PLAYING?",
  ["CONCERT HALL VIBES!", "IT SOUNDS LIKE A CAT...", "MY NECK HURTS.", "I'LL LISTEN ON SPOTIFY."], ["ONE MORE SCALE.", "30 MINUTES. EVERY DAY."], ["PLAY.", "AGAIN.", "IN TUNE NEXT."],
  ['MOTIVATION SQUEAKS ONCE.', 'DISCIPLINE PRACTICES DAILY.', 'OBSESSION PLAYS THE HALL.'], "OF VIOLIN: WHO'S STILL GOING?", 'Three people pick up a violin on the same day. Only one plays the concert hall.', ['violin', 'music practice', 'musician'], {'glyph': ['\u266a', '\u266b']}),
 ('woodworking', 'hammer', 80, 'Woodworking', 'NAILS TODAY', 'TOTAL NAILS', 1, 3, 'NEW TOOLS. SAME START.', "WHO'S STILL BUILDING?",
  ["LET'S BUILD!", "I HIT MY THUMB...", "WOOD IS EXPENSIVE.", "I'LL BUY IKEA."], ["ONE MORE NAIL.", "ONE PROJECT. EVERY WEEK."], ["HIT.", "AGAIN.", "BUILD MORE."],
  ['MOTIVATION BUYS THE HAMMER.', 'DISCIPLINE BUILDS WEEKLY.', 'OBSESSION BUILDS THE HOUSE.'], "OF WOODWORKING: WHO'S STILL GOING?", 'Three people pick up a hammer on the same day. Only one builds the house.', ['woodworking', 'diy', 'building'], {'reps': (8, 8, 11, 10, 14)}),
 ('mountain-climbers', 'climbers', 30, 'Mountain Climbers', 'REPS TODAY', 'TOTAL REPS', 1, 2, 'NEW HABIT. SAME START.', "WHO'S STILL CLIMBING?",
  ["CARDIO KING!", "I CAN'T BREATHE...", "MY WRISTS HURT.", "I'LL CLIMB A REAL MOUNTAIN."], ["KNEES IN. AGAIN.", "SAME SETS. EVERY DAY."], ["FASTER.", "AGAIN.", "NOT DONE YET."],
  ['MOTIVATION CLIMBS ONCE.', 'DISCIPLINE CLIMBS DAILY.', 'OBSESSION REACHES THE TOP.'], "OF MOUNTAIN CLIMBERS: WHO'S STILL GOING?", 'Three people start mountain climbers on the same day. Only one reaches the top.', ['mountain climbers', 'hiit', 'cardio'], {}),
 ('gardening', 'garden', 90, 'Gardening', 'SEEDS TODAY', 'TOTAL SEEDS PLANTED', 1, 3, 'NEW GARDEN. SAME START.', "WHO'S STILL GROWING?",
  ["GREEN THUMB!", "NOTHING IS GROWING...", "IT'S ALL DIRT.", "PLASTIC PLANTS LOOK FINE."], ["ONE MORE SEED.", "WATER. EVERY DAY."], ["PLANT.", "AGAIN.", "GROW MORE."],
  ['MOTIVATION PLANTS ONE SEED.', 'DISCIPLINE WATERS DAILY.', 'OBSESSION GROWS A FOREST.'], "OF GARDENING: WHO'S STILL GOING?", 'Three people start a garden on the same day. Only one grows a forest.', ['gardening', 'plants', 'patience'], {'reps': (8, 8, 11, 10, 14)}),
 ('tennis', 'tennis', 100, 'Tennis', 'SHOTS TODAY', 'TOTAL SHOTS', 1, 3, 'NEW RACKET. SAME START.', "WHO'S STILL SWINGING?",
  ["ACE!", "I KEEP HITTING THE NET...", "THE SUN IS IN MY EYES.", "TENNIS IS TOO HARD."], ["SAME SWING. AGAIN.", "100 BALLS. EVERY DAY."], ["SWING.", "AGAIN.", "HARDER."],
  ['MOTIVATION SWINGS ONCE.', 'DISCIPLINE TRAINS DAILY.', 'OBSESSION WINS THE TROPHY.'], "OF TENNIS: WHO'S STILL GOING?", 'Three people pick up a racket on the same day. Only one wins the trophy.', ['tennis', 'tennis practice', 'sports'], {'reps': (9, 8, 12, 11, 14)}),
 ('juggling', 'juggle', 50, 'Juggling', 'CATCHES TODAY', 'TOTAL CATCHES', 1, 2, 'NEW BALLS. SAME START.', "WHO'S STILL JUGGLING?",
  ["CIRCUS TIME!", "THEY ALL FELL...", "I NEED MORE HANDS.", "TWO BALLS IS ENOUGH."], ["ONE MORE CATCH.", "15 MINUTES. EVERY DAY."], ["CATCH.", "AGAIN.", "ADD A BALL."],
  ['MOTIVATION DROPS THE BALLS.', 'DISCIPLINE PRACTICES DAILY.', 'OBSESSION JUGGLES FIVE.'], "OF JUGGLING: WHO'S STILL GOING?", 'Three people start learning to juggle on the same day. Only one juggles five balls.', ['juggling', 'new skill', 'practice'], {}),
 ('cold-showers', 'shower', 30, 'Cold Showers', 'SECONDS TODAY', 'TOTAL SECONDS', 10, 2, 'NEW HABIT. SAME START.', "WHO'S STILL STANDING?",
  ["ICE MODE!", "IT'S FREEZING!!", "I'LL CATCH A COLD.", "WARM WATER IS FINE."], ["BREATHE. STAY.", "TWO MINUTES. EVERY MORNING."], ["STAY.", "STAY.", "COLDER."],
  ['MOTIVATION TURNS IT ON.', 'DISCIPLINE STAYS DAILY.', 'OBSESSION FEARS NOTHING.'], "OF COLD SHOWERS: WHO'S STILL GOING?", 'Three people start cold showers on the same day. Only one fears nothing.', ['cold shower', 'mental toughness', 'morning routine'], {'reps': (6, 8, 12, 10, 16)}),
 ('hiking', 'hike', 90, 'Hiking', 'KM TODAY', 'TOTAL KM HIKED', 1, 3, 'NEW BOOTS. SAME START.', "WHO'S STILL HIKING?",
  ["SUMMIT TIME!", "THIS HILL IS ENDLESS...", "IT MIGHT RAIN.", "I'LL WATCH A DOCUMENTARY."], ["ONE MORE KM.", "SAME TRAIL. EVERY WEEKEND."], ["CLIMB.", "HIGHER.", "NEXT SUMMIT."],
  ['MOTIVATION STARTS THE TRAIL.', 'DISCIPLINE HIKES WEEKLY.', 'OBSESSION CLIMBS EVEREST.'], "OF HIKING: WHO'S STILL GOING?", 'Three people start hiking on the same day. Only one climbs the big mountain.', ['hiking', 'outdoors', 'adventure'], {}),
 ('stretching', 'stretch', 100, 'Stretching', 'STRETCHES TODAY', 'TOTAL STRETCHES', 1, 3, 'NEW MAT. SAME START.', "WHO'S STILL STRETCHING?",
  ["SPLITS SOON!", "I CAN'T TOUCH MY TOES...", "I'M JUST NOT FLEXIBLE.", "MY BODY IS STIFF FOREVER."], ["REACH. BREATHE.", "10 MINUTES. EVERY DAY."], ["REACH.", "DEEPER.", "FURTHER."],
  ['MOTIVATION REACHES ONCE.', 'DISCIPLINE STRETCHES DAILY.', 'OBSESSION HITS THE SPLITS.'], "OF STRETCHING: WHO'S STILL GOING?", 'Three people start stretching on the same day. Only one hits the splits.', ['stretching', 'flexibility', 'mobility'], {'reps': (10, 8, 12, 10, 15)}),
]

DEF_REPS = (12, 10, 15, 13, 21)
STATIC_TOT = {}

def nice(x):
    x = int(round(x))
    return x if x < 1000 else x - x % 7 + 3

def build():
    os.makedirs('cfg', exist_ok=True)
    start = datetime.date(2026, 12, 24)
    out = []
    for n, row in enumerate(C):
        (slug, act, day, name, ut, utot, step, qd, sub1, q, ml, dl, ol, ver, tsub, hook, tags, opts) = row
        m, d, o, d2, o2 = opts.get('reps', DEF_REPS)
        date = start + datetime.timedelta(days=n)
        wk = date.weekday()
        hhmm = '13:00' if wk >= 5 else '18:00'
        m_total = m * step + int((qd - 1) * m * step * 0.55)
        d_tot = nice((day - 1) * d * step * 1.35 + d * step)
        o_tot = nice((day - 1) * o * step * 2.7 + o * step)
        title = f'Day 1 vs Day {day} of {name}: Motivation vs Discipline vs Obsession #shorts'
        assert len(title) <= 100, title
        desc = (f"{hook}\n\n{ver[0].title()}\n{ver[1].title()}\n{ver[2].title()}\n\n"
                f"Which one are you? Comment below and follow for a new one every day.\n\n"
                f"#motivation #discipline #{tags[0].replace(' ', '')} #selfimprovement #mindset")
        alltags = ['motivation', 'discipline', 'obsession'] + tags + [f'day 1 vs day {day}', 'stickman animation', 'self improvement']
        cfg = dict(slug=slug, act=act, day=day, name=name, unit_today=ut, unit_total=utot, step=step, quit_day=qd,
                   sub1=sub1, question=q, lines={'M': ml, 'D': dl, 'O': ol}, verdicts=ver, thumb_sub=tsub,
                   m_reps=m, d_reps=d, o_reps=o, d_reps2=d2, o_reps2=o2, m_total=m_total, d_tot=d_tot, o_tot=o_tot,
                   glyph=opts.get('glyph'), seed=n, date=str(date), publish_et=f'{date} {hhmm}',
                   publish_at=f'{date}T{hhmm}:00-05:00', file=f'{date}-{slug}-day1-vs-day{day}',
                   concept=f'{name.lower()} (Day 1 vs Day {day})', title=title, description=desc, tags=alltags[:10])
        json.dump(cfg, open(f'cfg/{n + 1:02d}-{slug}.json', 'w'), indent=1)
        out.append(cfg)
    return out

if __name__ == '__main__':
    cs = build()
    print(len(cs), len({c['slug'] for c in cs}), len({c['act'] for c in cs}))
    for c in cs[:3] + cs[-2:]:
        print(c['publish_at'], c['title'], c['d_tot'], c['o_tot'])
