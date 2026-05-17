import React from 'react';
import {StyleSheet, TouchableOpacity} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createStackNavigator} from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {AdminDashboardScreen} from '../screens/admin/AdminDashboardScreen';
import {ManageUsersScreen} from '../screens/admin/ManageUsersScreen';
import {ManageLocationsScreen} from '../screens/admin/ManageLocationsScreen';
import {ManageTeamsScreen} from '../screens/admin/ManageTeamsScreen';
import {AttendanceTrendsScreen} from '../screens/admin/AttendanceTrendsScreen';
import {AddEditLocationScreen} from '../screens/admin/AddEditLocationScreen';
import {EditUserScreen} from '../screens/admin/EditUserScreen';
import {AddEditTeamScreen} from '../screens/admin/AddEditTeamScreen';
import {EditAttendanceScreen} from '../screens/admin/EditAttendanceScreen';
import {AddAttendanceScreen} from '../screens/admin/AddAttendanceScreen';
import {TabIcon} from '../components/TabIcon';
import {colors, spacing, borderRadius, typography} from '../config/theme';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function AdminTabs() {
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
        component={AdminDashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({color}) => <TabIcon name="dashboard" color={color} />,
        }}
      />
      <Tab.Screen
        name="Users"
        component={ManageUsersScreen}
        options={{
          tabBarLabel: 'Users',
          tabBarIcon: ({color}) => <TabIcon name="users" color={color} />,
        }}
      />
      <Tab.Screen
        name="Locations"
        component={ManageLocationsScreen}
        options={{
          tabBarLabel: 'Locations',
          tabBarIcon: ({color}) => <TabIcon name="locations" color={color} />,
        }}
      />
      <Tab.Screen
        name="Teams"
        component={ManageTeamsScreen}
        options={{
          tabBarLabel: 'Teams',
          tabBarIcon: ({color}) => <TabIcon name="teams" color={color} />,
        }}
      />
      <Tab.Screen
        name="Trends"
        component={AttendanceTrendsScreen}
        options={{
          tabBarLabel: 'Trends',
          tabBarIcon: ({color}) => <TabIcon name="trends" color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function AdminNavigator() {
  return (
    <Stack.Navigator
      screenOptions={({navigation}) => ({
        headerStyle: {
          backgroundColor: colors.surface,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          ...typography.h3,
          color: colors.textPrimary,
        },
        headerTitleAlign: 'center' as const,
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={navStyles.backButton}>
            <Icon name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        ),
      })}>
      <Stack.Screen
        name="AdminTabs"
        component={AdminTabs}
        options={{headerShown: false}}
      />
      <Stack.Screen
        name="AddEditLocation"
        component={AddEditLocationScreen}
        options={({route}: any) => ({
          title: route.params?.location ? 'Edit Location' : 'Add Location',
        })}
      />
      <Stack.Screen
        name="EditUser"
        component={EditUserScreen}
        options={{title: 'Edit User'}}
      />
      <Stack.Screen
        name="AddEditTeam"
        component={AddEditTeamScreen}
        options={({route}: any) => ({
          title: route.params?.team ? 'Edit Team' : 'Create Team',
        })}
      />
      <Stack.Screen
        name="EditAttendance"
        component={EditAttendanceScreen}
        options={{title: 'Edit Attendance'}}
      />
      <Stack.Screen
        name="AddAttendance"
        component={AddAttendanceScreen}
        options={{title: 'Add Attendance'}}
      />
    </Stack.Navigator>
  );
}

const navStyles = StyleSheet.create({
  backButton: {
    marginLeft: spacing.sm,
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
