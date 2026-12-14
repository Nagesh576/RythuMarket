import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../../../..');

test('all 33 Telangana districts are defined in shared package and SQL migration', () => {
  const districtsTs = fs.readFileSync(
    path.join(root, 'packages/shared/src/districts.ts'),
    'utf8'
  );
  const codeMatches = districtsTs.match(/code:\s*'TS-[A-Z]{3}'/g) ?? [];
  assert.equal(codeMatches.length, 33, 'Expected exactly 33 Telangana districts in districts.ts');

  const seedSql = fs.readFileSync(
    path.join(root, 'supabase/migrations/0004_seed_telangana_and_categories.sql'),
    'utf8'
  );
  const sqlMatches = seedSql.match(/\('TS-[A-Z]{3}'/g) ?? [];
  assert.equal(sqlMatches.length, 33, 'Expected exactly 33 Telangana districts in SQL seed migration');
});

test('all 15 default agricultural categories are defined', () => {
  const categoriesTs = fs.readFileSync(
    path.join(root, 'packages/shared/src/categories.ts'),
    'utf8'
  );
  const sortMatches = categoriesTs.match(/sort_order:\s*\d+/g) ?? [];
  assert.equal(sortMatches.length, 15, 'Expected 15 default product categories');
});

test('RLS is enabled across application tables and verification documents bucket is private', () => {
  const rlsSql = fs.readFileSync(
    path.join(root, 'supabase/migrations/0002_functions_and_rls.sql'),
    'utf8'
  );
  assert.match(rlsSql, /ENABLE ROW LEVEL SECURITY/, 'RLS must be enabled');
  assert.match(rlsSql, /guard_farmer_verification_fields/, 'Farmer verification guard trigger must exist');
  assert.match(rlsSql, /create_checkout_order/, 'Server-side checkout RPC must exist');

  const storageSql = fs.readFileSync(
    path.join(root, 'supabase/migrations/0003_storage_buckets.sql'),
    'utf8'
  );
  assert.match(
    storageSql,
    /'verification-documents',\s*'verification-documents',\s*FALSE/,
    'verification-documents bucket MUST be private'
  );
  assert.match(
    storageSql,
    /'invoices',\s*'invoices',\s*FALSE/,
    'invoices bucket MUST be private'
  );
});

test('public registration validation forbids admin role', () => {
  const validationTs = fs.readFileSync(
    path.join(root, 'packages/validation/src/index.ts'),
    'utf8'
  );
  assert.match(
    validationTs,
    /publicRegistrationRoleSchema\s*=\s*z\.enum\(\['farmer',\s*'buyer',\s*'delivery_partner'\]\)/,
    'Public registration must only allow farmer, buyer, delivery_partner'
  );
});
