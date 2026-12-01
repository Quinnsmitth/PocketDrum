
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Home } from './screens/Home.js';
import { Saved } from './screens/Saved.js';
import { Sequencer } from './screens/Sequencer.js';
import DrumPad from './screens/DrumPad.js';
import  {AuthProvider}  from './firebase/AuthContext.js';

console.log('AuthProvider:', AuthProvider);
console.log('Home:', Home);
console.log('Saved:', Saved);
console.log('Sequencer:', Sequencer);
console.log('DrumPad:', DrumPad);
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="Home" component={Home} />
          <Stack.Screen name="Sequencer" component={Sequencer} />
          <Stack.Screen name="Saved" component={Saved} />
          <Stack.Screen name="DrumPad" component={DrumPad} />
        </Stack.Navigator>
      </NavigationContainer>
    </AuthProvider>
  );
}
