/**
 * seed-firebase.js
 * Run from the project root: node seed-firebase.js
 * Requires Node.js 18+ (built-in fetch).
 *
 * Writes directly to Firebase via REST API — zero interaction with the
 * React Native app or its auth state listener.
 */

const API_KEY    = 'AIzaSyCOaK6s4-CuxocuOaYLz-H2ikCpX2xzNMI';
const PROJECT_ID = 'geowav-6adea';
const FS_BASE    = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const AUTH_BASE  = `https://identitytoolkit.googleapis.com/v1`;

// ── Seed data ──────────────────────────────────────────────────────────────
const USERS = [
  { email: 'arjun.mehta@geotrack.com', password: 'Arjun@2024', name: 'Arjun Mehta', role: 'admin'  },
  { email: 'priya.nair@geotrack.com',  password: 'Priya@2024',  name: 'Priya Nair',  role: 'leader' },
  { email: 'rohan.verma@geotrack.com', password: 'Rohan@2024',  name: 'Rohan Verma', role: 'user'   },
];

const LOCATIONS = [
  { name: 'HQ Office',             lat: 12.9716, lng: 77.5946, radius: 200 },
  { name: 'Whitefield Branch',     lat: 12.9698, lng: 77.7500, radius: 200 },
  { name: 'Electronic City Depot', lat: 12.8399, lng: 77.6770, radius: 300 },
  { name: 'Manyata Tech Park',     lat: 13.0454, lng: 77.6147, radius: 250 },
];

// ── Helpers ────────────────────────────────────────────────────────────────
function daysAgo(days, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/** Convert a plain JS object → Firestore REST field map */
function toFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) {
      fields[k] = { nullValue: null };
    } else if (typeof v === 'boolean') {
      fields[k] = { booleanValue: v };
    } else if (typeof v === 'string') {
      fields[k] = { stringValue: v };
    } else if (typeof v === 'number') {
      if (Number.isInteger(v)) fields[k] = { integerValue: String(v) };
      else                     fields[k] = { doubleValue: v };
    } else if (v instanceof Date) {
      fields[k] = { timestampValue: v.toISOString() };
    } else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map(item =>
            typeof item === 'string' ? { stringValue: item } : { integerValue: String(item) }
          ),
        },
      };
    }
  }
  return fields;
}

async function authPost(endpoint, body) {
  const res  = await fetch(`${AUTH_BASE}/${endpoint}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function fsSet(idToken, collection, docId, data) {
  const res = await fetch(`${FS_BASE}/${collection}/${docId}`, {
    method:  'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body:    JSON.stringify({ fields: toFields(data) }),
  });
  const r = await res.json();
  if (r.error) throw new Error(`set(${collection}/${docId}): ${r.error.message}`);
  return docId;
}

async function fsAdd(idToken, collection, data) {
  const res = await fetch(`${FS_BASE}/${collection}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body:    JSON.stringify({ fields: toFields(data) }),
  });
  const r = await res.json();
  if (r.error) throw new Error(`add(${collection}): ${r.error.message}`);
  return r.name.split('/').pop(); // auto-generated doc ID
}

