
import React, { useState, useCallback, useEffect } from 'react';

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

import { savePattern, getPatterns } from '../firebase/database';
import { useSequencerAudio } from './useSequencerAudio';

const INSTRUMENTS = [
  'Kick',
  'Snare',
  'Hi-hat',
  'Cymbal',
  'Tom1',
  'Tom2',
  'Clap',
];

const STEP_COUNT = 16;

export default function Sequencer({ navigation, route }) {
  const { width } = useWindowDimensions();

  const [pattern, setPattern] = useState(
    () =>
      route.params?.pattern?.pattern ??
      Array.from(
        { length: INSTRUMENTS.length },
        () => Array(STEP_COUNT).fill(false)
      )
  );

  const [bpm, setBpm] = useState(
    () => route.params?.pattern?.bpm ?? 120
  );

  const {
    isPlaying,
    currentStep,
    startPlayback,
    stopPlayback,
  } = useSequencerAudio(pattern, bpm);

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

  // Load the most recent saved pattern when requested.
  useEffect(() => {
    const loadRecentPattern = async () => {
      if (route.params?.mode !== 'recent') {
        return;
      }

      try {
        const patterns = await getPatterns();

        if (patterns && patterns.length > 0) {
          const latestPattern = patterns[0];

          if (
            latestPattern.pattern &&
            latestPattern.pattern.length === INSTRUMENTS.length
          ) {
            setPattern(latestPattern.pattern);
            setBpm(latestPattern.bpm ?? 120);
          }
        }
      } catch (error) {
        console.error('Error loading recent pattern:', error);
        Alert.alert(
          'Error',
          'Could not load your most recent beat.'
        );
      }
    };

    loadRecentPattern();
  }, [route.params?.mode]);

  const toggleStep = (rowIndex, stepIndex) => {
    setPattern((previousPattern) =>
      previousPattern.map((row, index) =>
        index === rowIndex
          ? row.map((active, columnIndex) =>
              columnIndex === stepIndex ? !active : active
            )
          : row
      )
    );
  };

  const changeBpm = (amount) => {
    setBpm((previousBpm) =>
      Math.max(40, Math.min(200, previousBpm + amount))
    );
  };

  const handleSave = () => {
    Alert.prompt(
      'Save Beat',
      'Enter a name for your beat:',
      async (name) => {
        if (!name || !name.trim()) {
          return;
        }

        try {
          await savePattern({
            name: name.trim(),
            bpm,
            pattern,
            instruments: INSTRUMENTS,
          });

          Alert.alert('Saved', 'Your beat was saved successfully.');
        } catch (error) {
          console.error('Error saving pattern:', error);
          Alert.alert('Error', 'Could not save your beat.');
        }
      },
      'plain-text'
    );
  };

  const handleHome = () => {
    stopPlayback();
    navigation.navigate('Home');
  };

  const stepWidth = Math.max(
    20,
    Math.min(34, (width - 190) / STEP_COUNT)
  );

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View>
            <Text style={styles.title}>Beat editor</Text>
            <Text style={styles.subtitle}>
              Basic groove · Classic kit
            </Text>
          </View>

          {/* BPM controls beside the title */}
          <View style={styles.tempoContainer}>
            <Pressable
              style={styles.tempoButton}
              onPress={() => changeBpm(-5)}
            >
              <Text style={styles.tempoButtonText}>−</Text>
            </Pressable>

            <Text style={styles.bpmText}>{bpm} BPM</Text>

            <Pressable
              style={styles.tempoButton}
              onPress={() => changeBpm(5)}
            >
              <Text style={styles.tempoButtonText}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.headerButtons}>
          <Pressable
            style={[styles.button, styles.playButton]}
            onPress={startPlayback}
            disabled={isPlaying}
          >
            <Text style={styles.buttonText}>Play</Text>
          </Pressable>

          <Pressable
            style={[styles.button, styles.stopButton]}
            onPress={stopPlayback}
          >
            <Text style={styles.buttonText}>Stop</Text>
          </Pressable>

          <Pressable
            style={[styles.button, styles.saveButton]}
            onPress={handleSave}
          >
            <Text style={styles.buttonText}>Save</Text>
          </Pressable>

          <Pressable
            style={[styles.button, styles.homeButton]}
            onPress={handleHome}
          >
            <Text style={styles.buttonText}>Home</Text>
          </Pressable>
        </View>
      </View>

      {/* Playback status */}
      <Text style={styles.status}>
        {isPlaying
          ? `Playing step ${currentStep + 1} of ${STEP_COUNT}`
          : 'Stopped'}
      </Text>

      {/* Sequencer grid */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.gridScroll}
      >
        <View>
          {/* Step numbers */}
          <View style={styles.stepHeader}>
            <View style={styles.instrumentLabel} />

            {Array.from({ length: STEP_COUNT }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.stepNumber,
                  { width: stepWidth },
                  index % 4 === 0 && styles.beatBoundary,
                ]}
              >
                <Text style={styles.stepNumberText}>
                  {index + 1}
                </Text>
              </View>
            ))}
          </View>

          {/* Instrument rows */}
          {INSTRUMENTS.map((instrument, rowIndex) => (
            <View key={instrument} style={styles.instrumentRow}>
              <View style={styles.instrumentLabel}>
                <Text style={styles.instrumentText}>
                  {instrument}
                </Text>
              </View>

              {pattern[rowIndex]?.map((active, stepIndex) => {
                const isCurrentStep =
                  currentStep === stepIndex && isPlaying;

                return (
                  <Pressable
                    key={stepIndex}
                    onPress={() => toggleStep(rowIndex, stepIndex)}
                    style={[
                      styles.step,
                      { width: stepWidth },
                      active && styles.activeStep,
                      isCurrentStep && styles.currentStep,
                      stepIndex % 4 === 0 && styles.beatBoundary,
                    ]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101522',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },

  subtitle: {
    color: '#929BAD',
    fontSize: 12,
    marginTop: 2,
  },

  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  button: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
  },

  playButton: {
    backgroundColor: '#2D9D78',
  },

  stopButton: {
    backgroundColor: '#B94B52',
  },

  saveButton: {
    backgroundColor: '#455A83',
  },

  homeButton: {
    backgroundColor: '#30394B',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  status: {
    color: '#929BAD',
    fontSize: 12,
    marginBottom: 8,
  },

  // Shift the entire grid away from the Dynamic Island.
  gridScroll: {
    flexGrow: 1,
    paddingLeft: 75,
    paddingBottom: 20,
  },

  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },

  // Match the square margins so numbers center over each square.
  stepNumber: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
    marginHorizontal: 1,
  },

  stepNumberText: {
    color: '#929BAD',
    fontSize: 10,
  },

  instrumentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },

  instrumentLabel: {
    width: 75,
    justifyContent: 'center',
  },

  instrumentText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },

  step: {
    height: 29,
    marginHorizontal: 1,
    borderRadius: 5,
    backgroundColor: '#293244',
    borderWidth: 1,
    borderColor: '#384357',
  },

  activeStep: {
    backgroundColor: '#36B58A',
    borderColor: '#58D5A9',
  },

  currentStep: {
    borderColor: '#FFFFFF',
    borderWidth: 2,
  },

  // Apply the same extra spacing to numbers and squares.
  beatBoundary: {
    marginLeft: 3,
  },

  tempoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  tempoButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#293244',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tempoButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },

  bpmText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    minWidth: 65,
    textAlign: 'center',
  },
});
