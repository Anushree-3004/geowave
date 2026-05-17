import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import type {UserTabParamList} from '../types/navigation';
import {UserDashboardScreen} from '../screens/user/UserDashboardScreen';
import {AttendanceHistoryScreen} from '../screens/user/AttendanceHistoryScreen';
import {MapViewScreen} from '../screens/user/MapViewScreen';
import {TabIcon} from '../components/TabIcon';
import {colors, spacing} from '../config/theme';

const Tab = createBottomTabNavigator<UserTabParamList>();

export function UserNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginBottom: 4,
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 56,
          paddingTop: spacing.xs,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}>
      <Tab.Screen
        name="Dashboard"
        component={UserDashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({color}) => <TabIcon name="home" color={color} />,
        }}
      />
      <Tab.Screen
        name="History"
        component={AttendanceHistoryScreen}
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({color}) => <TabIcon name="history" color={color} />,
        }}
      />
      <Tab.Screen
        name="Map"
        component={MapViewScreen}
        options={{
          tabBarLabel: 'Map',
          tabBarIcon: ({color}) => <TabIcon name="map" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
