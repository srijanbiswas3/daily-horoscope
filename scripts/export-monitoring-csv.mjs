#!/usr/bin/env node
/**
 * AstroDrop Monitoring -> Excel/CSV Exporter (zero dependencies)
 *
 * Exports `public.analytics_events` and `public.app_crashes` directly into
 * clean Excel-ready CSV files inside `docs/local/` (git-ignored):
 *   - docs/local/analytics_events.csv
 *   - docs/local/app_crashes.csv
 *   - docs/local/analytics_summary.csv
 *
 * Usage (PowerShell):
 *   $env:SUPABASE_URL="https://qdilwjajdlftisozbdpg.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="eyJ..."  # or sb_secret_...
 *   node scripts/export-monitoring-csv.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const supabaseUrl = (process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
if (!supabaseUrl || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

const headers = { apikey: serviceKey };
if (!serviceKey.startsWith('sb_secret_')) headers.Authorization = `Bearer ${serviceKey}`;

function csvCell(val) {
  const s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

function writeCsv(filePath, cols, rows) {
  const lines = [cols.join(',')];
  for (const r of rows) {
    lines.push(cols.map((c) => csvCell(r[c])).join(','));
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, '\uFEFF' + lines.join('\r\n'), 'utf8'); // BOM for clean Excel UTF-8
  console.log(`Saved ${filePath} (${rows.length} rows)`);
}

async function fetchAll(table, query) {
  const out = [];
  const limit = 1000;
  for (let offset = 0; offset < 50000; offset += limit) {
    const res = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/${table}?${query}&limit=${limit}&offset=${offset}`,
      { headers }
    );
    if (!res.ok) throw new Error(`${table} HTTP ${res.status}: ${await res.text()}`);
    const page = await res.json();
    out.push(...page);
    if (page.length < limit) break;
  }
  return out;
}

async function main() {
  const events = await fetchAll('analytics_events', 'select=id,created_at,platform,event,distinct_id,user_id,properties&order=created_at.desc');
  const crashes = await fetchAll('app_crashes', 'select=id,created_at,platform,app_version,screen,source,is_fatal,message,stack,distinct_id,user_id&order=created_at.desc');

  writeCsv('docs/local/analytics_events.csv', ['created_at', 'platform', 'event', 'screen', 'product', 'stage', 'currency', 'amount_minor', 'action', 'distinct_id', 'user_id', 'properties'], events.map((e) => ({
    ...e,
    screen: e.properties?.screen ?? '',
    product: e.properties?.product ?? '',
    stage: e.properties?.stage ?? '',
    currency: e.properties?.currency ?? '',
    amount_minor: e.properties?.amount_minor ?? '',
    action: e.properties?.action ?? '',
  })));

  writeCsv('docs/local/app_crashes.csv', ['created_at', 'platform', 'app_version', 'screen', 'source', 'is_fatal', 'message', 'stack', 'distinct_id', 'user_id'], crashes);

  const counts = new Map();
  for (const e of events) {
    const key = `${e.event}|${e.platform || 'unknown'}|${e.properties?.product || e.properties?.screen || ''}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const summaryRows = Array.from(counts.entries())
    .map(([k, total]) => {
      const [event, platform, detail] = k.split('|');
      return { event, platform, detail, total };
    })
    .sort((a, b) => b.total - a.total);
  writeCsv('docs/local/analytics_summary.csv', ['event', 'platform', 'detail', 'total'], summaryRows);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
