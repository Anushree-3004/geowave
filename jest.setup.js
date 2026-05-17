// Global mock for react-native-background-geolocation
jest.mock('react-native-background-geolocation', () => ({
  __esModule: true,
  default: {
    DESIRED_ACCURACY_HIGH: 0,
    ready: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
    addGeofences: jest.fn(),
    removeGeofences: jest.fn(),
    onGeofence: jest.fn(() => ({remove: jest.fn()})),
    registerHeadlessTask: jest.fn(),
  },
}));

// Global mock for AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: jest.fn(() => Promise.resolve()),
    getItem: jest.fn(() => Promise.resolve(null)),
    removeItem: jest.fn(() => Promise.resolve()),
    getAllKeys: jest.fn(() => Promise.resolve([])),
    multiGet: jest.fn(() => Promise.resolve([])),
  },
}));
