#!/usr/bin/env node
/**
 * Validates the design-token pipeline.
 *
 * FATAL  - the generated token files are stale, or tokens.json is malformed.
 *          These break the build or silently ship wrong values.
 * WARN   - a framework theme still derives colours instead of consuming the
 *          tokens. Phase 2 removes the derivation; until then this is a
 *          heads-up, not a failure.
 *
 * Usage:
 *   node scripts/validate-tokens.mjs            # report
 *   node scripts/validate-tokens.mjs --strict   # treat warnings as errors (CI)
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const workspace = resolve(repo, '..');

const strict = process.argv.includes('--strict');
let errors = 0;
let warnings = 0;

const fatal = (msg) => {
  console.error(`  ERROR  ${msg}`);
  errors++;
};
const warn = (msg) => {
  console.warn(`  WARN   ${msg}`);
  warnings++;
};

/* ------------------------------------------------------------------ *
 * 1. tokens.json must be well formed
 * ------------------------------------------------------------------ */
console.log('tokens.json');
const tokensPath = resolve(repo, 'tokens.json');
let tokens;
try {
  tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));
} catch (err) {
  fatal(`tokens.json is not valid JSON: ${err.message}`);
  process.exit(1);
}

const COLOR_TYPES = ['default', 'primary', 'success', 'warning', 'danger', 'info'];
const SIZE_TYPES = ['large', 'middle', 'small', 'mini'];

for (const group of ['light', 'hover', 'active']) {
  for (const t of COLOR_TYPES) {
    if (!tokens.colors?.[group]?.[t]) fatal(`colors.${group}.${t} is missing`);
  }
}
for (const t of COLOR_TYPES) {
  if (!tokens.colors?.[t]) fatal(`colors.${t} is missing`);
  if (!tokens.colors?.text?.[t]) fatal(`colors.text.${t} is missing`);
  if (!tokens.colors?.text?.light?.[t]) fatal(`colors.text.light.${t} is missing`);
}
for (const t of SIZE_TYPES) {
  if (!tokens.sizes?.[t]) fatal(`sizes.${t} is missing`);
  if (!tokens.fontSizes?.[t]) fatal(`fontSizes.${t} is missing`);
}
if (!tokens.borderRadius) fatal('borderRadius is missing');

if (errors === 0) console.log('  ok     structure');

/* ------------------------------------------------------------------ *
 * 2. the generated files must be up to date
 * ------------------------------------------------------------------ */
console.log('\ngenerated files');
try {
  execFileSync('node', [resolve(here, 'build-tokens.mjs'), '--check'], {
    stdio: 'pipe',
    encoding: 'utf8',
  });
  console.log('  ok     tokens.{ts,scss,css,dart} are current');
} catch (err) {
  const out = `${err.stdout || ''}${err.stderr || ''}`;
  for (const line of out.split('\n').filter((l) => l.includes('STALE'))) {
    fatal(`stale: ${line.replace(/.*STALE\s+/, '').trim()}`);
  }
  if (errors === 0) fatal('generated token files are out of date');
}

/* ------------------------------------------------------------------ *
 * 3. framework themes should consume the tokens, not re-derive them
 * ------------------------------------------------------------------ */
console.log('\nframework themes');

const THEMES = [
  { label: 'vue3', dir: resolve(workspace, 'SimpleWidget_for_vue3/packages/theme') },
  { label: 'vue2', dir: resolve(workspace, 'SimpleWidget_for_vue2/theme') },
  { label: 'react', dir: resolve(workspace, 'SimpleWidget_for_React/src/theme') },
];

// The token values the themes must end up using.
// Hex colours are normalised so #333 and #333333 compare equal.
const normaliseHex = (v) => {
  const h = v.toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(h)) {
    return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  }
  return h;
};

const tokenValues = new Set(
  [
    ...COLOR_TYPES.map((t) => tokens.colors[t]),
    ...COLOR_TYPES.map((t) => tokens.colors.light[t]),
    ...COLOR_TYPES.map((t) => tokens.colors.text[t]),
    ...COLOR_TYPES.map((t) => tokens.colors.text.light[t]),
    ...COLOR_TYPES.map((t) => tokens.colors.hover[t]),
    ...COLOR_TYPES.map((t) => tokens.colors.active[t]),
  ].map(normaliseHex),
);

for (const { label, dir } of THEMES) {
  if (!existsSync(dir)) {
    console.log(`  skip   ${label} (${dir} not found)`);
    continue;
  }

  const varColor = resolve(dir, 'common/var-color.scss');
  if (!existsSync(varColor)) {
    warn(`${label}: no common/var-color.scss — cannot verify token usage`);
    continue;
  }

  const src = readFileSync(varColor, 'utf8');
  let clean = true;

  // lightening/darkening a colour produces a value that is not in the token
  // set, so any derivation is a source of drift. This catches the legacy
  // lighten()/darken() as well as the modern color.adjust()/color.scale().
  const derivations = [
    ...src.matchAll(/(?:lighten|darken)\(\s*\$[a-zA-Z]+/g),
    ...src.matchAll(/color\.(?:adjust|scale)\(\s*\$[a-zA-Z]+[^)]*\)/g),
  ];
  if (derivations.length) {
    clean = false;
    warn(
      `${label}: common/var-color.scss derives ${derivations.length} colour(s) from a base colour — ` +
        'these do not match tokens.json (phase 2 replaces them with token values)',
    );
  }

  // hardcoded hex colours that are not token values
  const hexes = [...src.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => normaliseHex(m[0]));
  const foreign = [...new Set(hexes.filter((h) => !tokenValues.has(h)))];
  if (foreign.length) {
    clean = false;
    warn(`${label}: common/var-color.scss contains ${foreign.length} hex value(s) outside the token set: ${foreign.join(', ')}`);
  }

  if (clean) {
    console.log(`  ok     ${label} consumes the token values`);
  }
}

/* ------------------------------------------------------------------ *
 * summary
 * ------------------------------------------------------------------ */
console.log('');
if (errors) {
  console.error(`${errors} error(s), ${warnings} warning(s)`);
  process.exit(1);
}
if (warnings && strict) {
  console.error(`${warnings} warning(s) treated as errors (--strict)`);
  process.exit(1);
}
console.log(`No errors. ${warnings} warning(s).`);
