# Jungle Grid

A jungle and drum & bass step sequencer that runs in your browser. Press Play and the frog hops on the kick, the macaw flaps on the snare, and the fireflies follow the hats.

## Making a beat

- **Paint steps** by clicking or dragging along a track. Paint over a matching step to erase it.
- **Pick a brush:** Hit is full volume, Ghost is a quiet hit, and Roll squeezes two fast hits into one step.
- **Load a beat** to start from a chopped break, two-step roller, half-time or snare rush.
- **Set the length** from 4 to 64 steps. The grid shows one bar (16 steps) at a time. Shortening a pattern hides steps without deleting them.
- **Repeat ×2** doubles the pattern and copies it into the new half, ready for a variation.
- **Shape each track** with mute, solo, pitch and level. Open its settings to change the sound (there are 28), name or colour, or to duplicate or delete it.
- **Export MIDI** to carry on in a DAW. Swing, ghosts and rolls are included, and muted tracks are left out.

Your pattern saves itself in the browser, and every edit can be undone.

| Key | Action |
| --- | --- |
| Space | Play or stop |
| Enter | Paint the focused step |
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Shift + Z, or Ctrl + Y | Redo |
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
├── audio/        DrumEngine: schedules and plays sounds. Knows nothing about React.
├── components/
│   ├── controls/ Play, brushes, tempo and pattern actions
│   ├── scene/    The pixel jungle
│   ├── tracks/   Track rows, step pads and track settings
│   └── ui/       Button, Knob, NumberField, Icon
├── constants/    Sounds, starter beats and limits
├── hooks/        Connect the pattern and audio engine to React
├── lib/          Pure logic: pattern edits, undo, timing, MIDI and saving
└── types/
tests/            Run with Node's built-in test runner
```

Files in `lib/` and `constants/` import each other with `.ts` extensions so that Node can run them in tests without a build step.

**To add a sound**, put a WAV in `public/sounds` and add a line to `constants/samples.ts`.
**To add a starter beat**, add an entry to `constants/presets.ts`, where `x` is a hit, `o` a ghost, `r` a roll and `.` is off.
