import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import KnowPeopleScreen from './screens/KnowPeopleScreen';
import NotesScreen from './screens/NotesScreen';
import RoutineScreen from './screens/RoutineScreen';
import AIChatScreen from './screens/AIChatScreen';
import LocationScreen from './screens/LocationScreen';
import SmartwatchScreen from './screens/SmartwatchScreen';
import SettingsScreen from './screens/SettingsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
          <Stack.Screen name="KnowPeople" component={KnowPeopleScreen} />
          <Stack.Screen name="Notes" component={NotesScreen} />
          <Stack.Screen name="Routine" component={RoutineScreen} />
          <Stack.Screen name="AIChat" component={AIChatScreen} />
          <Stack.Screen name="Location" component={LocationScreen} />
          <Stack.Screen name="Smartwatch" component={SmartwatchScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

