# Jungle Grid

A jungle and drum & bass step sequencer that runs in your browser. Press Play and the frog hops on the kick, the macaw flaps on the snare, the croc snaps to the bass, a butterfly dances to the Rhodes, and the fireflies follow the hats. Busier beats bring out a monkey and a jaguar, lots of hats bring rain, and a dirty bass brings the night.

## Making a beat

- **Paint steps** by clicking or dragging along a track. Paint over a matching step to erase it.
- **Pick a brush:** Hit is full volume, Ghost is a quiet hit, and Roll squeezes two fast hits into one step.
- **Load a beat** to start from a chopped break, two-step roller, half-time or snare rush.
- **Set the length** from 4 to 64 steps. The grid shows one bar (16 steps) at a time. Shortening a pattern hides steps without deleting them.
- **Repeat ×2** doubles the pattern and copies it into the new half, ready for a variation.
- **Remove bar** takes out the bar on screen and closes the gap.
- **Fill** ends the bar on screen with a drum fill. Press it again for a different one.
- **Humanise** plays each hit slightly late and uneven, a bit differently every time round.
- **Shape each track** with mute, solo, pitch and level. Open its settings to change the sound, name or colour, or to duplicate or delete it.
- **Pick sounds by ear:** the sound pop-up has 28 from the Amen break and 17 grumpier ones. Tap any to hear it, then press OK to use it. **Add track** opens it too.
- **Play the bass:** pick a note, then tap a step for a short one or drag for a long one. Tap a note to change its pitch, or again to remove it. **Slide** glides in from the note before.
- **Shape the bass** with Detune, Motion, Dirt, Filter, Reso, Wobble, Vary (each note comes out different), Glide, Sub and Duck (dips under the kick). Or start from one of five sounds.
- **Add chords and melody** with the Rhodes, an electric piano. It works like the bass, and each note can be a chord such as Minor 9. Shape it with Tone, Bell, Drive, Tremolo, Ring, Echo and Space.
- **Build a song:** New part copies the one on screen so you can vary it. Parts share a kit, tempo and instrument sounds. Line them up, set how often each repeats, and press Play song.
- **Jam** on eight big animal pads, by touch or with keys 1 to 8. Press Record while the beat plays to write your taps into it.
- **Export MIDI** to carry on in a DAW. Swing, ghosts, rolls and humanising are included, and muted tracks are left out. In song mode you get the whole song.

- **Play in Pad Habits** opens your beat as a level in [Pad Habits](https://rosc0.github.io/pad-habits/), a finger-drumming game. In song mode you get the whole song.
- **Share link** puts the whole beat in a web address. Nothing is uploaded. Opening someone's link never replaces your own beat unless you say so.

Your pattern saves itself in the browser, and every edit can be undone.

## Playing offline

After one visit the whole app works without a connection, sounds included. To install it, press **Install app** where your browser offers it. On iPhone or iPad, use Safari's **Share > Add to Home Screen**. The installed iPhone app keeps its own saved beat, so bring one across with a share link.

| Key | Action |
| --- | --- |
| Space | Play or stop |
| Enter | Paint the focused step |
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Shift + Z, or Ctrl + Y | Redo |
| 1 to 8 | Play a pad in Jam |
| Arrow keys | Turn the focused knob |

## Running it

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pattern, saving, timing and MIDI tests
npm run lint
npm run typecheck
npm run build      # type check, then build the static site into dist/
npm start          # serve dist/ locally, also on port 3000
```

## Deploying

Every push to `master` is tested, linted, built and published to GitHub Pages by `.github/workflows/deploy.yml`. Pull requests get the same checks but are not published.

The build uses relative addresses, so it works at `/jungle-grid/` with nothing to configure.

To set it up once, go to **Settings > Pages** in the repository and set **Source** to **GitHub Actions**.

## How it's built

Vite, React, TypeScript, CSS modules and the Web Audio API. The only other runtime dependency is the DM Sans font, which is bundled with the site.

```
index.html        Page shell: title, icon and theme colour
src/
├── main.tsx      Starts the app
├── globals.css   Design tokens and base styles
├── audio/        DrumEngine schedules and plays sounds, ReeseBass and Rhodes are the synths. No React here.
├── components/
│   ├── controls/ Play, brushes, tempo and pattern actions
│   ├── jam/      Animal pads
│   ├── scene/    The pixel jungle
│   ├── song/     Parts and running order
│   ├── synth/    Note rows, note keys and knobs for the bass and Rhodes
│   ├── tracks/   Track rows, step pads and track settings
│   └── ui/       Button, Knob, NumberField, Icon
├── constants/    Sounds, starter beats and limits
├── hooks/        Connect the pattern and audio engine to React
├── lib/          Pure logic: pattern edits, undo, timing, MIDI, saving and share links
└── types/
pwa/              Service worker for offline use, and the plugin that builds it
tools/            Makes the grumpy drums
tests/            Run with Node's built-in test runner
```

Files in `lib/` and `constants/` import each other with `.ts` extensions so that Node can run them in tests without a build step.

**To change a grumpy drum**, edit its recipe in `tools/make-drums.ts` and run `npm run drums`.
**To add a sound**, put a WAV in `public/sounds` and add a line to `constants/samples.ts`.
**To add a bass or Rhodes sound**, add an entry to `constants/bass.ts` or `constants/keys.ts`.
**To add a fill**, add an entry to `constants/fills.ts`.
**To add a starter beat**, add an entry to `constants/presets.ts`, where `x` is a hit, `o` a ghost, `r` a roll and `.` is off.