async function fsExists(idToken, collection) {
  const res  = await fetch(`${FS_BASE}/${collection}?pageSize=1`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const r = await res.json();
  return !!(r.documents && r.documents.length > 0);
}

async function fsCount(idToken, collection) {
  let count = 0;
  let pageToken = '';
  do {
    const url = `${FS_BASE}/${collection}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const res  = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
    const r    = await res.json();
    if (!r.documents) break;
    count += r.documents.length;
    pageToken = r.nextPageToken || '';
  } while (pageToken);
  return count;
}

function fieldVal(field) {
  if (!field) return null;
  return field.stringValue ?? field.integerValue ?? field.doubleValue
    ?? field.booleanValue ?? field.nullValue ?? field.timestampValue ?? '?';
}

async function fsReadAll(idToken, collection) {
  const docs = [];
  let pageToken = '';
  do {
    const url = `${FS_BASE}/${collection}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const res  = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
    const r    = await res.json();
    if (!r.documents) break;
    for (const d of r.documents) {
      const obj = {};
      for (const [k, v] of Object.entries(d.fields || {})) obj[k] = fieldVal(v);
      obj._id = d.name.split('/').pop();
      docs.push(obj);
    }
    pageToken = r.nextPageToken || '';
  } while (pageToken);
  return docs;
}

async function runCheck(idToken) {
  console.log('\n📋  Firestore state\n' + '─'.repeat(40));

  const users = await fsReadAll(idToken, 'users');
  console.log(`\nUsers (${users.length}):`);
  for (const u of users) {
    console.log(`  ${(u.name || '?').padEnd(14)} role=${u.role} teamId=${u.teamId ?? 'null'} uid=${u._id}`);
  }

  const teams = await fsReadAll(idToken, 'teams');
  console.log(`\nTeams (${teams.length}):`);
  for (const t of teams) {
    console.log(`  ${t.teamName} → id=${t._id}  leaderId=${t.leaderId}`);
  }

  const locs = await fsCount(idToken, 'locations');
  console.log(`\nLocations: ${locs}`);

  const attCount = await fsCount(idToken, 'attendance');
  const attDocs  = await fsReadAll(idToken, 'attendance');
  const byUser = {};
  for (const a of attDocs) {
    byUser[a.userId] = (byUser[a.userId] || 0) + 1;
  }
  console.log(`\nAttendance (${attCount} total):`);
  for (const u of users) {
    const n = byUser[u._id] || 0;
    console.log(`  ${(u.name || '?').padEnd(14)} ${n} record${n !== 1 ? 's' : ''}`);
  }

  // Cross-check: verify leader/emp teamId matches team doc
  const team = teams[0];
  console.log('\nCross-checks:');
  for (const u of users.filter(u => u.role !== 'admin')) {
    const teamOk = team && u.teamId === team._id;
    console.log(`  ${u.name}: userDoc.teamId ${teamOk ? '✅ matches' : '❌ MISMATCH'} team doc`);
    if (!teamOk) {
      console.log(`    userDoc.teamId=${u.teamId}  team._id=${team?._id}`);
    }
    const attForUser = attDocs.filter(a => a.userId === u._id);
    const teamAttOk  = attForUser.every(a => a.teamId === u.teamId);
    console.log(`  ${u.name}: attendance teamIds ${teamAttOk ? '✅ consistent' : '❌ MISMATCH'}`);
  }
  console.log('');
}

async function fsClearCollection(idToken, collection) {
  let total = 0;
  let pageToken = '';
  do {
    const url = `${FS_BASE}/${collection}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const res  = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
    const r    = await res.json();
    if (!r.documents || r.documents.length === 0) break;

    for (const doc of r.documents) {
      // doc.name is the full resource path: projects/.../documents/collection/docId
      const delRes = await fetch(`https://firestore.googleapis.com/v1/${doc.name}`, {
        method:  'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!delRes.ok && delRes.status !== 404) {
        const err = await delRes.json().catch(() => ({}));
        throw new Error(`delete(${collection}/${doc.name.split('/').pop()}): ${err.error?.message ?? delRes.status}`);
      }
      total++;
    }
    pageToken = r.nextPageToken || '';
  } while (pageToken);
  return total;
}

// ── Auth helpers ───────────────────────────────────────────────────────────
async function createOrGetUid(email, password) {
  const created = await authPost('accounts:signUp', { email, password, returnSecureToken: false });
  if (!created.error) return created.localId;
  if (created.error.message !== 'EMAIL_EXISTS') throw new Error(`createUser(${email}): ${created.error.message}`);
  // Already exists — sign in via REST to retrieve UID (no SDK auth state change)
  const signedIn = await authPost('accounts:signInWithPassword', { email, password, returnSecureToken: true });
  if (signedIn.error) throw new Error(`signIn(${email}): ${signedIn.error.message}`);
  return signedIn.localId;
}

