# isahhah.com

**Build your strength.** A personalised, military-inspired home-training app for adults.

The first release contains three weeks of training: nine strength sessions and six optional low-impact conditioning sessions, with 81 animated movement guides and female coaching. The 81 count includes regressions, progressions, left/right guides, warm-ups and cooldowns. The schedule uses 50 distinct main-work station entries and retains the opening session for the final comparison.

Sessions contain 10, 12 or 14 active minutes according to the selected level, including a 2-minute warm-up and a 2-minute cooldown with stretching. Each session has a warm-up and cooldown matched to its main movements, with four 30-second movements in each block. The first cooldown movement eases the pace before three targeted stretches. The preview explains the muscle focus and shows each demonstration. Day 19 repeats day 1 for comparison. Each session has six 30-second breaks and 40 seconds at the midpoint; other movements follow straight on, never more than two in a row, with a 10-second pause where that means moving between standing and the mat. Rest is tracked separately. Timed practice also counts toward the hard 15-minute active cap. Onboarding asks about experience, goals, equipment, schedule, floor capability and exercise restrictions before assigning a routine. Progress stays in the current browser.

Each timed movement has a **Skip exercise** control (or **Skip practice**), and every rest has **Skip break** alongside the option to add 30 seconds. Skipping advances only the current interval, preserves pause/play state and credits no skipped time. Skips are saved in the session journal; a session with no active movement is not marked complete, and sessions with skipped movements are excluded from the day 1/day 19 comparison.

The screen stays on during a running session, and for ten minutes after the last touch, key press or scroll, in browsers that support the Screen Wake Lock API (`public/stay-awake.js`).

Countdown tones mark each of the last five seconds of every movement and break; **Tones** turns them off.

## Run and check

Serve `public/` using a static web server, for example:

```sh
python3 -m http.server 8766 --directory public
npm test
```

All runtime dependencies and media are served locally from this app. The pinned Three.js dependency is vendored in `public/vendor/` so the production app makes no runtime CDN requests. Vercel serves `public/` using the checked-in configuration. The custom icon is configured for the browser, Apple home-screen shortcut and web app manifest.

## Reusable animations

`public/media/3d/instructor.glb` contains the approved female instructor in shorts and all 81 authored animations. The app plays them directly, with pause, front/side views and free camera rotation. The original approved squat MP4 remains available in `public/media/squat.mp4`.

Movements are written in `animation/motion/` and need only Node:

- `moves.js` describes each exercise the way a coach would: tempo, joint angles, foot and hand contacts.
- `rig.js` turns that into a pose: a bending spine, shoulder blades that follow the arms, feet that roll from heel to toe, hands and feet that stay where they are planted.
- `timing.js` and `perform.js` add natural acceleration and let the arms, trunk and gaze trail the hips slightly.

After changing a movement, write it into the model and refresh the pictures (see Illustrations):

```sh
npm run motion
```

`animation/motion/preview.html`, opened through the illustration server, shows filmstrips of the movements before they are written: run `strip(['squat','march'])` or `play('squat')` in the console. Demonstrations always play at the speed they are written, so tempo is set in `moves.js`, not in the app. `tests/motion.test.mjs` checks tempo, seamless loops and sudden jumps.

The character itself comes from `animation/source/instructor.blend`; textures are packed. `animation/build_library.py` and the other Python files made the first version of the motion in Blender 4.5 LTS. Running that script replaces the current movements, so run `npm run motion` afterwards if the character ever has to be exported again.

No MPFB installation or paid generation service is needed to rebuild from that source. MakeHuman assets are CC0; the asset license is included next to the source. Third-party Three.js and Kokoro licenses accompany their distributed files. The production bundle combines 44 previously generated coaching recordings with 39 recordings made locally using the Kokoro female voice. No new paid generation calls were made for this library.

## Illustrations

The pictures across the app are "motion plates": the same instructor drawn at the start, middle and working position of each movement. They are rendered from `instructor.glb` with the flat ink shading used by the live guide, so a picture always matches its animation. The finished files are in `public/media/plates/`, one per movement, plus the home-page figures; the sharing picture is `public/icons/share.jpg`.

To redraw them after changing a movement, run the local studio, open http://localhost:8767, wait for the model to load and run `studio.publish()` in the browser console:

```sh
node animation/plates/server.mjs
```

Camera angles and moments are set per movement in `animation/plates/config.js`. Icons, progress chevrons and session timelines are drawn in `public/graphics.js`. The Inter typeface is served from `public/fonts/` with its licence.

## Verification and limits

Tests cover all three weeks across 810 profile/schedule combinations, time caps, rest accounting, substitutions, media coverage and icon configuration. All 81 motions pass authored limb-reach and loop-closure checks. Review images were inspected for standing and floor poses; these are production checks, not a qualified trainer's assessment or clinical validation.

This mat-and-chair foundation has limited progressive pulling resistance. It is general fitness, not rehabilitation or military test preparation. More than three weeks will be added only with the owner's go-ahead.

See [the training programme](docs/training-program.md).
