import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import MapView, {Circle, Marker} from 'react-native-maps';
import type {LocationDoc} from '../types';
import {getActiveLocations} from '../services/firestore.service';
import {colors, spacing, borderRadius, shadows} from '../config/theme';

interface Props {
  initialRegion?: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
}

export function MapWithGeofences({initialRegion}: Props) {
  const [locations, setLocations] = useState<LocationDoc[]>([]);

  useEffect(() => {
    getActiveLocations().then(setLocations);
  }, []);

  // Center on first geofence location if available, otherwise fallback
  const region = initialRegion ??
    (locations.length > 0
      ? {
          latitude: locations[0].lat,
          longitude: locations[0].lng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }
      : {
          latitude: 20.5937,
          longitude: 78.9629,
          latitudeDelta: 5,
          longitudeDelta: 5,
        });

  return (
    <View style={styles.container}>
      <View style={styles.mapCard}>
        <MapView style={styles.map} region={region}>
          {locations.map(loc => (
            <React.Fragment key={loc.locationId}>
              <Marker
                coordinate={{latitude: loc.lat, longitude: loc.lng}}
                title={loc.name}
                description={`Radius: ${loc.radius}m`}
                pinColor={colors.primary}
              />
              <Circle
                center={{latitude: loc.lat, longitude: loc.lng}}
                radius={loc.radius}
                strokeColor={`${colors.primary}CC`}
                fillColor={`${colors.primary}1A`}
                strokeWidth={2}
              />
            </React.Fragment>
          ))}
        </MapView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.sm,
    backgroundColor: colors.background,
  },
  mapCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  map: {
    flex: 1,
  },
});
