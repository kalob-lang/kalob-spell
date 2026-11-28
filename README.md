# kalob-spell

Kalob spellchecker, morphological validator, Fuse-powered autocomplete, and CodeMirror helpers for `machka`, `chwktela`, and Node.js.

## Exports

- **Lexicon (`kalob-spell` / `kalob-spell/lexicon`)**
  - `lexiconData`, `commonSuffixes`, `amData`
- **Spellchecking & Morphology (`kalob-spell`)**
  - `checkSpelling(word, customWords?)`
  - `lintKalobText(text, options?)` / `findSpellingErrors(text, options?)`
  - `directionalConnectives`, `letterNames`, `generatedNumbers`, `compoundRegex`, `numRegex`, `nounRegex`, `baseTeenRegex`
  - `loadStoredCompoundWords(storageKey?)`, `normalizeCustomWords(customWords?)`
- **Engine, Autocomplete & Custom Memory (`kalob-spell`)**
  - `createKalobSpell(options?)` / `new KalobSpell(options?)`
    - Supports `customWords` / `compoundWords` (array, getter, or automatic `localStorage.getItem('compoundWords')` fallback when `storageKey !== false`)
    - Supports `memories` / `getMemories` (`!`, `!1`, `!2`, ... custom memory lookup)
    - Methods: `check(word)`, `lint(text)`, `completeAt(text, pos, opts)`, `complete(text, pos, opts)`, `search(query, opts)`, `suggestCorrections(word, opts)`, `setMemories`, `setMemory`, `addCustomWord`, `removeCustomWord`
- **CodeMirror 6 Adapters (`kalob-spell` / `kalob-spell/codemirror`)**
  - `createSpellLintSource(spellOrOptions?, options?)`
  - `createSpellLinter(linterFn, spellOrOptions?, options?)`
  - `createCodeMirrorAutocomplete(spellOrOptions?, options?)`
  - `createCodeMirrorAutocompleteOverrides(spellOrOptions?, options?)`
