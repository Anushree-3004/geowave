import {PermissionsAndroid, Platform} from 'react-native';

export async function requestLocationPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }

  const fineLocation = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Location Permission',
      message: 'GeoWave needs access to your location for attendance tracking.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );

  if (fineLocation !== PermissionsAndroid.RESULTS.GRANTED) {
    return false;
  }

  // Android 10+ requires separate background location permission
  if (Platform.Version >= 29) {
    const backgroundLocation = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
      {
        title: 'Background Location Permission',
        message:
          'GeoWave needs background location access to track attendance even when the app is closed.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );

    if (backgroundLocation !== PermissionsAndroid.RESULTS.GRANTED) {
      // Foreground-only mode — geofencing will be limited
      return true; // Fine location was granted
    }
  }

  return true;
}

export async function checkLocationPermissions(): Promise<{
  fineLocation: boolean;
  backgroundLocation: boolean;
}> {
  const fine = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  );
  const background =
    Platform.Version >= 29
      ? await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
        )
      : fine;

  return {fineLocation: fine, backgroundLocation: background};
}
