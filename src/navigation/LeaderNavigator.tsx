import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import type {LeaderTabParamList} from '../types/navigation';
import {TeamOverviewScreen} from '../screens/leader/TeamOverviewScreen';
import {TeamAttendanceScreen} from '../screens/leader/TeamAttendanceScreen';
import {TeamPunctualityScreen} from '../screens/leader/TeamPunctualityScreen';
import {TabIcon} from '../components/TabIcon';
import {colors, spacing} from '../config/theme';

const Tab = createBottomTabNavigator<LeaderTabParamList>();

export function LeaderNavigator() {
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
        name="Overview"
        component={TeamOverviewScreen}
        options={{
          tabBarLabel: 'Overview',
          tabBarIcon: ({color}) => <TabIcon name="overview" color={color} />,
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={TeamAttendanceScreen}
        options={{
          tabBarLabel: 'Attendance',
          tabBarIcon: ({color}) => <TabIcon name="attendance" color={color} />,
        }}
      />
      <Tab.Screen
        name="Punctuality"
        component={TeamPunctualityScreen}
        options={{
          tabBarLabel: 'Punctuality',
          tabBarIcon: ({color}) => <TabIcon name="punctuality" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
