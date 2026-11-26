/* eslint-disable @typescript-eslint/no-require-imports -- CJS script run with node */
// Seeds a LOCAL Supabase (started with `supabase start`) for the Cypress E2E specs, then prints
// the env the app and Cypress need as KEY=value lines on stdout (logs go to stderr):
//   node scripts/e2e_seed.js >> "$GITHUB_ENV"                      (CI)
//   node scripts/e2e_seed.js > .env.e2e && set -a && . ./.env.e2e  (local, .env* is gitignored)
// The accounts below exist only in the throwaway local database. Never point this at a real project.
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

const PASSWORD = 'e2e-local-only-Passw0rd';
const USERS = {
  ADMIN: { email: 'e2e-admin@example.com', role: 'admin', authenticated: true },
  STEWARD: { email: 'e2e-steward@example.com', role: 'steward', authenticated: true },
  UNAPPROVED: { email: 'e2e-unapproved@example.com', role: 'steward', authenticated: false },
  REJECTED: { email: 'e2e-rejected@example.com', role: 'steward', authenticated: false, accessRejected: true },
  STATUS_PENDING: { email: 'e2e-status-pending@example.com', role: 'steward', authenticated: false },
  STATUS_REJECTED: { email: 'e2e-status-rejected@example.com', role: 'steward', authenticated: false, accessRejected: true },
  PROFILE_USER_A: { email: 'e2e-profile-a@example.com', role: 'steward', authenticated: true },
  PROFILE_USER_B: { email: 'e2e-profile-b@example.com', role: 'steward', authenticated: true },
  UNLINKED_ACCOUNT: { email: 'e2e-unlinked@example.com', role: 'steward', authenticated: false },
};

async function readOrCreateFixture(admin, table, column, values) {
  const { data, error } = await admin.from(table).select('id').eq(column, values[column]).maybeSingle();
  if (error) throw new Error(`Could not read the local E2E ${table} fixture: ${error.message}`);
  if (data) return data;

  const { data: created, error: insertError } = await admin.from(table).insert(values).select('id').single();
  if (insertError) throw new Error(`Could not create the local E2E ${table} fixture: ${insertError.message}`);
  return created;
}

async function ensureVisitReasonQuestion(admin) {
  const questionKeyValue = 'Q42_ReasonForVisit';
  const { data: existing, error } = await admin.from('questions').select('id').eq('question key', questionKeyValue).maybeSingle();
  if (error) throw new Error(`Could not read the local E2E ${questionKeyValue} fixture: ${error.message}`);
  if (existing) return existing;

  // seed.sql skips databases with other local data, so a reused E2E database can lack Q42.
  const section = await readOrCreateFixture(admin, 'form_sections', 'title', {
    title: 'Visit details',
    description: 'Basic details about this local development inspection.',
    header: 'Visit details',
  });
  const questionKey = await readOrCreateFixture(admin, 'question_keys', 'question key', {
    category: '4',
    'question key': questionKeyValue,
    comment: true,
    definition: 'Reason for visit',
  });
  return readOrCreateFixture(admin, 'questions', 'question key', {
    'question key': questionKeyValue,
    question_key_id: questionKey.id,
    section_id: section.id,
    form_question: 'Reason for visit (Q42)',
    subtext: 'Enter the reason for this visit.',
    question_type: 'text',
    is_required: true,
    is_active: true,
    formorder: 5,
    obs_value: false,
    obs_comm: true,
  });
}

async function ensureAccessStatusFixtures(admin, seededUsers) {
  for (const account of ['ADMIN', 'STATUS_PENDING', 'STATUS_REJECTED']) {
    if (!seededUsers[account]?.id) throw new Error(`Missing local E2E ${account} account.`);
  }
  const { data: terms, error: termsError } = await admin.from('access_terms')
    .select('version').eq('is_active', true).single();
  if (termsError || !terms) throw new Error(`Could not read local E2E access terms: ${termsError?.message ?? 'no active version'}`);

  // Separate fixtures leave the onboarding account empty for access_request.cy.ts.
  const requests = ['STATUS_PENDING', 'STATUS_REJECTED'].map((account) => {
    const rejected = account === 'STATUS_REJECTED';
    return {
      user_id: seededUsers[account].id,
      full_name: rejected ? 'E2E Status Rejected' : 'E2E Status Pending',
      email: USERS[account].email,
      reason: 'Local status-isolation test',
      terms_version: terms.version,
      status: rejected ? 'rejected' : 'pending',
      decided_by: rejected ? seededUsers.ADMIN.id : null,
      decided_at: rejected ? '2026-11-01T12:00:00.000Z' : null,
    };
  });
  const { error } = await admin.from('access_requests').upsert(requests, { onConflict: 'user_id' });
  if (error) throw new Error(`Could not seed local E2E access requests: ${error.message}`);
}

