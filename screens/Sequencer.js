
import React, { useState, useCallback, useEffect, useRef } from 'react';

import {
  Text,
  View,
  Pressable,
  StyleSheet,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  Alert,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useAudioPlayer } from 'expo-audio';

import { savePattern, getPatterns } from '../firebase/database';
import { auth } from '../firebase/config';

// Audio files for each instrument.
const SOUNDS = {
  kick: require('../assets/sounds/kick-punch-beater.wav'),
  snare: require('../assets/sounds/snare-crisp.wav'),
  hiHat: require('../assets/sounds/hat-closed.wav'),
  cymbal: require('../assets/sounds/cymbal-modal.wav'),
  tom1: require('../assets/sounds/kick-boom-click.wav'),
  tom2: require('../assets/sounds/kick-click-click.wav'),
  clap: require('../assets/sounds/clap-wide.wav'),
};

const INSTRUMENTS = [
  'Kick',
  'Snare',
  'Hi-hat',
  'Cymbal',
  'Tom1',
  'Tom2',
  'Clap',
];

export function Sequencer({ navigation, route }) {
  const { width } = useWindowDimensions();

  const stepWidth = Math.max(22, Math.min(44, (width - 240) / 16));
  const gridWidth = (stepWidth + 2) * 16;

  // Create one audio player for each instrument.
  const kickPlayer = useAudioPlayer(SOUNDS.kick);
  const snarePlayer = useAudioPlayer(SOUNDS.snare);
  const hiHatPlayer = useAudioPlayer(SOUNDS.hiHat);
  const cymbalPlayer = useAudioPlayer(SOUNDS.cymbal);
  const tom1Player = useAudioPlayer(SOUNDS.tom1);
  const tom2Player = useAudioPlayer(SOUNDS.tom2);
  const clapPlayer = useAudioPlayer(SOUNDS.clap);

  const players = [
    kickPlayer,
    snarePlayer,
    hiHatPlayer,
    cymbalPlayer,
    tom1Player,
    tom2Player,
    clapPlayer,
  ];

  // Load a saved pattern if one was passed through navigation.
  const [pattern, setPattern] = useState(() =>
    route.params?.pattern?.pattern ??
    Array.from({ length: 7 }, () => Array(16).fill(false))
  );

  const [bpm, setBpm] = useState(() =>
    route.params?.pattern?.bpm ?? 120
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  const patternRef = useRef(pattern);
  const stepRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  // Lock landscape while on the sequencer.
  useFocusEffect(
    useCallback(() => {
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE
      ).catch((error) => {
        console.error('Orientation error:', error);
      });

      return () => {
        ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP
        ).catch((error) => {
          console.error('Orientation error:', error);
        });
      };
    }, [])
  );

  // Play all active instruments on a particular step.
  const playStep = useCallback((stepIndex) => {
    setCurrentStep(stepIndex);

    players.forEach((player, rowIndex) => {
      const isActive = patternRef.current?.[rowIndex]?.[stepIndex];

      if (isActive) {
        Promise.resolve(player.seekTo(0))
          .then(() => {
            player.play();
          })
          .catch((error) => {
            console.error(
              `Error playing ${INSTRUMENTS[rowIndex]}:`,
              error
            );
          });
      }
    });
  }, [
    kickPlayer,
    snarePlayer,
    hiHatPlayer,
    cymbalPlayer,
    tom1Player,
    tom2Player,
    clapPlayer,
  ]);

  // Start playback from step one.
  const startPlayback = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    stepRef.current = 0;
    playStep(0);
    setIsPlaying(true);
  }, [playStep]);

  // Stop playback.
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
  }, [
    kickPlayer,
    snarePlayer,
    hiHatPlayer,
    cymbalPlayer,
    tom1Player,
    tom2Player,
    clapPlayer,
  ]);

  // Advance through the 16 steps based on BPM.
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

  // Clean up audio when the component unmounts.
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      players.forEach((player) => {
        player.pause();
      });
    };
  }, [
    kickPlayer,
    snarePlayer,
    hiHatPlayer,
    cymbalPlayer,
    tom1Player,
    tom2Player,
    clapPlayer,
  ]);

  // Load the most recently saved pattern.
  useEffect(() => {
    if (route.params?.mode !== 'recent') return;

    let isActive = true;

    const loadRecentPattern = async () => {
      if (!auth.currentUser) {
        Alert.alert(
          'Login Required',
          'Please log in to continue editing your saved patterns.'
        );
        return;
      }

      try {
        const patterns = await getPatterns();

        if (!isActive) return;

        if (patterns.length === 0) {
          Alert.alert(
            'No Saved Patterns',
            'You have not saved any drum patterns yet.'
          );
          return;
        }

        const latestPattern = patterns[0];

        if (!Array.isArray(latestPattern.pattern)) {
          throw new Error('The saved pattern has an invalid format.');
        }

        setPattern(latestPattern.pattern);
        setBpm(latestPattern.bpm ?? 120);

        console.log('Loaded recent pattern:', latestPattern.name);
      } catch (error) {
        console.error('Error loading pattern:', error);

        if (isActive) {
          Alert.alert(
            'Loading Failed',
            error.message || 'Could not load your recent pattern.'
          );
        }
      }
    };

    loadRecentPattern();

    return () => {
      isActive = false;
    };
  }, [route.params?.mode]);

  // Toggle a step.
  const toggleStep = (rowIndex, stepIndex) => {
    setPattern((previous) => {
      const newPattern = previous.map((row) => [...row]);

      newPattern[rowIndex][stepIndex] =
        !newPattern[rowIndex][stepIndex];

      return newPattern;
    });
  };

  // Adjust BPM.
  const adjustBpm = (delta) => {
    setBpm((previous) =>
      Math.min(200, Math.max(40, previous + delta))
    );
  };

  // Save the current pattern to Firestore.
  const handleSave = () => {
    if (!auth.currentUser) {
      Alert.alert(
        'Login Required',
        'Please log in before saving drum patterns.'
      );
      return;
    }

    Alert.prompt(
      'Save Beat',
      'Enter a name for your drum pattern:',
      async (name) => {
        const trimmedName = name?.trim();

        if (!trimmedName) {
          Alert.alert(
            'Invalid Name',
            'Please enter a pattern name.'
          );
          return;
        }

        try {
          await savePattern({
            name: trimmedName,
            bpm,
            pattern,
            instruments: INSTRUMENTS,
          });

          Alert.alert(
            'Beat Saved!',
            `${trimmedName} was successfully saved to your account.`
          );
        } catch (error) {
          console.error('Error saving pattern:', error);

          Alert.alert(
            'Save Failed',
            error.message || 'Could not save your drum pattern.'
          );
        }
      },
      'plain-text',
      'My Beat'
    );
  };

  const goHome = () => {
    stopPlayback();
    navigation.navigate('Home');
  };

  return (
    <View style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.headerRow}>
        <View>
          <Text style={styles.mainTitle}>Beat editor</Text>
          <Text style={styles.subTitle}>
            Basic groove · Classic kit
          </Text>
        </View>

        <View style={styles.headerButtons}>
          <Pressable
            style={[
              styles.controlBtn,
              isPlaying && styles.activeControlBtn,
            ]}
            onPress={startPlayback}
          >
            <Text style={styles.controlBtnText}>▶ Play</Text>
          </Pressable>

          <Pressable
            style={[
              styles.controlBtn,
              !isPlaying && styles.activeControlBtn,
            ]}
            onPress={stopPlayback}
          >
            <Text style={styles.controlBtnText}>⏹ Stop</Text>
          </Pressable>

          <Pressable
            style={styles.homeButton}
            onPress={goHome}
          >
            <Text style={styles.homeButtonText}>Home</Text>
          </Pressable>

          <Pressable
            style={styles.saveButton}
            onPress={handleSave}
          >
            <Text style={styles.saveButtonText}>Save</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.statusText}>
        {isPlaying ? `Playing step ${currentStep + 1} of 16` : 'Stopped'}
      </Text>

      <View style={styles.mainLayout}>
        <View style={styles.gridSection}>
          <View style={styles.gridHeaderRow}>
            <Text style={styles.sectionTitle}>Your pattern</Text>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.horizontalScrollContainer}
            >
              <View style={{ width: gridWidth }}>
                <View style={styles.stepNumbersRow}>
                  {Array.from({ length: 16 }).map((_, index) => (
                    <Text
                      key={index}
                      style={[
                        styles.stepNumber,
                        {
                          width: stepWidth,
                          marginRight: 2,
                        },
                        index % 4 === 0 && styles.boldStepNumber,
                        currentStep === index && styles.currentStepNumber,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  ))}
                </View>

                {INSTRUMENTS.map((instrument, rowIndex) => (
                  <View
                    key={rowIndex}
                    style={styles.instrumentBlock}
                  >
                    <Text style={styles.instrumentLabel}>
                      {instrument}
                    </Text>

                    <View style={styles.stepsRow}>
                      {(pattern[rowIndex] || []).map((step, stepIndex) => (
                        <Pressable
                          key={stepIndex}
                          onPress={() =>
                            toggleStep(rowIndex, stepIndex)
                          }
                          style={[
                            styles.step,
                            { width: stepWidth },
                            step
                              ? styles.stepActive
                              : styles.stepInactive,
                            currentStep === stepIndex &&
                              styles.currentStep,
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>

            <View style={styles.legendRow}>
              <View style={styles.legendBox} />
              <Text style={styles.legendText}>
                Filled = sound on. Tap any step to change it.
              </Text>
            </View>
          </ScrollView>
        </View>

        <View style={styles.controlsSection}>
          <View style={styles.tempoSection}>
            <View style={styles.tempoHeaderRow}>
              <Text style={styles.tempoTitle}>Tempo</Text>
              <Text style={styles.tempoRange}>40–200 BPM</Text>
            </View>

            <View style={styles.bpmControls}>
              <Pressable
                style={styles.bpmBtn}
                onPress={() => adjustBpm(-1)}
              >
                <Text style={styles.bpmBtnText}>-</Text>
              </Pressable>

              <View style={styles.bpmValueBox}>
                <Text style={styles.bpmValue}>{bpm}</Text>
                <Text style={styles.bpmUnit}>BPM</Text>
              </View>

              <Pressable
                style={styles.bpmBtn}
                onPress={() => adjustBpm(1)}
              >
                <Text style={styles.bpmBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  scrollContent: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
    paddingLeft: 55,
    paddingRight: 55,
    paddingTop: 10,
    minHeight: 55,
  },

  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  mainTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 'bold',
    color: '#111111',
  },

  subTitle: {
    fontSize: 12,
    color: '#666666',
    marginTop: 1,
  },

  homeButton: {
    borderWidth: 1.5,
    borderColor: '#222222',
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
  },

  homeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111111',
  },

  saveButton: {
    borderWidth: 1.5,
    borderColor: '#222222',
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 20,
  },

  saveButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111111',
  },

  mainLayout: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },

  gridSection: {
    flex: 1,
  },

  gridHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 3,
    paddingHorizontal: 8,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111111',
  },

  horizontalScrollContainer: {
    flexGrow: 0,
  },

  stepNumbersRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },

  stepNumber: {
    textAlign: 'center',
    fontSize: 9,
    color: '#888888',
  },

  boldStepNumber: {
    fontWeight: 'bold',
    color: '#111111',
  },

  currentStepNumber: {
    color: '#007aff',
    fontWeight: 'bold',
  },

  instrumentBlock: {
    marginBottom: 3,
  },

  instrumentLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#222222',
    marginBottom: 1,
  },

  stepsRow: {
    flexDirection: 'row',
    gap: 2,
  },

  step: {
    height: 20,
    borderRadius: 3,
    borderWidth: 1,
  },

  stepInactive: {
    backgroundColor: '#ffffff',
    borderColor: '#cccccc',
  },

  stepActive: {
    backgroundColor: '#1c1c1e',
    borderColor: '#1c1c1e',
  },

  currentStep: {
    borderColor: '#007aff',
    borderWidth: 2,
  },

  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },

  legendBox: {
    width: 8,
    height: 8,
    backgroundColor: '#1c1c1e',
    borderRadius: 2,
    marginRight: 6,
  },

  legendText: {
    fontSize: 9,
    color: '#666666',
  },

  controlsSection: {
    width: 190,
    paddingRight: 20,
    justifyContent: 'flex-end',
  },

  controlBtn: {
    borderWidth: 1.5,
    borderColor: '#222222',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },

  activeControlBtn: {
    backgroundColor: '#f0f0f0',
  },

  controlBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111111',
  },

  statusText: {
    fontSize: 10,
    color: '#777777',
    marginLeft: 55,
    marginBottom: 2,
  },

  tempoSection: {
    marginTop: 'auto',
    marginBottom: 45,
    marginLeft: 8,
  },

  tempoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
  },

  tempoTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111111',
  },

  tempoRange: {
    fontSize: 10,
    color: '#777777',
  },

  bpmControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  bpmBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },

  bpmBtnText: {
    fontSize: 16,
    fontWeight: '400',
    color: '#111111',
  },

  bpmValueBox: {
    flex: 1,
    height: 32,
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },

  bpmValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#111111',
  },

  bpmUnit: {
    fontSize: 10,
    color: '#666666',
  },
});
