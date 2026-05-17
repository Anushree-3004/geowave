# GeoTrack

A React Native Android application for automated employee attendance tracking using geofencing technology. GeoTrack eliminates manual check-ins by detecting when employees enter or exit predefined work locations, automatically recording attendance with configurable dwell-time thresholds.

---

## Problem Statement

Traditional attendance systems rely on manual punch-ins, biometric scans, or self-reported timesheets. These methods are:

- **Error-prone** — employees forget to clock in/out, leading to inaccurate records.
- **Easy to falsify** — buddy punching and location spoofing are common.
- **Operationally expensive** — hardware installations, maintenance, and manual reconciliation consume resources.
- **Blind to field workers** — employees working at client sites, warehouses, or multiple locations cannot be tracked by a single fixed terminal.

Organizations with distributed teams across multiple locations need a system that passively and accurately tracks attendance without requiring any manual action from employees.

---

## Solution

GeoTrack uses GPS geofencing to automatically detect when an employee enters or exits a work location. The app runs in the background — even after the device is rebooted — and records attendance events in real time. A configurable dwell-time engine classifies visits as ignored (<2 min), partial (2-30 min), or present (>=30 min), filtering out brief pass-throughs from legitimate attendance.

**Key capabilities:**
- Automatic check-in/check-out via geofence entry/exit events
- Background and headless operation (works when app is killed)
- Offline queue with automatic sync when connectivity returns
- Role-based dashboards (Admin, Team Leader, Employee)
- Real-time attendance monitoring and historical analytics
- CSV export for payroll integration

---

## Use Cases

| Role | Use Case |
|------|----------|
| **Admin** | Define geofenced locations, manage users/teams, view organization-wide attendance trends, edit records, export reports |
| **Team Leader** | Monitor team members' attendance status in real time, view punctuality analytics per member |
| **Employee** | View personal attendance history, see active geofence zones on a map, monitor tracking status |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React Native 0.84 (TypeScript) |
| **Platform** | Android (minSdk 24 / Android 7.0+) |
| **Authentication** | Firebase Auth (email/password) |
| **Database** | Cloud Firestore (with offline persistence) |
| **Geofencing** | react-native-background-geolocation v5 |
| **Maps** | react-native-maps (Google Maps) |
| **Navigation** | React Navigation v7 (Stack + Bottom Tabs) |
| **Local Storage** | AsyncStorage (offline queue, session data) |
| **Networking** | @react-native-community/netinfo |
| **Utilities** | date-fns, uuid, react-native-share, react-native-fs |

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                   React Native App              │
│                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │  Auth     │  │ Screens  │  │  Navigation  │  │
│  │ Context   │  │ (by role)│  │  (Role-based)│  │
│  └────┬─────┘  └────┬─────┘  └──────────────┘  │
│       │              │                           │
│  ┌────┴──────────────┴────────────────────────┐  │
│  │              Hooks Layer                    │  │
│  │  useAuth  useAttendance  useGeofence       │  │
│  │  useOfflineSync                            │  │
│  └────┬──────────────┬────────────────────────┘  │
│       │              │                           │
│  ┌────┴──────┐  ┌────┴──────────────────────┐   │
│  │ Services  │  │  Background Geolocation   │   │
│  │ (Firestore│  │  - Geofence monitoring    │   │
│  │  Auth,    │  │  - Headless task          │   │
│  │  Sync)    │  │  - Entry/Dwell/Exit       │   │
│  └────┬──────┘  └───────────────────────────┘   │
│       │                                          │
│  ┌────┴──────────────────────────────────────┐   │
│  │           Offline Queue (AsyncStorage)    │   │
│  │  - Queues writes when offline             │   │
│  │  - Auto-flushes when connectivity returns │   │
│  └───────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────┘
                       │
               ┌───────┴───────┐
               │   Firebase    │
               │  - Auth       │
               │  - Firestore  │
               └───────────────┘
