
import { View, Text, Pressable, StyleSheet } from 'react-native';

const DEFAULT_ITEMS = ['Home', 'Sequencer', 'Saved', 'DrumPad'];

export function NavBar({ active, navigation }) {
  return (
    <View style={styles.nav}>
      {DEFAULT_ITEMS.map((name) => {
        const focused = name === active;

        return (
          <Pressable
            key={name}
            onPress={() => navigation.replace(name)}
            style={[
              styles.nav_icons,
              focused && styles.nav_icons_active,
            ]}
          >
            <Text
              style={[
                styles.nav_text,
                focused && styles.nav_text_active,
              ]}
            >
              {name === 'DrumPad' ? 'Drum Pad' : name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    backgroundColor: '#101522',
    height: 85,
    width: '100%',
    position: 'absolute',
    bottom: 0,
    left: 0,
    borderColor: '#384357',
    borderTopWidth: 1,
    justifyContent: 'space-evenly',
    alignItems: 'center',
    flexDirection: 'row',
  },

  nav_icons: {
    width: '23%',
    height: 55,
    backgroundColor: '#293244',
    borderWidth: 1,
    borderColor: '#384357',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  nav_icons_active: {
    backgroundColor: '#36B58A',
    borderColor: '#58D5A9',
  },

  nav_text: {
    color: '#929BAD',
    fontSize: 12,
    fontWeight: '600',
  },

  nav_text_active: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
