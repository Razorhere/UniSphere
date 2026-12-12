#!/usr/bin/env node
/**
 * Unisphere Complete User Purge Utility (Firebase Admin SDK)
 *
 * Deletes a user's Firebase Authentication account and every Firestore record
 * associated with that user across private storage and all university spaces
 * (BCET & NIT Durgapur).
 *
 * Usage (in Google Cloud Shell or locally with GOOGLE_APPLICATION_CREDENTIALS):
 *   node scripts/purge-user.mjs <user-email-or-uid>
 *   node scripts/purge-user.mjs <user-email-or-uid> --dry-run
 *   node scripts/purge-user.mjs <user-email-or-uid> --keep-academics
 */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const configPath = resolve(__dirname, '..', 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(readFileSync(configPath, 'utf8'));

const PROJECT_ID = firebaseConfig.projectId || 'seventh-reporter-r91ww';
const DATABASE_ID = firebaseConfig.firestoreDatabaseId || '(default)';
const UNIVERSITIES = ['bcet', 'nitd'];

const args = process.argv.slice(2);
const target = args.find((arg) => !arg.startsWith('--'));
const dryRun = args.includes('--dry-run');
const keepAcademics = args.includes('--keep-academics');

if (!target) {
  console.error('Usage: node scripts/purge-user.mjs <user-email-or-uid> [--dry-run] [--keep-academics]');
  process.exit(1);
}

const app = initializeApp({
  credential: applicationDefault(),
  projectId: PROJECT_ID,
});

const auth = getAuth(app);
const db = getFirestore(app, DATABASE_ID);

async function resolveUid(input) {
  const cleaned = input.trim();
  if (cleaned.includes('@')) {
    const userRecord = await auth.getUserByEmail(cleaned);
    return userRecord.uid;
  }
  return cleaned;
}

async function deleteQueryDocs(label, query, recursive = false) {
  const snap = await query.get();
  if (snap.empty) return 0;

  if (dryRun) {
    console.log(`  [dry-run] Would delete ${snap.size} doc(s) from ${label}`);
    return snap.size;
  }

  if (recursive) {
    for (const docSnap of snap.docs) {
      await db.recursiveDelete(docSnap.ref);
    }
    return snap.size;
  }

  const writer = db.bulkWriter();
  for (const docSnap of snap.docs) {
    writer.delete(docSnap.ref);
  }
  await writer.close();
  return snap.size;
}

async function deleteSingleDoc(label, docRef) {
  const snap = await docRef.get();
  if (!snap.exists) return 0;

  if (dryRun) {
    console.log(`  [dry-run] Would delete ${label}`);
    return 1;
  }

  await docRef.delete();
  return 1;
}

async function purgeUser(uid) {
  console.log(`${dryRun ? '[DRY RUN] ' : ''}Purging user ${uid} in project ${PROJECT_ID} (DB: ${DATABASE_ID})`);

  // 1. Private user namespace
  const userRootRef = db.doc(`users/${uid}`);
  if (dryRun) {
    const subcols = await userRootRef.listCollections();
    console.log(
      `  [dry-run] Would recursively delete users/${uid} (subcollections: ${subcols.map((c) => c.id).join(', ') || 'none'})`
    );
  } else {
    await db.recursiveDelete(userRootRef);
    console.log(`✓ Deleted private namespace users/${uid}`);
  }

  // 2. Per-university isolated namespaces
  for (const instId of UNIVERSITIES) {
    const uni = db.doc(`universities/${instId}`);
    let count = 0;

    count += await deleteSingleDoc(`universities/${instId}/profiles/${uid}`, uni.collection('profiles').doc(uid));
    count += await deleteSingleDoc(`universities/${instId}/admins/${uid}`, uni.collection('admins').doc(uid));
    count += await deleteSingleDoc(
      `universities/${instId}/adminRequests/${uid}`,
      uni.collection('adminRequests').doc(uid)
    );
    count += await deleteSingleDoc(
      `universities/${instId}/judgeRedemptions/${uid}`,
      uni.collection('judgeRedemptions').doc(uid)
    );

    count += await deleteQueryDocs(
      `universities/${instId}/connections`,
      uni.collection('connections').where('participantUids', 'array-contains', uid)
    );
    count += await deleteQueryDocs(
      `universities/${instId}/conversations (+messages)`,
      uni.collection('conversations').where('participantUids', 'array-contains', uid),
      true
    );
    count += await deleteQueryDocs(
      `universities/${instId}/verifications (+idcards)`,
      uni.collection('verifications').where('studentUid', '==', uid),
      true
    );
    count += await deleteQueryDocs(
      `universities/${instId}/resources (+files)`,
      uni.collection('resources').where('uploaderUid', '==', uid),
      true
    );
    count += await deleteQueryDocs(
      `universities/${instId}/calendarEvents`,
      uni.collection('calendarEvents').where('ownerUid', '==', uid)
    );
    count += await deleteQueryDocs(
      `universities/${instId}/opportunities`,
      uni.collection('opportunities').where('authorUid', '==', uid)
    );
    count += await deleteQueryDocs(
      `universities/${instId}/announcements`,
      uni.collection('announcements').where('authorUid', '==', uid)
    );

    if (!keepAcademics) {
      count += await deleteQueryDocs(
        `universities/${instId}/subjects`,
        uni.collection('subjects').where('createdBy', '==', uid)
      );
      count += await deleteQueryDocs(
        `universities/${instId}/timetableSlots`,
        uni.collection('timetableSlots').where('createdBy', '==', uid)
      );
      count += await deleteQueryDocs(
        `universities/${instId}/assignments`,
        uni.collection('assignments').where('createdBy', '==', uid)
      );
    }

    const clubsSnap = await uni.collection('clubs').get();
    for (const clubDoc of clubsSnap.docs) {
      const clubData = clubDoc.data();
      const memberRef = clubDoc.ref.collection('members').doc(uid);
      const memberSnap = await memberRef.get();

      if (memberSnap.exists) {
        if (dryRun) {
          console.log(`  [dry-run] Would remove club membership in ${clubDoc.ref.path}`);
        } else {
          await memberRef.delete();
          if (typeof clubData.memberCount === 'number' && clubData.memberCount > 0) {
            await clubDoc.ref.update({ memberCount: FieldValue.increment(-1) });
          }
        }
        count += 1;
      }

      if (clubData.managerUid === uid) {
        if (dryRun) {
          console.log(`  [dry-run] Would unassign manager on ${clubDoc.ref.path}`);
        } else {
          await clubDoc.ref.update({
            managerUid: '',
            leadManager: 'Unassigned',
          });
        }
      }

      count += await deleteQueryDocs(
        `${clubDoc.ref.path}/announcements`,
        clubDoc.ref.collection('announcements').where('authorUid', '==', uid)
      );

      const subgroupsSnap = await clubDoc.ref.collection('subgroups').get();
      for (const groupDoc of subgroupsSnap.docs) {
        count += await deleteQueryDocs(
          `${groupDoc.ref.path}/messages`,
          groupDoc.ref.collection('messages').where('senderUid', '==', uid)
        );
      }
    }

    console.log(`✓ universities/${instId}: ${dryRun ? 'found' : 'purged'} ${count} record(s)`);
  }

  // 3. Firebase Authentication user
  if (dryRun) {
    console.log(`  [dry-run] Would delete Firebase Auth user ${uid}`);
  } else {
    try {
      await auth.deleteUser(uid);
      console.log(`✓ Deleted Firebase Auth user ${uid}`);
    } catch (err) {
      if (err && typeof err === 'object' && 'code' in err && err.code === 'auth/user-not-found') {
        console.log(`• Firebase Auth user ${uid} not found (already deleted)`);
      } else {
        throw err;
      }
    }
  }

  console.log(dryRun ? 'Dry run complete. No data was deleted.' : `Done. User ${uid} has been completely erased.`);
}

const uid = await resolveUid(target);
await purgeUser(uid);
