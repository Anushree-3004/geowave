import React, {useState, useCallback} from 'react';
import {Alert, FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {getAllLocations, deleteLocation} from '../../services/firestore.service';
import {LocationCard} from '../../components/LocationCard';
import {ScreenHeader} from '../../components/ScreenHeader';
import {colors, spacing, typography} from '../../config/theme';
import type {LocationDoc} from '../../types';
import {useFocusEffect} from '@react-navigation/native';

export function ManageLocationsScreen({navigation}: {navigation: any}) {
  const [locations, setLocations] = useState<LocationDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLocations = useCallback(() => {
    setLoading(true);
    getAllLocations().then(setLocations).finally(() => setLoading(false));
  }, []);

  useFocusEffect(loadLocations);

  function handleDelete(location: LocationDoc) {
    Alert.alert('Delete Location', `Delete "${location.name}"?`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteLocation(location.locationId);
            setLocations(prev => prev.filter(l => l.locationId !== location.locationId));
          } catch {
            Alert.alert('Error', 'Failed to delete location.');
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={`Locations (${locations.length})`}
        rightAction={
          <TouchableOpacity onPress={() => navigation.navigate('AddEditLocation')} style={styles.addBtn}>
            <Icon name="plus" size={22} color={colors.primary} />
          </TouchableOpacity>
        }
      />
      <FlatList
        data={locations}
        keyExtractor={item => item.locationId}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AddEditLocation', {location: item})}
            onLongPress={() => handleDelete(item)}>
            <LocationCard location={item} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="map-marker-off-outline" size={36} color={colors.border} />
            <Text style={styles.emptyText}>{loading ? 'Loading…' : 'No locations configured'}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  addBtn: {width: 36, height: 36, alignItems: 'center', justifyContent: 'center'},
  list: {padding: spacing.lg, paddingBottom: spacing.xxxl * 2},
  empty: {alignItems: 'center', marginTop: 60, gap: spacing.md},
  emptyText: {...typography.body},
});
