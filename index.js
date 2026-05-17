/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './src/app/App';
import {name as appName} from './app.json';
import BackgroundGeolocation from 'react-native-background-geolocation';
import {processGeofenceEvent} from './src/services/geofence.service';
import {auth} from './src/config/firebase';
import {getUserDoc} from './src/services/auth.service';

AppRegistry.registerComponent(appName, () => App);

// Register headless task for background geofence events
BackgroundGeolocation.registerHeadlessTask(async event => {
  if (event.name === 'geofence') {
    const user = auth.currentUser;
    if (!user) return;
    const userDoc = await getUserDoc(user.uid);
    await processGeofenceEvent(event.params, user.uid, userDoc?.teamId ?? null);
  }
});
