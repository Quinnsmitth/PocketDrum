
import { useAudioPlayer } from 'expo-audio';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

// One audio player for each sequencer instrument.
const SOUNDS = {
  kick: require('../assets/sounds/kick-punch-beater.wav'),
  snare: require('../assets/sounds/snare-crisp.wav'),
  hiHat: require('../assets/sounds/hat-closed.wav'),
  cymbal: require('../assets/sounds/cymbal-modal.wav'),
  tom1: require('../assets/sounds/kick-boom-click.wav'),
  tom2: require('../assets/sounds/kick-click-click.wav'),
  clap: require('../assets/sounds/clap-wide.wav'),
};

export function useSequencerAudio(pattern, bpm) {
  // These hooks must remain at the top level.
  const kickPlayer = useAudioPlayer(SOUNDS.kick);
  const snarePlayer = useAudioPlayer(SOUNDS.snare);
  const hiHatPlayer = useAudioPlayer(SOUNDS.hiHat);
  const cymbalPlayer = useAudioPlayer(SOUNDS.cymbal);
  const tom1Player = useAudioPlayer(SOUNDS.tom1);
  const tom2Player = useAudioPlayer(SOUNDS.tom2);
  const clapPlayer = useAudioPlayer(SOUNDS.clap);

  const players = useMemo(
    () => [
      kickPlayer,
      snarePlayer,
      hiHatPlayer,
      cymbalPlayer,
      tom1Player,
      tom2Player,
      clapPlayer,
    ],
    [
      kickPlayer,
      snarePlayer,
      hiHatPlayer,
      cymbalPlayer,
      tom1Player,
      tom2Player,
      clapPlayer,
    ]
  );

  const patternRef = useRef(pattern);
  const stepRef = useRef(0);
  const timerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  // Keep the latest pattern available to the playback timer.
  patternRef.current = pattern;

  // Play every instrument enabled on the selected step.
  const playStep = useCallback(
    (stepIndex) => {
      setCurrentStep(stepIndex);

      players.forEach((player, rowIndex) => {
        const isActive =
          patternRef.current?.[rowIndex]?.[stepIndex];

        if (isActive) {
          // Rewind each sound before playing it.
          Promise.resolve(player.seekTo(0))
            .then(() => player.play())
            .catch((error) => {
              console.error(
                `Error playing instrument row ${rowIndex}:`,
                error
              );
            });
        }
      });
    },
    [players]
  );

  // Start from the first step.
  const startPlayback = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    stepRef.current = 0;
    playStep(0);
    setIsPlaying(true);
  }, [playStep]);

  // Stop playback and clear the step indicator.
  const stopPlayback = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    players.forEach((player) => {
      player.pause();
    });

    setCurrentStep(-1);
    setIsPlaying(false);
  }, [players]);

  // Advance through the 16 steps.
  useEffect(() => {
    if (!isPlaying) return;

    const safeBpm = Math.max(40, Math.min(200, bpm));
    const stepDuration = 60000 / (safeBpm * 4);

    timerRef.current = setInterval(() => {
      stepRef.current = (stepRef.current + 1) % 16;
      playStep(stepRef.current);
    }, stepDuration);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, bpm, playStep]);

  // Clean up audio and timers when the screen unmounts.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      players.forEach((player) => {
        player.pause();
      });
    };
  }, [players]);

  return {
    isPlaying,
    currentStep,
    startPlayback,
    stopPlayback,
  };
}
