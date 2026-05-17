import React from 'react';
import {StyleSheet, View} from 'react-native';
import {MapWithGeofences} from '../../components/MapWithGeofences';
import {ScreenHeader} from '../../components/ScreenHeader';
import {colors} from '../../config/theme';

export function MapViewScreen() {
  return (
    <View style={styles.container}>
      <ScreenHeader title="Locations" />
      <MapWithGeofences />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
});
