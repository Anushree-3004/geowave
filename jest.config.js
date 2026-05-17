module.exports = {
  preset: 'react-native',
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-background-geolocation|react-native-maps|react-native-mmkv|react-native-share|react-native-fs|@react-native-community|@react-native-firebase|@react-navigation)/)',
  ],
  setupFiles: ['./jest.setup.js'],
};
