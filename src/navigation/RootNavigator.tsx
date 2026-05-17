import React from 'react';
import {createStackNavigator} from '@react-navigation/stack';
import {useAuth} from '../hooks/useAuth';
import {LoadingSpinner} from '../components/LoadingSpinner';
import {LoginScreen} from '../screens/auth/LoginScreen';
import {RegisterScreen} from '../screens/auth/RegisterScreen';
import {AdminNavigator} from './AdminNavigator';
import {LeaderNavigator} from './LeaderNavigator';
import {UserNavigator} from './UserNavigator';

const Stack = createStackNavigator();

export function RootNavigator() {
  const {user, userDoc, loading} = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : !userDoc ? (
        <Stack.Screen name="Loading" component={LoadingSpinner} />
      ) : userDoc.role === 'admin' ? (
        <Stack.Screen name="AdminMain" component={AdminNavigator} />
      ) : userDoc.role === 'leader' ? (
        <Stack.Screen name="LeaderMain" component={LeaderNavigator} />
      ) : (
        <Stack.Screen name="UserMain" component={UserNavigator} />
      )}
    </Stack.Navigator>
  );
}