```

---

## Database Design

### Firestore Collections

#### `users`
| Field | Type | Description |
|-------|------|-------------|
| `uid` | string | Firebase Auth UID (document ID) |
| `name` | string | Display name |
| `email` | string | Email address |
| `role` | string | `'admin'` \| `'leader'` \| `'user'` |
| `teamId` | string \| null | Reference to team document |
| `createdAt` | timestamp | Account creation time |
| `updatedAt` | timestamp | Last modification time |

#### `teams`
| Field | Type | Description |
|-------|------|-------------|
| `teamId` | string | Auto-generated document ID |
| `teamName` | string | Team display name |
| `leaderId` | string | UID of the team leader |
| `memberIds` | string[] | Array of member UIDs |
| `createdAt` | timestamp | Creation time |
| `updatedAt` | timestamp | Last modification time |

#### `locations`
| Field | Type | Description |
|-------|------|-------------|
| `locationId` | string | Auto-generated document ID |
| `name` | string | Location name (e.g., "Main Office") |
| `lat` | number | Latitude |
| `lng` | number | Longitude |
| `radius` | number | Geofence radius in meters (min 100m) |
| `allowedRoles` | string[] | Roles allowed at this location |
| `isActive` | boolean | Whether geofence is active |
| `createdAt` | timestamp | Creation time |
| `updatedAt` | timestamp | Last modification time |

#### `attendance`
| Field | Type | Description |
|-------|------|-------------|
| `attendanceId` | string | Auto-generated document ID |
| `userId` | string | Reference to user |
| `locationId` | string | Reference to location |
| `teamId` | string \| null | Reference to team |
| `checkInTime` | timestamp | Geofence entry time |
| `checkOutTime` | timestamp \| null | Geofence exit time (null if still inside) |
| `durationMinutes` | number \| null | Calculated stay duration |
| `status` | string | `'tracking'` \| `'ignored'` \| `'partial'` \| `'present'` |
| `source` | string | `'geofence'` \| `'manual'` |
| `synced` | boolean | Whether record has been synced to server |
| `createdAt` | timestamp | Record creation time |
| `updatedAt` | timestamp | Last modification time |

### Composite Indexes

| Collection | Fields | Purpose |
|-----------|--------|---------|
| `attendance` | userId, checkInTime (desc) | User attendance history |
| `attendance` | teamId, checkInTime (desc) | Team attendance view |
| `attendance` | locationId, checkInTime (desc) | Location-based queries |
| `attendance` | userId, locationId, checkOutTime | Finding open sessions |

### Security Rules

Firestore security rules enforce role-based access control:

- **Users**: can read their own document; admins can read/write all; leaders can read same-team members
- **Teams**: admins can write; members can read their own team
- **Locations**: any authenticated user can read; only admins can write
- **Attendance**: users can create/read their own records; admins have full access; leaders can read same-team records

---

## Geofencing Engine

### How It Works

1. **Admin defines locations** with coordinates and radius via the app
2. **App loads geofences** from Firestore and registers them with the native geofencing API
3. **Background monitoring** runs continuously, even after app termination or device reboot
4. **Events are processed** based on type:

| Event | Action |
|-------|--------|
| **ENTER** | Creates an attendance record with status `tracking` |
| **DWELL** (after 2 min) | Updates status to `partial` |
| **EXIT** | Calculates duration, sets final status, records checkout time |

### Dwell-Time Classification

```
Duration < 2 minutes    →  ignored   (filtered out as pass-through)
Duration 2-30 minutes   →  partial   (incomplete attendance)
Duration >= 30 minutes   →  present   (full attendance)
```

### Reliability Features

- **Exit debounce**: 15-second delay on EXIT events to handle GPS jitter at geofence boundaries
- **Deduplication**: checks for existing open records before creating new entries
- **Headless mode**: processes geofence events even when the app process is terminated
- **Boot persistence**: geofence monitoring restarts automatically after device reboot
- **Minimum radius**: enforces 100m minimum geofence radius for GPS accuracy

---

## Offline Sync

GeoTrack operates reliably without an internet connection:

1. **Firestore persistence** is enabled — previously loaded data is available offline
2. **Offline queue** (AsyncStorage) stores attendance events that cannot be written to Firestore
3. **Network listener** detects connectivity changes and triggers queue flush
4. **Retry logic** attempts each queued item up to 5 times before dropping
5. **Pending indicator** shows users how many records await sync

---

## Navigation & Screens

### Auth (Unauthenticated)
- **Login** — email/password sign-in, seed data button for development
- **Register** — account creation with role selection

### Admin (Bottom Tabs + Stack)
| Tab | Screen | Purpose |
|-----|--------|---------|
| Dashboard | AdminDashboardScreen | Today's stats, attendance feed |
| Users | ManageUsersScreen | User list, edit roles/teams |
| Locations | ManageLocationsScreen | Geofence management |
| Teams | ManageTeamsScreen | Team CRUD |
| Trends | AttendanceTrendsScreen | Charts, filters, CSV export |

Stack screens: EditUser, AddEditLocation, AddEditTeam, EditAttendance, AddAttendance

### Leader (Bottom Tabs)
| Tab | Screen | Purpose |
|-----|--------|---------|
| Overview | TeamOverviewScreen | Team members + today's status |
| Attendance | TeamAttendanceScreen | Team attendance history |
| Punctuality | TeamPunctualityScreen | Per-member analytics and rates |

### User (Bottom Tabs)
| Tab | Screen | Purpose |
|-----|--------|---------|
| Home | UserDashboardScreen | Monitoring status, today's summary |
| History | AttendanceHistoryScreen | Personal attendance records |
| Map | MapViewScreen | Active geofence locations on map |

---

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── AttendanceCard.tsx
│   ├── BarChart.tsx
│   ├── LocationCard.tsx
│   ├── LoadingSpinner.tsx
│   ├── ScreenHeader.tsx
│   ├── StatusBadge.tsx
│   ├── StatusPieChart.tsx
│   └── TabIcon.tsx
├── config/              # App configuration
│   ├── firebase.ts      # Firebase initialization
│   ├── geolocation.ts   # Geofencing parameters
│   └── theme.ts         # Colors, typography, spacing
├── context/             # React contexts
│   └── AuthContext.tsx   # Authentication state provider
├── hooks/               # Custom React hooks
│   ├── useAuth.ts
│   ├── useAttendance.ts
│   ├── useGeofence.ts
│   └── useOfflineSync.ts
├── navigation/          # Navigation setup
│   ├── RootNavigator.tsx
│   ├── AdminNavigator.tsx
│   ├── LeaderNavigator.tsx
│   └── UserNavigator.tsx
├── screens/             # Screen components
│   ├── admin/           # 8 screens
│   ├── auth/            # 2 screens
│   ├── leader/          # 3 screens
│   └── user/            # 3 screens
├── scripts/             # Development utilities
│   └── seedData.ts      # Database seeding script
├── services/            # Business logic
│   ├── auth.service.ts
│   ├── attendance.service.ts
│   ├── firestore.service.ts
│   ├── geofence.service.ts
│   └── sync.service.ts
├── storage/             # Local persistence
│   └── mmkv.ts
├── types/               # TypeScript definitions
│   ├── index.ts
│   └── navigation.ts
└── utils/               # Helper functions
    ├── dateHelpers.ts
    ├── dwellRules.ts
    ├── exportCsv.ts
    └── permissions.ts
```

