#!/usr/bin/env node
/**
 * Generates the derived design-token files from design-tokens/tokens.json.
 *
 *   design-tokens/tokens.json   <- single source of truth (edit this)
 *   design-tokens/tokens.ts     <- generated
 *   design-tokens/tokens.scss   <- generated
 *   design-tokens/tokens.css    <- generated
 *   design-tokens/tokens.dart   <- generated
 *
 * Usage: node scripts/build-tokens.mjs [--check]
 *   --check  verify the generated files are up to date, without writing (exit 1 if stale)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tokensPath = resolve(root, 'tokens.json');

const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));
const { colors, sizes, fontSizes, borderRadius } = tokens;

const COLOR_TYPES = ['default', 'primary', 'success', 'warning', 'danger', 'info'];
const SIZE_TYPES = ['large', 'middle', 'small', 'mini'];

const BANNER = 'Generated from design-tokens/tokens.json by scripts/build-tokens.mjs — DO NOT EDIT BY HAND.';

/* ------------------------------------------------------------------ *
 * naming helpers
 * ------------------------------------------------------------------ */
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const pascal = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------------ *
 * tokens.ts
 * ------------------------------------------------------------------ */
function buildTs() {
  const c = colors;
  // nested groups (light / text / hover / active) are emitted separately
  const block = (obj, indent = '  ') =>
    Object.entries(obj)
      .filter(([, v]) => typeof v !== 'object')
      .map(([k, v]) => `${indent}${k}: '${v}',`)
      .join('\n');

  return `/*
 * ${BANNER}
 */

export const colors = {
${block(c, '  ')}
  light: {
${block(c.light, '    ')}
  },
  text: {
${block(c.text, '    ')}
    light: {
${block(c.text.light, '      ')}
    },
  },
  hover: {
${block(c.hover, '    ')}
  },
  active: {
${block(c.active, '    ')}
  },
} as const;

export const sizes = {
${block(sizes)}
} as const;

export const borderRadius = '${borderRadius}';

export const fontSizes = {
${block(fontSizes)}
} as const;

export type ColorType = keyof typeof colors;
export type SizeType = keyof typeof sizes;
`;
}

/* ------------------------------------------------------------------ *
 * tokens.scss
 * ------------------------------------------------------------------ */
function buildScss() {
  const lines = [];
  const push = (name, value) => lines.push(`$${name}: ${value};`);

  push('sw-default', colors.default);
  push('sw-primary', colors.primary);
  push('sw-success', colors.success);
  push('sw-warning', colors.warning);
  push('sw-danger', colors.danger);
  push('sw-info', colors.info);

  lines.push('');
  for (const t of COLOR_TYPES) push(`sw-light-${t}`, colors.light[t]);

  lines.push('');
  for (const t of COLOR_TYPES) push(`sw-text-${t}`, colors.text[t]);

  lines.push('');
  for (const t of COLOR_TYPES) push(`sw-text-light-${t}`, colors.text.light[t]);

  lines.push('');
  for (const t of COLOR_TYPES) push(`sw-hover-${t}`, colors.hover[t]);

  lines.push('');
  for (const t of COLOR_TYPES) push(`sw-active-${t}`, colors.active[t]);

  lines.push('');
  for (const t of SIZE_TYPES) push(`sw-size-${t}`, sizes[t]);

  lines.push('');
  push('sw-border-radius', borderRadius);

  lines.push('');
  for (const t of SIZE_TYPES) push(`sw-font-size-${t}`, fontSizes[t]);

  lines.push('');
  lines.push('// Color types list (for loops)');
  lines.push('$sw-color-types: (');
  COLOR_TYPES.forEach((t, i) => {
    lines.push(`  '${t}': (`);
    lines.push(`    default: $sw-${t},`);
    lines.push(`    light: $sw-light-${t},`);
    lines.push(`    text: $sw-text-${t},`);
    lines.push(`    text-light: $sw-text-light-${t},`);
    lines.push(`    hover: $sw-hover-${t},`);
    lines.push(`    active: $sw-active-${t}`);
    lines.push(`  )${i === COLOR_TYPES.length - 1 ? '' : ','}`);
  });
  lines.push(');');

  lines.push('');
  lines.push('// Size types list');
  lines.push('$sw-size-types: (');
  SIZE_TYPES.forEach((t, i) => {
    lines.push(`  '${t}': $sw-size-${t}${i === SIZE_TYPES.length - 1 ? '' : ','}`);
  });
  lines.push(');');

  return `// SimpleWidget Design Tokens (SCSS)\n// ${BANNER}\n\n${lines.join('\n')}\n`;
}

/* ------------------------------------------------------------------ *
 * tokens.css
 * ------------------------------------------------------------------ */
function buildCss() {
  const decls = [];
  const push = (name, value) => decls.push(`  --sw-${name}: ${value};`);

  for (const t of COLOR_TYPES) push(t, colors[t]);
  decls.push('');
  for (const t of COLOR_TYPES) push(`light-${t}`, colors.light[t]);
  decls.push('');
  for (const t of COLOR_TYPES) push(`text-${t}`, colors.text[t]);
  decls.push('');
  for (const t of COLOR_TYPES) push(`text-light-${t}`, colors.text.light[t]);
  decls.push('');
  for (const t of COLOR_TYPES) push(`hover-${t}`, colors.hover[t]);
  decls.push('');
  for (const t of COLOR_TYPES) push(`active-${t}`, colors.active[t]);
  decls.push('');
  for (const t of SIZE_TYPES) push(`size-${t}`, sizes[t]);
  decls.push('');
  push('border-radius', borderRadius);
  decls.push('');
  for (const t of SIZE_TYPES) push(`font-size-${t}`, fontSizes[t]);

  return `/* SimpleWidget Design Tokens (CSS Variables)\n * ${BANNER}\n */\n\n:root {\n${decls.join('\n')}\n}\n`;
}

