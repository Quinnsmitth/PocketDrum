
import React, { useState } from 'react';

import {
  Text,
  View,
  StyleSheet,
  useWindowDimensions,
  Pressable,
  Alert,
} from 'react-native';

import AuthModal from '../components/AuthModal';
import { useAuth } from '../firebase/AuthContext';
import { logoutUser } from '../firebase/auth';

export function Home({ navigation }) {
  const { height, width } = useWindowDimensions();
  const { user, loading } = useAuth();

  const [authVisible, setAuthVisible] = useState(false);

  const handleAccountPress = async () => {
    if (user) {
      Alert.alert(
        'Log Out',
        'Are you sure you want to log out?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Log Out',
            style: 'destructive',
            onPress: async () => {
              try {
                await logoutUser();
              } catch (error) {
                Alert.alert('Error', error.message);
              }
            },
          },
        ]
      );
    } else {
      setAuthVisible(true);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>Pocket Drum</Text>

        {!loading && (
          <Pressable
            onPress={handleAccountPress}
            style={styles.accountButton}
          >
            <Text style={styles.accountButtonText}>
              {user ? 'LOG OUT' : 'LOG IN'}
            </Text>
          </Pressable>
        )}
      </View>

      {user && (
        <Text style={styles.welcomeText}>
          Welcome, {user.displayName || user.email}
        </Text>
      )}

      <View
        style={[
          styles.topBox,
          {
            height: height * 0.22,
            width: width * 0.92,
          },
        ]}
      >
        <Text style={styles.topBoxHeader}>Start with a simple beat</Text>

        <Text style={styles.topBoxBody}>
          Pick a sound, tap the steps you want to hear, and press play.
        </Text>

        <Pressable
          onPress={() => navigation.replace('Sequencer', { mode: 'new' })}
          style={styles.topBoxButton}
        >
          <Text style={styles.buttonText}>Create new beat</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.middleBox,
          {
            height: height * 0.35,
            width: width * 0.92,
          },
        ]}
      >
        <Text style={styles.sectionText}>Load Recent</Text>

        <Pressable
          onPress={() => navigation.replace('Sequencer', { mode: 'recent' })}
          style={styles.middleBoxButton}
        >
          <Text style={styles.buttonText}>Continue editing</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={() => navigation.replace('Saved')}
        style={[
          styles.savedButton,
          {
            height: height * 0.08,
            width: width * 0.92,
          },
        ]}
      >
        <Text style={styles.savedButtonText}>View saved patterns</Text>
      </Pressable>

      <Pressable
        onPress={() => navigation.replace('DrumPad')}
        style={styles.drumPadButton}
      >
        <Text style={styles.drumPadButtonText}>Drum Pad</Text>
      </Pressable>

      <AuthModal
        visible={authVisible}
        onClose={() => setAuthVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#101522',
    paddingTop: 65,
    paddingBottom: 24,
    alignItems: 'center',
    gap: 12,
  },

  headerContainer: {
    width: '92%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  header: {
    fontSize: 35,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  accountButton: {
    backgroundColor: '#293244',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#384357',
  },

  accountButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  welcomeText: {
    color: '#929BAD',
    fontSize: 13,
    alignSelf: 'flex-start',
    marginLeft: '4%',
    marginBottom: 5,
  },

  topBox: {
    backgroundColor: '#293244',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#384357',
    padding: 16,
    justifyContent: 'center',
  },

  topBoxButton: {
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#36B58A',
    borderWidth: 1,
    borderColor: '#58D5A9',
    marginTop: 15,
  },

  middleBox: {
    backgroundColor: '#293244',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#384357',
    justifyContent: 'center',
    alignItems: 'center',
  },

  middleBoxButton: {
    height: 55,
    width: '90%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: '#36B58A',
    borderWidth: 1,
    borderColor: '#58D5A9',
    marginTop: 20,
  },

  savedButton: {
    backgroundColor: '#293244',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#384357',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sectionText: {
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },

  savedButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  topBoxHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 5,
    color: '#FFFFFF',
  },

  topBoxBody: {
    color: '#929BAD',
    marginTop: 15,
  },

  drumPadButton: {
    width: '92%',
    height: 60,
    marginTop: 'auto',
    borderWidth: 1,
    borderColor: '#58D5A9',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#36B58A',
  },

  drumPadButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