---

## Setup & Installation

### Prerequisites
- Node.js >= 22
- Android Studio with SDK 36
- JDK 17
- Firebase project with Auth and Firestore enabled

### Steps

1. **Clone and install dependencies**
   ```bash
   git clone <repo-url>
   cd GeoTrack
   npm install
   ```

2. **Firebase setup**
   - Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
   - Enable **Authentication** (Email/Password provider)
   - Create a **Firestore Database**
   - Download `google-services.json` and place it in `android/app/`

3. **Deploy Firestore rules and indexes**
   ```bash
   firebase deploy --only firestore:rules --project <your-project-id>
   firebase deploy --only firestore:indexes --project <your-project-id>
   ```

4. **Run the app**
   ```bash
   npx react-native run-android
   ```

5. **Seed test data** (optional)
   - On the login screen, press "Seed Dummy Data"
   - This creates 4 users, 1 team, 3 locations, and 20 attendance records
   - Login credentials are shown in the alert after seeding

### Test Accounts (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@geotrack.com | Admin@123 |
| Leader | leader@geotrack.com | Leader@123 |
| Member | member1@geotrack.com | Member@123 |
| Member | member2@geotrack.com | Member@123 |

---

## Android Permissions

| Permission | Purpose |
|-----------|---------|
| `ACCESS_FINE_LOCATION` | GPS-based geofence detection |
| `ACCESS_BACKGROUND_LOCATION` | Geofencing when app is backgrounded |
| `FOREGROUND_SERVICE_LOCATION` | Persistent location tracking service |
| `RECEIVE_BOOT_COMPLETED` | Restart geofencing after device reboot |
| `ACCESS_NETWORK_STATE` | Offline sync connectivity detection |
| `INTERNET` | Firebase communication |

---

## License

This project is proprietary. All rights reserved.
