/**
 * Seed script — seedAll() is triggered once from a temporary useEffect in LoginScreen.
 * Call clearSeedData() from the Admin dashboard to wipe everything.
 * Remove both the useEffect and the clearSeedData button once data is confirmed in Firebase.
 */

import {auth, firestore} from '../config/firebase';
import firebaseFirestore from '@react-native-firebase/firestore';

// ── Config ─────────────────────────────────────────────────────────────────
// Using REST API for user creation so the auth state listener is never fired
// during seeding. Only one auth change happens at the very end (sign in as admin).
const FIREBASE_API_KEY = 'AIzaSyCOaK6s4-CuxocuOaYLz-H2ikCpX2xzNMI';

const USERS = [
  {email: 'arjun.mehta@geotrack.com',  password: 'Arjun@2024',  name: 'Arjun Mehta',  role: 'admin'},
  {email: 'priya.nair@geotrack.com',   password: 'Priya@2024',   name: 'Priya Nair',   role: 'leader'},
  {email: 'rohan.verma@geotrack.com',  password: 'Rohan@2024',   name: 'Rohan Verma',  role: 'user'},
] as const;

const LOCATIONS = [
  {name: 'HQ Office',             lat: 12.9716, lng: 77.5946, radius: 200, isActive: true},
  {name: 'Whitefield Branch',     lat: 12.9698, lng: 77.7500, radius: 200, isActive: true},
  {name: 'Electronic City Depot', lat: 12.8399, lng: 77.6770, radius: 300, isActive: true},
  {name: 'Manyata Tech Park',     lat: 13.0454, lng: 77.6147, radius: 250, isActive: true},
];

