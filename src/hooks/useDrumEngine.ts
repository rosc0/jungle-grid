import { useCallback, useEffect, useRef, useState } from 'react';
import { DrumEngine } from '../audio/DrumEngine';
import type { Section } from '../lib/song';

const describeFailure = (failed: string[]) =>
  failed.length > 0
    ? `Couldn't load ${failed.join(', ')}. Check your connection, then press Play again.`
    : null;

/** Connects the audio engine to React state. */
export const useDrumEngine = (sections: Section[]) => {
  const [engine] = useState(() => new DrumEngine(sections));
  const [isPlaying, setIsPlaying] = useState(false);
  const [metronome, setMetronome] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** What was last asked for, in case Stop is pressed while sounds are still loading */
  const wantsToPlay = useRef(false);

  const soundsInUse = sections[0].pattern.tracks.map((track) => track.sampleId).join();

  // The engine isn't React state. It reads these on each step, so edits never restart the loop.
  /* eslint-disable react-hooks/immutability */
  useEffect(() => {
    engine.sections = sections;
  }, [engine, sections]);

  useEffect(() => {
    engine.metronome = metronome;
  }, [engine, metronome]);
  /* eslint-enable react-hooks/immutability */

  useEffect(() => {
    engine.loadSounds().then((failed) => {
      if (failed.length > 0) setError(describeFailure(failed));
    });
  }, [engine, soundsInUse]);

  useEffect(() => () => engine.stop(), [engine]);

  const togglePlay = useCallback(async () => {
    wantsToPlay.current = !wantsToPlay.current;
    setIsPlaying(wantsToPlay.current);

    if (!wantsToPlay.current) {
      engine.stop();
      return;
    }
    try {
      const failed = await engine.play();
      if (!wantsToPlay.current) engine.stop();
      setError(describeFailure(failed));
    } catch (cause) {
      console.error('Could not start audio:', cause);
      wantsToPlay.current = false;
      setIsPlaying(false);
      setError("Your browser wouldn't start audio. Reload the page and press Play again.");
    }
  }, [engine]);

  return {
    engine,
    isPlaying,
    togglePlay,
    metronome,
    toggleMetronome: useCallback(() => setMetronome((on) => !on), []),
    error,
    dismissError: useCallback(() => setError(null), []),
  };
};
