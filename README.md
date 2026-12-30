# SimpleWidget Design Tokens

The single source of truth for the SimpleWidget design system, shared by the
**Vue 3**, **Vue 2**, **React** and **Flutter** packages.

## How it works

`tokens.json` is the only file you edit. Everything else is generated:

```
tokens.json  ──build-tokens.mjs──▶  tokens.ts     TypeScript constants
                                 ▶  tokens.scss   SCSS variables + type maps
                                 ▶  tokens.css    CSS custom properties
                                 ▶  tokens.dart   Dart constants
```

Never edit a generated file by hand — the next build overwrites it.

## Commands

```bash
npm run build            # regenerate the four derived files
npm run check            # fail if the derived files are out of date
npm run validate         # validate structure, staleness, and framework drift
npm run validate:strict  # same, but treat drift warnings as errors
```

`npm run validate` is what CI runs. It reports three classes of problem:

| Level | Meaning |
| --- | --- |
| ERROR | `tokens.json` is malformed, or a derived file is stale |
| WARN | a framework theme still derives colours instead of consuming tokens |

The warnings are expected until the framework packages adopt the token values;
run with `--strict` once they do.

## What is in here

### Colours

Six semantic types — `default`, `primary`, `success`, `warning`, `danger`, `info` —
each with a base colour and four state variants:

| Group | Purpose |
| --- | --- |
| `colors.<type>` | the solid background colour |
| `colors.light.<type>` | the tinted / hover-inactive background |
| `colors.text.<type>` | text colour on the solid background |
| `colors.text.light.<type>` | text colour on the tinted background |
| `colors.hover.<type>` | background on hover |
| `colors.active.<type>` | background while pressed |

### Sizes

| Name | Height | Font size |
| --- | --- | --- |
| `large` | 40px | 15px |
| `middle` | 35px | 14px |
| `small` | 30px | 13px |
| `mini` | 25px | 12px |

> The size name is **`middle`**, not `medium`.

`borderRadius` is `2px`.

## Consuming the tokens

### Vue / React — CSS variables

```ts
import 'simplewidget-design-tokens/tokens.css';
```

```css
.my-button {
  background: var(--sw-primary);
  color: var(--sw-text-primary);
  border-radius: var(--sw-border-radius);
}
```

### Vue / React — SCSS

```scss
@use 'simplewidget-design-tokens/tokens.scss' as tokens;

.my-button {
  background: tokens.$sw-primary;
  color: tokens.$sw-text-primary;
  border-radius: tokens.$sw-border-radius;
}
```

The generated SCSS also exposes `$sw-color-types` and `$sw-size-types` maps, so a
component can iterate over every type instead of hard-coding six blocks:

```scss
@each $type, $values in $sw-color-types {
  .sw-thing--#{$type} {
    background: map-get($values, default);
    color: map-get($values, text);

    &:hover { background: map-get($values, hover); }
    &:active { background: map-get($values, active); }
  }
}
```

### TypeScript

```ts
import { colors, sizes, fontSizes, borderRadius } from 'simplewidget-design-tokens';
```

### Flutter

```dart
import 'package:simple_widget/simple_widget.dart';

Container(
  color: SimpleWidgetTokens.primary,
  child: Text('Hi', style: TextStyle(color: SimpleWidgetTokens.textPrimary)),
);
```

## Changing a token

1. Edit `tokens.json`
2. Run `npm run build`
3. Run `npm run validate`
4. Commit `tokens.json` **and** the regenerated files together

## License

MIT