// ── Helpers ────────────────────────────────────────────────────────────────
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms: ${label}`)), ms),
    ),
  ]);
}

const OP_TIMEOUT = 15_000;

function daysAgo(days: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/**
 * Creates (or retrieves the UID of) a Firebase Auth user via REST API.
 * Critically: this does NOT trigger the onAuthStateChanged listener.
 * The currently signed-in user is completely unaffected.
 */
async function createOrGetUidRest(email: string, password: string): Promise<string> {
  // Attempt to create a new account via REST
  const createRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password, returnSecureToken: false}),
    },
  );
  const createData = await createRes.json();

  if (!createData.error) {
    return createData.localId;
  }

  if (createData.error.message !== 'EMAIL_EXISTS') {
    throw new Error(`createUser(${email}): ${createData.error.message}`);
  }

  // Account already exists — sign in via REST to retrieve the UID (no SDK auth change)
  const signInRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email, password, returnSecureToken: true}),
    },
  );
  const signInData = await signInRes.json();
  if (signInData.error) {
    throw new Error(`getUid(${email}): ${signInData.error.message}`);
  }
  return signInData.localId;
}

// ── Main seed ──────────────────────────────────────────────────────────────
export async function seedAll(): Promise<string> {
  try {
    console.log('[Seed] Starting… (REST-based user creation, zero auth listener events)');

    // Step 1 — create Firebase Auth accounts via REST (no auth state changes)
    const adminUid  = await createOrGetUidRest(USERS[0].email, USERS[0].password);
    const leaderUid = await createOrGetUidRest(USERS[1].email, USERS[1].password);
    const empUid    = await createOrGetUidRest(USERS[2].email, USERS[2].password);
    console.log(`[Seed] Auth accounts ready — admin:${adminUid} leader:${leaderUid} emp:${empUid}`);

    // Step 2 — sign in as admin so all subsequent Firestore reads/writes are allowed
    if (auth.currentUser?.email !== USERS[0].email) {
      if (auth.currentUser) await auth.signOut();
      await withTimeout(
        auth.signInWithEmailAndPassword(USERS[0].email, USERS[0].password),
        OP_TIMEOUT, 'signInAdmin',
      );
    }
    console.log('[Seed] Signed in as admin');

    // Step 3 — guard: skip if Firestore data already exists (read requires auth)
    const existingUsers = await withTimeout(
      firestore.collection('users').limit(1).get(),
      OP_TIMEOUT, 'checkExisting',
    );
    if (!existingUsers.empty) {
      console.log('[Seed] Data already exists, skipping Firestore writes.');
      return 'Already seeded — no changes made.';
    }

    // Step 5 — create Firestore user docs
    const serverTs = () => firebaseFirestore.FieldValue.serverTimestamp();
    const usersToWrite = [
      {uid: adminUid,  ...USERS[0], teamId: null},
      {uid: leaderUid, ...USERS[1], teamId: null},
      {uid: empUid,    ...USERS[2], teamId: null},
    ];
    for (const u of usersToWrite) {
      await withTimeout(
        firestore.collection('users').doc(u.uid).set({
          uid: u.uid, name: u.name, email: u.email,
          role: u.role, teamId: u.teamId,
          createdAt: serverTs(), updatedAt: serverTs(),
        }),
        OP_TIMEOUT, `writeUser(${u.email})`,
      );
    }
    console.log('[Seed] User docs written');

    // Step 4 — create locations
    const locationIds: string[] = [];
    for (const loc of LOCATIONS) {
      const ref = await withTimeout(
        firestore.collection('locations').add({
          ...loc,
          allowedRoles: ['admin', 'leader', 'user'],
          createdAt: serverTs(), updatedAt: serverTs(),
        }),
        OP_TIMEOUT, `addLocation(${loc.name})`,
      );
      await withTimeout(ref.update({locationId: ref.id}), OP_TIMEOUT, 'updateLocationId');
      locationIds.push(ref.id);
      console.log(`[Seed] Location: ${loc.name} → ${ref.id}`);
    }
    const [hq, whitefield, depot, manyata] = locationIds;

    // Step 5 — create team
    const teamRef = await withTimeout(
      firestore.collection('teams').add({
        teamName: 'Nexus Team',
        leaderId: leaderUid,
        memberIds: [leaderUid, empUid],
        createdAt: serverTs(), updatedAt: serverTs(),
      }),
      OP_TIMEOUT, 'addTeam',
    );
    await withTimeout(teamRef.update({teamId: teamRef.id}), OP_TIMEOUT, 'updateTeamId');
    const teamId = teamRef.id;
    console.log(`[Seed] Team: Nexus Team → ${teamId}`);

    // Step 6 — assign teamId to leader and employee
    for (const uid of [leaderUid, empUid]) {
      await withTimeout(
        firestore.collection('users').doc(uid).update({teamId, updatedAt: serverTs()}),
        OP_TIMEOUT, `assignTeam(${uid})`,
      );
    }

    // ── Step 7 — Attendance records (5 workweeks, Mon–Fri) ────────────────
    //
    // Today = Sat May 16 2026. Days-ago mapping:
    //   Week 5: 33(Mon Apr 13) 32(Tue Apr 14) 31(Wed Apr 15) 30(Thu Apr 16) 29(Fri Apr 17)
    //   Week 4: 26(Mon Apr 20) 25(Tue Apr 21) 24(Wed Apr 22) 23(Thu Apr 23) 22(Fri Apr 24)
    //   Week 3: 19(Mon Apr 27) 18(Tue Apr 28) 17(Wed Apr 29) 16(Thu Apr 30) 15(Fri May 01)
    //   Week 2: 12(Mon May 04) 11(Tue May 05) 10(Wed May 06)  9(Thu May 07)  8(Fri May 08)
    //   Week 1:  5(Mon May 11)  4(Tue May 12)  3(Wed May 13)  2(Thu May 14)  1(Fri May 15)

    type AttRow = {uid: string; loc: string; teamId: string | null; ci: Date; co: Date; s: string};
    const attendance: AttRow[] = [

      // ── Arjun Mehta (Admin) — reliable; one absent Tue wk4; partial Fri wk3 & Fri wk1
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(33, 9, 10), co: daysAgo(33, 18, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(32, 9,  0), co: daysAgo(32, 18,  0), s: 'present'},
      {uid: adminUid, teamId: null, loc: manyata,   ci: daysAgo(31, 9, 15), co: daysAgo(31, 17, 45), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(30, 9,  0), co: daysAgo(30, 18, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(29, 9,  5), co: daysAgo(29, 17, 30), s: 'present'},
      // wk4 — absent Tue (day 25)
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(26, 9, 10), co: daysAgo(26, 18, 15), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(24, 9,  0), co: daysAgo(24, 18,  0), s: 'present'},
      {uid: adminUid, teamId: null, loc: whitefield, ci: daysAgo(23, 9, 20), co: daysAgo(23, 17, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(22, 9,  5), co: daysAgo(22, 18,  0), s: 'present'},
      // wk3 — partial Fri (left at noon)
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(19, 9,  0), co: daysAgo(19, 18, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: manyata,   ci: daysAgo(18, 9, 15), co: daysAgo(18, 17, 45), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(17, 9, 10), co: daysAgo(17, 18,  0), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(16, 9,  0), co: daysAgo(16, 18, 15), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(15, 9,  5), co: daysAgo(15, 12, 30), s: 'partial'},
      // wk2
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(12, 9,  0), co: daysAgo(12, 18,  0), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo(11, 9, 15), co: daysAgo(11, 18, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: depot,     ci: daysAgo(10, 9, 10), co: daysAgo(10, 17, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo( 9, 9,  0), co: daysAgo( 9, 18,  0), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo( 8, 9,  5), co: daysAgo( 8, 17, 45), s: 'present'},
      // wk1 — partial Fri (arrived late)
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo( 5, 9,  0), co: daysAgo( 5, 18, 15), s: 'present'},
      {uid: adminUid, teamId: null, loc: manyata,   ci: daysAgo( 4, 9, 10), co: daysAgo( 4, 17, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo( 3, 9,  0), co: daysAgo( 3, 18,  0), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo( 2, 9, 15), co: daysAgo( 2, 18, 30), s: 'present'},
      {uid: adminUid, teamId: null, loc: hq,        ci: daysAgo( 1, 14,  0), co: daysAgo( 1, 17,  0), s: 'partial'},

      // ── Priya Nair (Leader) — strong attendance; absent Wed wk4; partial Tue wk2
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(33, 8, 55), co: daysAgo(33, 17, 30), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(32, 9,  0), co: daysAgo(32, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: manyata,   ci: daysAgo(31, 8, 50), co: daysAgo(31, 17, 45), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(30, 9, 10), co: daysAgo(30, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(29, 8, 55), co: daysAgo(29, 17, 15), s: 'present'},
      // wk4 — absent Wed (day 24, offsite)
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(26, 9,  0), co: daysAgo(26, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: depot,     ci: daysAgo(25, 8, 45), co: daysAgo(25, 17, 30), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(23, 9,  5), co: daysAgo(23, 18, 15), s: 'present'},
      {uid: leaderUid, teamId, loc: manyata,   ci: daysAgo(22, 8, 50), co: daysAgo(22, 17,  0), s: 'present'},
      // wk3
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(19, 9,  0), co: daysAgo(19, 18, 30), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(18, 8, 55), co: daysAgo(18, 17, 45), s: 'present'},
      {uid: leaderUid, teamId, loc: whitefield, ci: daysAgo(17, 9,  0), co: daysAgo(17, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(16, 9, 10), co: daysAgo(16, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(15, 8, 50), co: daysAgo(15, 17, 30), s: 'present'},
      // wk2 — partial Tue (sick, left 11:30)
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(12, 9,  0), co: daysAgo(12, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(11, 9,  5), co: daysAgo(11, 11, 30), s: 'partial'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo(10, 9,  0), co: daysAgo(10, 18, 15), s: 'present'},
      {uid: leaderUid, teamId, loc: depot,     ci: daysAgo( 9, 8, 55), co: daysAgo( 9, 17, 45), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo( 8, 9, 10), co: daysAgo( 8, 18,  0), s: 'present'},
      // wk1
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo( 5, 8, 50), co: daysAgo( 5, 17, 30), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo( 4, 9,  0), co: daysAgo( 4, 18,  0), s: 'present'},
      {uid: leaderUid, teamId, loc: manyata,   ci: daysAgo( 3, 9,  5), co: daysAgo( 3, 17, 45), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo( 2, 8, 55), co: daysAgo( 2, 18, 30), s: 'present'},
      {uid: leaderUid, teamId, loc: hq,        ci: daysAgo( 1, 9,  0), co: daysAgo( 1, 17, 15), s: 'present'},

      // ── Rohan Verma (Employee) — standard 9-5; absent Thu wk4; partials scattered
      // wk5 — partial Thu (dental, left 11:45)
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(33, 9, 15), co: daysAgo(33, 17, 30), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(32, 9, 10), co: daysAgo(32, 18,  0), s: 'present'},
      {uid: empUid, teamId, loc: depot,     ci: daysAgo(31, 9, 20), co: daysAgo(31, 17,  0), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(30, 9,  5), co: daysAgo(30, 11, 45), s: 'partial'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(29, 9,  0), co: daysAgo(29, 17, 30), s: 'present'},
      // wk4 — absent Thu (day 23)
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(26, 9, 20), co: daysAgo(26, 17, 15), s: 'present'},
      {uid: empUid, teamId, loc: depot,     ci: daysAgo(25, 9, 10), co: daysAgo(25, 17,  0), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(24, 9, 15), co: daysAgo(24, 18,  0), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(22, 9, 10), co: daysAgo(22, 17, 30), s: 'present'},
      // wk3
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(19, 9,  0), co: daysAgo(19, 17, 30), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(18, 9, 15), co: daysAgo(18, 18,  0), s: 'present'},
      {uid: empUid, teamId, loc: depot,     ci: daysAgo(17, 9, 20), co: daysAgo(17, 17, 15), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(16, 9, 10), co: daysAgo(16, 17, 45), s: 'present'},
      {uid: empUid, teamId, loc: manyata,   ci: daysAgo(15, 9,  5), co: daysAgo(15, 17,  0), s: 'present'},
      // wk2 — partial Wed (left at noon)
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(12, 9, 15), co: daysAgo(12, 17, 30), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(11, 9, 10), co: daysAgo(11, 18,  0), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo(10, 9, 20), co: daysAgo(10, 12,  0), s: 'partial'},
      {uid: empUid, teamId, loc: depot,     ci: daysAgo( 9, 9,  5), co: daysAgo( 9, 17, 15), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo( 8, 9,  0), co: daysAgo( 8, 17, 30), s: 'present'},
      // wk1 — partial Fri (half day)
      {uid: empUid, teamId, loc: hq,        ci: daysAgo( 5, 9, 20), co: daysAgo( 5, 17, 45), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo( 4, 9, 10), co: daysAgo( 4, 18,  0), s: 'present'},
      {uid: empUid, teamId, loc: depot,     ci: daysAgo( 3, 9, 15), co: daysAgo( 3, 17,  0), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo( 2, 9,  5), co: daysAgo( 2, 17, 30), s: 'present'},
      {uid: empUid, teamId, loc: hq,        ci: daysAgo( 1, 9,  0), co: daysAgo( 1, 14, 30), s: 'partial'},
    ];

    for (let i = 0; i < attendance.length; i++) {
      const a = attendance[i];
      const durationMinutes = (a.co.getTime() - a.ci.getTime()) / 60_000;
      const ref = await withTimeout(
        firestore.collection('attendance').add({
          userId: a.uid,
          locationId: a.loc,
          teamId: a.teamId,
          checkInTime:  firebaseFirestore.Timestamp.fromDate(a.ci),
          checkOutTime: firebaseFirestore.Timestamp.fromDate(a.co),
          durationMinutes,
          status: a.s,
          source: 'geofence',
          synced: true,
          createdAt: serverTs(),
          updatedAt: serverTs(),
        }),
        OP_TIMEOUT,
        `attendance(${i + 1}/${attendance.length})`,
      );
      await withTimeout(ref.update({attendanceId: ref.id}), OP_TIMEOUT, 'attendanceId');
    }
    console.log(`[Seed] ${attendance.length} attendance records created`);

    const summary =
      `Seed complete!\n\n` +
      `3 Users · 1 Team · 4 Locations · ${attendance.length} Attendance records\n\n` +
      `Admin:    arjun.mehta@geotrack.com  /  Arjun@2024\n` +
      `Leader:   priya.nair@geotrack.com   /  Priya@2024\n` +
      `Employee: rohan.verma@geotrack.com  /  Rohan@2024`;
    console.log('[Seed]', summary);
    return summary;
  } catch (err: any) {
    const msg = `Seed failed: ${err.message}`;
    console.error('[Seed]', msg, err);
    throw new Error(msg);
  }
}

// ── Clear ──────────────────────────────────────────────────────────────────
async function deleteCollection(name: string): Promise<number> {
  let total = 0;
  let snapshot = await withTimeout(
    firestore.collection(name).limit(400).get(),
    OP_TIMEOUT, `fetch(${name})`,
  );
  while (!snapshot.empty) {
    const batch = firestore.batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    await withTimeout(batch.commit(), OP_TIMEOUT, `deleteBatch(${name})`);
    total += snapshot.docs.length;
    snapshot = await withTimeout(
      firestore.collection(name).limit(400).get(),
      OP_TIMEOUT, `fetch(${name})`,
    );
  }
  console.log(`[Clear] ${name}: deleted ${total} docs`);
  return total;
}

export async function clearSeedData(): Promise<string> {
  try {
    console.log('[Clear] Starting wipe…');
    const attendanceCount = await deleteCollection('attendance');
    const teamsCount      = await deleteCollection('teams');
    const locationsCount  = await deleteCollection('locations');
    const usersCount      = await deleteCollection('users');

    let deletedAuth = 0;
    for (const u of USERS) {
      try {
        // Use REST to sign in (no SDK auth state change for the sign-in itself,
        // but we need the SDK to delete the account)
        if (auth.currentUser) await auth.signOut();
        const cred = await withTimeout(
          auth.signInWithEmailAndPassword(u.email, u.password),
          OP_TIMEOUT, `signIn(${u.email})`,
        );
        await withTimeout(cred.user.delete(), OP_TIMEOUT, `deleteAuth(${u.email})`);
        deletedAuth++;
      } catch (err: any) {
        console.warn(`[Clear] Could not delete auth for ${u.email}:`, err.message);
      }
    }
    try { await auth.signOut(); } catch (_) {}

    const summary =
      `Clear complete!\n\n` +
      `Deleted: ${attendanceCount} attendance · ${teamsCount} team · ` +
      `${locationsCount} locations · ${usersCount} users · ${deletedAuth} auth accounts`;
    console.log('[Clear]', summary);
    return summary;
  } catch (err: any) {
    const msg = `Clear failed: ${err.message}`;
    console.error('[Clear]', msg, err);
    try { await auth.signOut(); } catch (_) {}
    throw new Error(msg);
  }
}
