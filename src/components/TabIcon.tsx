import React from 'react';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ICONS: Record<string, string> = {
  dashboard: 'view-dashboard',
  users: 'account-group',
  locations: 'map-marker-radius',
  teams: 'account-multiple',
  trends: 'chart-line',
  home: 'home',
  history: 'clock-outline',
  map: 'map',
  overview: 'eye-outline',
  attendance: 'clipboard-check-outline',
  punctuality: 'timer-outline',
};

interface Props {
  name: string;
  color: string;
  size?: number;
}

export function TabIcon({name, color, size = 24}: Props) {
  return <Icon name={ICONS[name.toLowerCase()] ?? 'circle'} size={size} color={color} />;
}
