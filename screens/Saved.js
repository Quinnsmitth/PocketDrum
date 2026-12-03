
import { useState, useCallback } from 'react';

import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
} from 'react-native';

import { useFocusEffect } from '@react-navigation/native';

import { NavBar } from './NavBar';

import {
  getPatterns,
  deletePattern,
} from '../firebase/database';

export function Saved({ navigation }) {
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadPatterns();
    }, [])
  );

  async function loadPatterns() {
    try {
      setLoading(true);

      const savedPatterns = await getPatterns();
      setPatterns(savedPatterns);
    } catch (error) {
      console.error('Could not load patterns:', error);

      Alert.alert(
        'Loading Failed',
        error.message || 'Could not load your saved beats.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    Alert.alert(
      'Delete Pattern',
      'Are you sure you want to delete this beat?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePattern(id);
              await loadPatterns();
            } catch (error) {
              console.error('Delete error:', error);

              Alert.alert(
                'Error',
                'Could not delete pattern.'
              );
            }
          },
        },
      ]
    );
  }

  function renderPattern({ item }) {
    return (
      <View style={styles.patternCard}>
        <View style={styles.patternInfo}>
          <Text style={styles.patternName}>
            {item.name}
          </Text>

          <Text style={styles.patternBpm}>
            {item.bpm} BPM
          </Text>
        </View>

        <Pressable
          style={styles.playButton}
          onPress={() =>
            navigation.replace('Sequencer', {
              mode: 'load',
              pattern: item,
            })
          }
        >
          <Text style={styles.buttonText}>OPEN</Text>
        </Pressable>

        <Pressable
          style={styles.deleteButton}
          onPress={() => handleDelete(item.id)}
        >
          <Text style={styles.deleteText}>DELETE</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.header}>Saved Beats</Text>

      <Text style={styles.subtitle}>
        Your collection of drum patterns
      </Text>

      {loading ? (
        <Text style={styles.message}>Loading beats...</Text>
      ) : (
        <FlatList
          data={patterns}
          keyExtractor={(item) => item.id}
          renderItem={renderPattern}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.message}>
              No saved beats yet. Create a beat in the Sequencer!
            </Text>
          }
        />
      )}

      <NavBar active="Saved" navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#101522',
    paddingTop: 65,
    paddingBottom: 82,
  },

  header: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },

  subtitle: {
    color: '#929BAD',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },

  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    flexGrow: 1,
  },

  patternCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#293244',
    borderWidth: 1,
    borderColor: '#384357',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    gap: 10,
  },

  patternInfo: {
    flex: 1,
  },

  patternName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  patternBpm: {
    fontSize: 13,
    color: '#929BAD',
    marginTop: 5,
  },

  playButton: {
    backgroundColor: '#36B58A',
    borderWidth: 1,
    borderColor: '#58D5A9',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 11,
  },

  deleteButton: {
    borderWidth: 1,
    borderColor: '#929BAD',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
  },

  deleteText: {
    color: '#929BAD',
    fontWeight: 'bold',
    fontSize: 10,
  },

  message: {
    textAlign: 'center',
    color: '#929BAD',
    marginTop: 40,
    paddingHorizontal: 20,
  },
});
