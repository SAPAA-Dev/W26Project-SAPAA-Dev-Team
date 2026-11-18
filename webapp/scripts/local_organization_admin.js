/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS helper for the local seed scripts */
const { createClient } = require('@supabase/supabase-js');
/* eslint-enable @typescript-eslint/no-require-imports */

const DEMO_ORGANIZATION = 'Riverlot 56 Natural Area Society';

function requireLocalSupabaseUrl(url) {
  let address;
  try { address = new URL(url); } catch { throw new Error('The demo organization seed requires a local Supabase URL.'); }
  if (address.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname)
    || address.username || address.password || address.search || address.hash) {
    throw new Error('The demo organization seed requires a local Supabase URL.');
  }
}

async function seedLocalOrganizationAdmin({ url, serviceRoleKey, administratorId }) {
  requireLocalSupabaseUrl(url);
  if (!serviceRoleKey) throw new Error('The local service-role key is required.');
  const supabase = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  const { data, error: accountError } = await supabase.auth.admin.getUserById(administratorId);
  if (accountError) throw new Error('The local demo admin account could not be read.');
  const administrator = data?.user;
  if (administrator?.email !== 'admin@example.com' || administrator.app_metadata?.role !== 'admin'
    || administrator.app_metadata?.authenticated !== true) {
    throw new Error('The demo organization link requires the approved admin@example.com account.');
  }
  const { data: organization, error: organizationError } = await supabase.from('organizations')
    .select('id, name').eq('name', DEMO_ORGANIZATION).maybeSingle();
  if (organizationError || !organization) {
    throw new Error('The Riverlot demo organization is missing. Apply the local PoC migrations first.');
  }
  const { error: linkError } = await supabase.from('organization_admins').upsert({
    organization_id: organization.id, user_id: administrator.id, added_by: administrator.id,
  }, { onConflict: 'organization_id,user_id', ignoreDuplicates: true });
  if (linkError) throw new Error('The local demo organization link could not be saved.');
  return organization;
}

module.exports = { requireLocalSupabaseUrl, seedLocalOrganizationAdmin };