/* ------------------------------------------------------------------ *
 * tokens.dart
 * ------------------------------------------------------------------ */
function buildDart() {
  const L = [];
  // `default` is a Dart reserved word, so the identifier gets a suffix.
  const dartName = (name) => (name === 'default' ? 'defaultColor' : name);
  // const contexts require a const constructor, so emit literals directly.
  const dartColor = (hex) => {
    const v = hex.replace('#', '').toUpperCase();
    return `Color(0xFF${v})`;
  };

  L.push(`// SimpleWidget Design Tokens (Dart)`);
  L.push(`// ${BANNER}`);
  L.push('');
  L.push(`import 'package:flutter/material.dart';`);
  L.push('');
  L.push('class SimpleWidgetTokens {');
  L.push('  // Colors');
  for (const t of COLOR_TYPES) {
    L.push(`  static const Color ${dartName(t)} = ${dartColor(colors[t])};`);
  }
  L.push('');
  L.push('  // Light colors');
  for (const t of COLOR_TYPES) {
    L.push(`  static const Color light${pascal(t)} = ${dartColor(colors.light[t])};`);
  }
  L.push('');
  L.push('  // Text colors');
  for (const t of COLOR_TYPES) {
    L.push(`  static const Color text${pascal(t)} = ${dartColor(colors.text[t])};`);
  }
  L.push('');
  L.push('  // Light text colors');
  for (const t of COLOR_TYPES) {
    L.push(`  static const Color textLight${pascal(t)} = ${dartColor(colors.text.light[t])};`);
  }
  L.push('');
  L.push('  // Hover colors');
  for (const t of COLOR_TYPES) {
    L.push(`  static const Color hover${pascal(t)} = ${dartColor(colors.hover[t])};`);
  }
  L.push('');
  L.push('  // Active colors');
  for (const t of COLOR_TYPES) {
    L.push(`  static const Color active${pascal(t)} = ${dartColor(colors.active[t])};`);
  }
  L.push('');
  L.push('  // Sizes');
  for (const t of SIZE_TYPES) {
    L.push(`  static const double size${pascal(t)} = ${parseFloat(sizes[t])};`);
  }
  L.push('');
  L.push('  // Border radius');
  L.push(`  static const double borderRadius = ${parseFloat(borderRadius)};`);
  L.push('');
  L.push('  // Font sizes');
  for (const t of SIZE_TYPES) {
    L.push(`  static const double fontSize${pascal(t)} = ${parseFloat(fontSizes[t])};`);
  }
  L.push('');
  L.push('  static Color getColorByType(String type) {');
  L.push('    switch (type) {');
  for (const t of COLOR_TYPES) {
    if (t === 'default') continue;
    L.push(`      case '${t}':`);
    L.push(`        return ${t};`);
  }
  L.push('      default:');
  L.push('        return defaultColor;');
  L.push('    }');
  L.push('  }');
  L.push('');
  L.push('  static Color getLightColorByType(String type) {');
  L.push('    switch (type) {');
  for (const t of COLOR_TYPES) {
    if (t === 'default') continue;
    L.push(`      case '${t}':`);
    L.push(`        return light${pascal(t)};`);
  }
  L.push('      default:');
  L.push('        return lightDefault;');
  L.push('    }');
  L.push('  }');
  L.push('');
  L.push('  /// Returns the control height for a size name.');
  L.push('  static double getSizeByName(String name) {');
  L.push('    switch (name) {');
  for (const t of SIZE_TYPES) {
    if (t === 'middle') continue;
    L.push(`      case '${t}':`);
    L.push(`        return size${pascal(t)};`);
  }
  L.push('      default:');
  L.push('        return sizeMiddle;');
  L.push('    }');
  L.push('  }');
  L.push('');
  L.push('  /// Returns the font size for a size name.');
  L.push('  static double getFontSizeByName(String name) {');
  L.push('    switch (name) {');
  for (const t of SIZE_TYPES) {
    if (t === 'middle') continue;
    L.push(`      case '${t}':`);
    L.push(`        return fontSize${pascal(t)};`);
  }
  L.push('      default:');
  L.push('        return fontSizeMiddle;');
  L.push('    }');
  L.push('  }');
  L.push('}');
  L.push('');

  return L.join('\n');
}

/* ------------------------------------------------------------------ *
 * main
 * ------------------------------------------------------------------ */
const outputs = [
  ['tokens.ts', buildTs()],
  ['tokens.scss', buildScss()],
  ['tokens.css', buildCss()],
  ['tokens.dart', buildDart()],
];

const check = process.argv.includes('--check');
let stale = 0;

for (const [rel, content] of outputs) {
  const target = resolve(root, rel);
  const current = (() => {
    try {
      return readFileSync(target, 'utf8');
    } catch {
      return null;
    }
  })();

  if (current === content) {
    console.log(`  ok       ${rel}`);
    continue;
  }

  if (check) {
    console.log(`  STALE    ${rel}`);
    stale++;
  } else {
    writeFileSync(target, content, 'utf8');
    console.log(`  written  ${rel}`);
  }
}

if (check) {
  if (stale > 0) {
    console.error(
      `\n${stale} token file(s) are out of date. Run \`npm run tokens:build\` and commit the result.`,
    );
    process.exit(1);
  }
  console.log('\nAll token files are up to date.');
} else {
  console.log('\nToken files generated.');
}