async function signIn(email, password) {
  const r = await authPost('accounts:signInWithPassword', { email, password, returnSecureToken: true });
  if (r.error) throw new Error(`signIn(${email}): ${r.error.message}`);
  return { idToken: r.idToken, uid: r.localId };
}

// ── Main ───────────────────────────────────────────────────────────────────
async function main() {
  const force = process.argv.includes('--force');
  const check = process.argv.includes('--check');
  const now   = new Date();
  console.log('\n🌱 GeoTrack Firebase Seed');
  console.log('─'.repeat(40));

  // 1. Create / fetch all three Firebase Auth accounts
  console.log('\n[1/6] Creating Firebase Auth accounts…');
  const adminUid  = await createOrGetUid(USERS[0].email, USERS[0].password);
  const leaderUid = await createOrGetUid(USERS[1].email, USERS[1].password);
  const empUid    = await createOrGetUid(USERS[2].email, USERS[2].password);
  console.log(`  admin  → ${adminUid}`);
  console.log(`  leader → ${leaderUid}`);
  console.log(`  emp    → ${empUid}`);

  // 2. Sign in as admin to get an idToken for all Firestore reads/writes
  console.log('\n[2/6] Signing in as admin…');
  const { idToken } = await signIn(USERS[0].email, USERS[0].password);
  console.log('  OK');

  // --check mode: just print current Firestore state and exit
  if (check) {
    await runCheck(idToken);
    return;
  }

  // 3. Guard / clear
  console.log('\n[3/6] Checking existing data…');
  const hasData = await fsExists(idToken, 'users');
  if (hasData && !force) {
    console.log('  Data already present — nothing to write.');
    console.log('  Run with --force to wipe and reseed:\n');
    console.log('    node seed-firebase.js --force\n');
    return;
  }
  if (hasData && force) {
    console.log('  --force: clearing existing Firestore data…');
    const a = await fsClearCollection(idToken, 'attendance');
    const t = await fsClearCollection(idToken, 'teams');
    const l = await fsClearCollection(idToken, 'locations');
    const u = await fsClearCollection(idToken, 'users');
    console.log(`  Deleted: ${a} attendance · ${t} teams · ${l} locations · ${u} users`);
  } else {
    console.log('  Empty — proceeding.');
  }

  // 4. Write user documents
  console.log('\n[4/6] Writing user docs…');
  const userBase = { createdAt: now, updatedAt: now };
  await fsSet(idToken, 'users', adminUid,  { uid: adminUid,  name: 'Arjun Mehta', email: USERS[0].email, role: 'admin',  teamId: null, ...userBase });
  await fsSet(idToken, 'users', leaderUid, { uid: leaderUid, name: 'Priya Nair',  email: USERS[1].email, role: 'leader', teamId: null, ...userBase });
  await fsSet(idToken, 'users', empUid,    { uid: empUid,    name: 'Rohan Verma', email: USERS[2].email, role: 'user',   teamId: null, ...userBase });
  console.log('  3 user docs written');

  // 5. Locations
  console.log('\n[5/6] Writing locations + team…');
  const locationIds = [];
  for (const loc of LOCATIONS) {
    const id = await fsAdd(idToken, 'locations', {
      locationId: '', name: loc.name, lat: loc.lat, lng: loc.lng, radius: loc.radius,
      isActive: true, allowedRoles: ['admin', 'leader', 'user'], createdAt: now, updatedAt: now,
    });
    await fsSet(idToken, 'locations', id, {
      locationId: id, name: loc.name, lat: loc.lat, lng: loc.lng, radius: loc.radius,
      isActive: true, allowedRoles: ['admin', 'leader', 'user'], createdAt: now, updatedAt: now,
    });
    locationIds.push(id);
    console.log(`  ${loc.name} → ${id}`);
  }
  const [hq, whitefield, depot, manyata] = locationIds;

  // Team
  const teamId = await fsAdd(idToken, 'teams', {
    teamId: '', teamName: 'Nexus Team', leaderId: leaderUid,
    memberIds: [leaderUid, empUid], createdAt: now, updatedAt: now,
  });
  await fsSet(idToken, 'teams', teamId, {
    teamId, teamName: 'Nexus Team', leaderId: leaderUid,
    memberIds: [leaderUid, empUid], createdAt: now, updatedAt: now,
  });
  console.log(`  Team: Nexus Team → ${teamId}`);

  // Assign teamId to leader + employee
  await fsSet(idToken, 'users', leaderUid, { uid: leaderUid, name: 'Priya Nair',  email: USERS[1].email, role: 'leader', teamId, ...userBase });
  await fsSet(idToken, 'users', empUid,    { uid: empUid,    name: 'Rohan Verma', email: USERS[2].email, role: 'user',   teamId, ...userBase });
  console.log('  teamId assigned to leader + employee');

  // 6. Attendance records
  // Each row = one geofence enter (checkIn) + exit (checkOut) event.
  // A few representative days per user spread across the past month.
  console.log('\n[6/6] Writing attendance records…');

  const att = [
    // ── Arjun Mehta (Admin) ─────────────────────────────────────────
    //    Works primarily at HQ, occasional visits to Manyata and Whitefield.
    //    One partial day (left early), one late arrival (partial).
    { uid: adminUid,  tId: null,   loc: hq,        ci: daysAgo(28, 9,  5),  co: daysAgo(28, 18, 30), s: 'present' },
    { uid: adminUid,  tId: null,   loc: hq,        ci: daysAgo(25, 9,  0),  co: daysAgo(25, 18,  0), s: 'present' },
    { uid: adminUid,  tId: null,   loc: manyata,   ci: daysAgo(21, 9, 15),  co: daysAgo(21, 17, 45), s: 'present' },
    { uid: adminUid,  tId: null,   loc: hq,        ci: daysAgo(18, 9, 10),  co: daysAgo(18, 18, 15), s: 'present' },
    { uid: adminUid,  tId: null,   loc: hq,        ci: daysAgo(14, 9,  5),  co: daysAgo(14, 12, 30), s: 'partial' }, // left at noon
    { uid: adminUid,  tId: null,   loc: whitefield, ci: daysAgo(11, 9,  0), co: daysAgo(11, 18,  0), s: 'present' },
    { uid: adminUid,  tId: null,   loc: hq,        ci: daysAgo( 7, 9, 20),  co: daysAgo( 7, 18, 30), s: 'present' },
    { uid: adminUid,  tId: null,   loc: hq,        ci: daysAgo( 4, 9,  0),  co: daysAgo( 4, 17, 45), s: 'present' },
    { uid: adminUid,  tId: null,   loc: manyata,   ci: daysAgo( 2, 14,  0), co: daysAgo( 2, 17,  0), s: 'partial' }, // joined late

    // ── Priya Nair (Leader) ──────────────────────────────────────────
    //    Visits all four sites; one sick half-day.
    { uid: leaderUid, tId: teamId, loc: hq,        ci: daysAgo(27, 8, 55),  co: daysAgo(27, 17, 30), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: depot,     ci: daysAgo(24, 8, 45),  co: daysAgo(24, 17,  0), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: hq,        ci: daysAgo(20, 9,  0),  co: daysAgo(20, 18,  0), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: manyata,   ci: daysAgo(17, 8, 50),  co: daysAgo(17, 17, 45), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: hq,        ci: daysAgo(13, 9,  5),  co: daysAgo(13, 11, 30), s: 'partial' }, // sick, left 11:30
    { uid: leaderUid, tId: teamId, loc: hq,        ci: daysAgo(10, 8, 55),  co: daysAgo(10, 18,  0), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: depot,     ci: daysAgo( 6, 9,  0),  co: daysAgo( 6, 17, 30), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: hq,        ci: daysAgo( 3, 9, 10),  co: daysAgo( 3, 18,  0), s: 'present' },
    { uid: leaderUid, tId: teamId, loc: whitefield, ci: daysAgo(1,  9,  0), co: daysAgo( 1, 17, 15), s: 'present' },

    // ── Rohan Verma (Employee) ───────────────────────────────────────
    //    Standard 9–5 at HQ and Depot; two partial days.
    { uid: empUid,    tId: teamId, loc: hq,        ci: daysAgo(29, 9, 15),  co: daysAgo(29, 17, 30), s: 'present' },
    { uid: empUid,    tId: teamId, loc: depot,     ci: daysAgo(26, 9, 10),  co: daysAgo(26, 17,  0), s: 'present' },
    { uid: empUid,    tId: teamId, loc: hq,        ci: daysAgo(23, 9, 20),  co: daysAgo(23, 11, 45), s: 'partial' }, // dental, left early
    { uid: empUid,    tId: teamId, loc: hq,        ci: daysAgo(19, 9,  5),  co: daysAgo(19, 17, 30), s: 'present' },
    { uid: empUid,    tId: teamId, loc: depot,     ci: daysAgo(15, 9,  0),  co: daysAgo(15, 17, 15), s: 'present' },
    { uid: empUid,    tId: teamId, loc: hq,        ci: daysAgo(12, 9, 15),  co: daysAgo(12, 18,  0), s: 'present' },
    { uid: empUid,    tId: teamId, loc: hq,        ci: daysAgo( 8, 9, 10),  co: daysAgo( 8, 17, 45), s: 'present' },
    { uid: empUid,    tId: teamId, loc: manyata,   ci: daysAgo( 5, 9,  0),  co: daysAgo( 5, 17,  0), s: 'present' },
    { uid: empUid,    tId: teamId, loc: hq,        ci: daysAgo( 1, 9,  5),  co: daysAgo( 1, 14, 30), s: 'partial' }, // left after lunch
  ];

  for (let i = 0; i < att.length; i++) {
    const a = att[i];
    const durationMinutes = Math.round((a.co.getTime() - a.ci.getTime()) / 60_000);
    const doc = {
      attendanceId:    '',
      userId:          a.uid,
      locationId:      a.loc,
      teamId:          a.tId,
      checkInTime:     a.ci,
      checkOutTime:    a.co,
      durationMinutes,
      status:          a.s,
      source:          'geofence',
      synced:          true,
      createdAt:       now,
      updatedAt:       now,
    };
    const id = await fsAdd(idToken, 'attendance', doc);
    await fsSet(idToken, 'attendance', id, { ...doc, attendanceId: id });
    const user = a.uid === adminUid ? 'Arjun' : a.uid === leaderUid ? 'Priya' : 'Rohan';
    process.stdout.write(`  [${String(i + 1).padStart(2)}/${att.length}] ${user.padEnd(5)} ${a.s.padEnd(8)} ${durationMinutes}min\n`);
  }

  // Verify data integrity after writing
  await runCheck(idToken);

  console.log('─'.repeat(40));
  console.log('✅  Seed complete!\n');
  console.log(`   3 users  ·  4 locations  ·  1 team  ·  ${att.length} attendance records\n`);
  console.log('   Admin:    arjun.mehta@geotrack.com  /  Arjun@2024');
  console.log('   Leader:   priya.nair@geotrack.com   /  Priya@2024');
  console.log('   Employee: rohan.verma@geotrack.com  /  Rohan@2024\n');
}

main().catch(err => {
  console.error('\n❌  Seed failed:', err.message);
  process.exit(1);
});
