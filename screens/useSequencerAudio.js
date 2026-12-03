import { useAudioPlayer } from 'expo-audio';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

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
  // Create one audio player for each instrument.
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

  // Always use the latest pattern without restarting the audio players.
  patternRef.current = pattern;

  // Play all active instruments for one sequencer step.
  const playStep = useCallback(
    (stepIndex) => {
      setCurrentStep(stepIndex);

      players.forEach((player, rowIndex) => {
        const isActive =
          patternRef.current?.[rowIndex]?.[stepIndex];

        if (isActive) {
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

  const startPlayback = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    stepRef.current = 0;
    setCurrentStep(-1);
    setIsPlaying(true);
  }, []);

  const stopPlayback = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    players.forEach((player) => {
      player.pause();
    });

    setCurrentStep(-1);
    setIsPlaying(false);
  }, [players]);

  // Schedule each step against a target time to reduce timer drift.
  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const safeBpm = Math.max(40, Math.min(200, bpm));
    const stepDuration = 60000 / (safeBpm * 4);

    let nextStepTime = Date.now();

    const scheduleNextStep = () => {
      playStep(stepRef.current);

      stepRef.current = (stepRef.current + 1) % 16;
      nextStepTime += stepDuration;

      const delay = Math.max(0, nextStepTime - Date.now());

      timerRef.current = setTimeout(scheduleNextStep, delay);
    };

    scheduleNextStep();

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, bpm, playStep]);

  // Clean up players when the screen using this hook unmounts.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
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