async function main() {
  const status = dotenv.parse(
    execFileSync('npx', ['--no-install', 'supabase', 'status', '-o', 'env'], {
      cwd: `${__dirname}/..`,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    })
  );
  const url = status.API_URL;
  const publishableKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
  const secretKey = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
  if (!url || !publishableKey || !secretKey) throw new Error('`supabase status -o env` returned no URL or keys.');
  if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error(`Refusing to seed a non-local Supabase: ${url}`);

  const admin = createClient(url, secretKey, { auth: { persistSession: false } });

  const { data: list, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;
  const seededUsers = {};
  for (const [key, user] of Object.entries(USERS)) {
    const attributes = {
      email: user.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { username: key.toLowerCase() },
      app_metadata: { role: user.role, authenticated: user.authenticated, access_rejected: user.accessRejected ?? false },
    };
    const existing = list.users.find((u) => u.email === user.email);
    const { data, error } = existing
      ? await admin.auth.admin.updateUserById(existing.id, attributes)
      : await admin.auth.admin.createUser(attributes);
    if (error) throw error;
    seededUsers[key] = data.user;
  }
  await ensureAccessStatusFixtures(admin, seededUsers);

  // The signup trigger creates a person link. Remove it for the dedicated empty-state account.
  const { error: unlinkError } = await admin.from('person_logins').delete()
    .eq('auth_user_id', seededUsers.UNLINKED_ACCOUNT.id);
  if (unlinkError) throw new Error(`Could not unlink the local E2E account: ${unlinkError.message}`);

  const { data: stewardLink, error: stewardLinkError } = await admin.from('person_logins')
    .select('people(member_no)').eq('auth_user_id', seededUsers.STEWARD.id).single();
  if (stewardLinkError || !stewardLink?.people?.member_no) {
    throw new Error(`Could not read the local E2E steward's member number: ${stewardLinkError?.message ?? 'no member number'}`);
  }

  // Several specs (edit/disable site, PDF export, site gallery) look for this site by name.
  const { data: county, error: countyError } = await admin
    .from('ab_counties')
    .upsert({ county: 'Strathcona' }, { onConflict: 'county' })
    .select('id')
    .single();
  if (countyError) throw countyError;
  const { error: siteError } = await admin
    .from('sites_pa')
    .upsert({ namesite: 'Riverlot 56 (NA)', ab_county: county.id, is_active: true }, { onConflict: 'namesite' });
  if (siteError) throw siteError;

  const workOrganization = await readOrCreateFixture(admin, 'organizations', 'name', {
    name: 'E2E Work Party Society',
  });
  const { error: workSiteError } = await admin.from('sites_pa').upsert({
    namesite: 'E2E Work Party Meadow',
    organization_id: workOrganization.id,
    is_active: true,
    archived_at: null,
  }, { onConflict: 'namesite' });
  if (workSiteError) throw workSiteError;
  const { error: workAdminError } = await admin.from('organization_admins').upsert({
    organization_id: workOrganization.id,
    user_id: seededUsers.ADMIN.id,
  }, { onConflict: 'organization_id,user_id' });
  if (workAdminError) throw workAdminError;
  await readOrCreateFixture(admin, 'certification_types', 'name', {
    organization_id: workOrganization.id,
    name: 'E2E First Aid',
  });

  // Map and add-site specs (2.0.2, 2.0.6): three small boundaries far apart. Two are linked to sites
  // in different counties, the third is unlinked, so it is a KML suggestion and a free boundary.
  const square = (lng, lat) => ({
    type: 'MultiPolygon',
    coordinates: [[[[lng, lat], [lng + 0.02, lat], [lng + 0.02, lat + 0.02], [lng, lat + 0.02], [lng, lat]]]],
  });
  const areas = [
    { fid: 1, name: 'Riverlot 56 (NA)', geometry: square(-113.0, 53.6), site: 'Riverlot 56 (NA)', county: 'Strathcona' },
    { fid: 2, name: 'E2E Lamont Meadow', geometry: square(-111.0, 55.0), site: 'E2E Lamont Meadow', county: 'Lamont' },
    { fid: 3, name: 'E2E Unlinked Fen', geometry: square(-115.5, 52.0) },
  ];
  for (const area of areas) {
    const { data: row, error } = await admin
      .from('protected_areas')
      .upsert(
        { folder: 'E2E', fid: area.fid, name: area.name, area_type: 'Natural Area', geometry: area.geometry },
        { onConflict: 'folder,fid' }
      )
      .select('id')
      .single();
    if (error) throw error;
    if (!area.site) continue;
    const { data: areaCounty, error: areaCountyError } = await admin
      .from('ab_counties')
      .upsert({ county: area.county }, { onConflict: 'county' })
      .select('id')
      .single();
    if (areaCountyError) throw areaCountyError;
    const { error: linkError } = await admin
      .from('sites_pa')
      .upsert(
        { namesite: area.site, ab_county: areaCounty.id, is_active: true, archived_at: null, protected_area_id: row.id },
        { onConflict: 'namesite' }
      );
    if (linkError) throw linkError;
  }

  // Archive spec (7.0.8), deactivate spec (2.0.3 AT4) and report-edit spec (4.0.4): one report on
  // Riverlot 56 with an answer and an image row, owned by the seeded steward and reset to active
  // and not archived on every run.
  const { data: riverlot, error: riverlotError } = await admin
    .from('sites_pa').select('id').eq('namesite', 'Riverlot 56 (NA)').single();
  if (riverlotError) throw riverlotError;
  const { data: report, error: reportError } = await admin
    .from('form_responses')
    .upsert(
      {
        site_id: riverlot.id,
        inspection_no: 'E2E-ARCHIVE-1',
        inspection_date: '2026-01-15',
        is_active: true,
        archived_at: null,
        user_id: seededUsers.STEWARD.id,
      },
      { onConflict: 'inspection_no' }
    )
    .select('id')
    .single();
  if (reportError) throw reportError;
  const { data: question, error: questionError } = await admin
    .from('questions').select('id').eq('question key', 'Q32_Natural_Comm').single();
  if (questionError) throw questionError;
  const visitReasonQuestion = await ensureVisitReasonQuestion(admin);
  for (const table of ['answers', 'attachments']) {
    const { error } = await admin.from(table).delete().eq('response_id', report.id);
    if (error) throw error;
  }
  const { error: answerError } = await admin
    .from('answers')
    .insert([
      { response_id: report.id, question_id: question.id, obs_comm: 'E2E archive report answer' },
      { response_id: report.id, question_id: visitReasonQuestion.id, obs_comm: 'Routine monitoring' },
    ]);
  if (answerError) throw answerError;
  const { error: attachmentError } = await admin.from('attachments').insert({
    response_id: report.id,
    site_id: riverlot.id,
    storage_key: 'e2e/archive-report.jpg',
    filename: 'archive-report.jpg',
    content_type: 'image/jpeg',
    caption: 'E2E archive report image',
  });
  if (attachmentError) throw attachmentError;

  // US 10.0.4 and US 10.0.5 browser checks (#457, #458): one gate asset and five reported
  // conditions. Each check has its own conditions, so the checks do not depend on the order
  // that they run in. One condition has a photo path, which the local object storage signs.
  // Reset the rows that the checks create, so a second seed starts from the same state.
  const { data: lamontSite, error: lamontError } = await admin
    .from('sites_pa').select('id').eq('namesite', 'E2E Lamont Meadow').single();
  if (lamontError) throw lamontError;
  const { error: orderResetError } = await admin
    .from('work_orders').delete().in('site_id', [riverlot.id, lamontSite.id]);
  if (orderResetError) throw orderResetError;
  const { error: conditionResetError } = await admin
    .from('site_conditions').delete().in('site_id', [riverlot.id, lamontSite.id]);
  if (conditionResetError) throw conditionResetError;
  const { error: assetResetError } = await admin
    .from('site_assets').delete().eq('site_id', riverlot.id);
  if (assetResetError) throw assetResetError;

  const { data: workOrderAsset, error: workOrderAssetError } = await admin
    .from('site_assets')
    .insert({
      site_id: riverlot.id,
      kind: 'gate',
      name: 'North gate',
      latitude: 53.605,
      longitude: -112.99,
      notes: 'E2E work order asset',
      created_by: seededUsers.ADMIN.id,
    })
    .select('id')
    .single();
  if (workOrderAssetError) throw workOrderAssetError;

  const condition = (values) => ({
    reporter_user_id: seededUsers.STEWARD.id,
    reporter_name: 'E2E Steward',
    status: 'reported',
    ...values,
  });
  // Both tasks need a stored photo so the browser can verify that each image loads.
  const fallenTreePhotoPath = `${seededUsers.STEWARD.id}/e2e-fallen-tree.jpg`;
  const missingSignPhotoPath = `${seededUsers.STEWARD.id}/e2e-missing-sign.jpg`;
  const conditionPhoto = readFileSync(`${__dirname}/../cypress/fixtures/test-image.jpg`);
  for (const photoPath of [fallenTreePhotoPath, missingSignPhotoPath]) {
    const { error: conditionPhotoError } = await admin.storage
      .from('site-condition-photos')
      .upload(photoPath, conditionPhoto, { contentType: 'image/jpeg', upsert: true });
    if (conditionPhotoError) throw conditionPhotoError;
  }

  const { error: conditionSeedError } = await admin.from('site_conditions').insert([
    condition({
      site_id: riverlot.id, asset_id: workOrderAsset.id, category: 'fallen_tree',
      description: 'E2E fallen tree', severity: 'high',
      latitude: 53.605, longitude: -112.995,
      photo_path: fallenTreePhotoPath,
      observed_at: '2026-11-16T12:00:00Z',
    }),
    condition({
      site_id: riverlot.id, category: 'missing_sign',
      description: 'E2E missing sign', severity: 'low',
      latitude: 53.606, longitude: -112.996,
      photo_path: missingSignPhotoPath,
      observed_at: '2026-11-16T13:00:00Z',
    }),
    condition({
      site_id: riverlot.id, asset_id: workOrderAsset.id, category: 'damaged_asset',
      description: 'E2E damaged gate', severity: 'medium',
      latitude: 53.605, longitude: -112.99,
      observed_at: '2026-11-16T14:00:00Z',
    }),
    condition({
      site_id: riverlot.id, category: 'flooding',
      description: 'E2E washed out culvert', severity: 'high',
      latitude: 53.607, longitude: -112.997,
      observed_at: '2026-11-16T15:00:00Z',
    }),
    condition({
      site_id: lamontSite.id, category: 'trail_erosion',
      description: 'E2E trail erosion', severity: 'medium',
      latitude: 55.005, longitude: -110.995,
      observed_at: '2026-11-16T16:00:00Z',
    }),
  ]);
  if (conditionSeedError) throw conditionSeedError;

  // US 2.0.1 AT2: one GPX track per linked site, so the map draws a line over each
  // boundary. The points sit inside the boundary squares seeded above.
  const gpx = (name, points) => `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="SAPAA e2e seed" xmlns="http://www.topografix.com/GPX/1/1">
<trk><name>${name}</name><trkseg>
${points.map(([lng, lat]) => `<trkpt lat="${lat}" lon="${lng}"/>`).join('\n')}
</trkseg></trk>
</gpx>`;
  const trackSeeds = [
    {
      site: 'Riverlot 56 (NA)',
      fileName: 'riverlot-walk.gpx',
      user: 'steward',
      points: [[-112.995, 53.605], [-112.99, 53.608], [-112.985, 53.612], [-112.99, 53.615]],
    },
    {
      site: 'E2E Lamont Meadow',
      fileName: 'lamont-walk.gpx',
      user: 'admin',
      points: [[-110.995, 55.005], [-110.99, 55.008], [-110.985, 55.012], [-110.99, 55.015]],
    },
  ];
  for (const track of trackSeeds) {
    const { data: site, error: trackSiteError } = await admin
      .from('sites_pa').select('id').eq('namesite', track.site).single();
    if (trackSiteError) throw trackSiteError;
    const storagePath = `${seededUsers[track.user.toUpperCase()].id}/seed/${track.fileName}`;
    const { error: uploadError } = await admin.storage
      .from('gpx-tracks')
      .upload(storagePath, gpx(track.fileName, track.points), {
        contentType: 'application/gpx+xml',
        upsert: true,
      });
    if (uploadError) throw uploadError;
    const { error: removeError } = await admin
      .from('gpx_tracks')
      .delete()
      .eq('storage_path', storagePath);
    if (removeError) throw removeError;
    const { error: trackError } = await admin.from('gpx_tracks').insert({
      site_id: site.id,
      user_id: seededUsers[track.user.toUpperCase()].id,
      storage_path: storagePath,
      original_file_name: track.fileName,
      track_point_count: track.points.length,
    });
    if (trackError) throw trackError;
  }

  const env = {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    SUPABASE_SECRET: secretKey,
    CYPRESS_SUPABASE_URL: url,
    CYPRESS_SUPABASE_ANON_KEY: publishableKey,
    CYPRESS_STEWARD_MEMBER_NO: stewardLink.people.member_no,
    // Fake S3 settings. Signing a URL needs no network, so the galleries list the seeded image row,
    // and a real bucket can never be reached from an E2E run.
    AWS_REGION: 'ca-central-1',
    AWS_S3_BUCKET_NAME: 'e2e-local-only',
    AWS_ACCESS_KEY_ID: 'e2e-local-only',
    AWS_SECRET_ACCESS_KEY: 'e2e-local-only',
  };
  for (const [key, user] of Object.entries(USERS)) {
    env[`CYPRESS_${key}_EMAIL`] = user.email;
    env[`CYPRESS_${key}_PASSWORD`] = PASSWORD;
    env[`CYPRESS_${key}_USER_ID`] = seededUsers[key].id;
  }
  process.stdout.write(Object.entries(env).map(([k, v]) => `${k}=${v}\n`).join(''));
  console.error(`Seeded ${Object.keys(USERS).length} E2E users, 3 sites, ${areas.length} boundaries, 1 report and ${trackSeeds.length} GPX tracks into ${url}.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`E2E seed failed: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { ensureVisitReasonQuestion, ensureAccessStatusFixtures };
