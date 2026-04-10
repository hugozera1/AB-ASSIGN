import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import HomeScreen from './HomeScreen';
import DetailsScreen from './DetailsScreen';
import CartScreen from './CartScreen';
import ProfileScreen from './ProfileScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [version, setVersion] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initABTest = async () => {
      try {
        let storedUserId = await AsyncStorage.getItem('@ab_user_id');
        if (!storedUserId) {
          storedUserId = 'user_' + Math.random().toString(36).substring(7);
          await AsyncStorage.setItem('@ab_user_id', storedUserId);
        }

        let storedVersion = await AsyncStorage.getItem('@ab_version');
        if (!storedVersion) {
          storedVersion = Math.random() > 0.5 ? 'A' : 'B';
          await AsyncStorage.setItem('@ab_version', storedVersion);
        }

        setVersion(storedVersion);
      } catch (error) {
        console.error('Failed to initialize A/B test', error);
      } finally {
        setLoading(false);
      }
    };

    initABTest();
  }, []);

  if (loading || !version) {
    return null; // or a spinner
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={HomeScreen} initialParams={{ version }} />
        <Stack.Screen name="Details" component={DetailsScreen} initialParams={{ version }} />
        <Stack.Screen name="Cart" component={CartScreen} initialParams={{ version }} />
        <Stack.Screen name="Profile" component={ProfileScreen} initialParams={{ version }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
