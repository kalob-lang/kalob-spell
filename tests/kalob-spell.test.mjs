import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import {
  lexiconData,
  commonSuffixes,
  amData,
  directionalConnectives,
  letterNames,
  generatedNumbers,
  compoundRegex,
  checkSpelling,
  lintKalobText,
  findSpellingErrors,
  buildUnifiedLexicon,
  createKalobSpell,
  createSpellLintSource,
  createSpellLinter,
  createCodeMirrorAutocomplete,
  createCodeMirrorAutocompleteOverrides,
  KalobSpell,
} from '../dist/esm/index.js';

const require = createRequire(import.meta.url);
const cjs = require('../dist/cjs/index.js');

test('exports lexicon data and supports both ESM and CJS', () => {
  assert.ok(Array.isArray(lexiconData) && lexiconData.length > 1000);
  assert.ok(Array.isArray(commonSuffixes) && commonSuffixes.length > 20);
  assert.ok(Array.isArray(amData.attributive) && Array.isArray(amData.modificative));
  assert.equal(directionalConnectives.length, 32);
  assert.equal(letterNames.size, 35);
  assert.ok(generatedNumbers.length > 50);

  assert.equal(cjs.lexiconData.length, lexiconData.length);
  assert.equal(typeof cjs.createKalobSpell, 'function');
  assert.equal(typeof cjs.lintKalobText, 'function');
});

test('spellchecking validates roots, letter names, compounds, numbers, and capitalized words', () => {
  assert.equal(checkSpelling('me'), true);
  assert.equal(checkSpelling('ibi'), true);
  assert.equal(checkSpelling('ojho'), true);
  assert.equal(checkSpelling('bhx'), true);
  assert.equal(checkSpelling('cephwn'), true);
  assert.equal(checkSpelling('tvbhen'), true);
  assert.equal(checkSpelling('threzwnd'), true);
  assert.equal(checkSpelling('notakalobword'), false);

  const noun = lexiconData.find((e) => e.cat === 'Noun/Number' && e.pos !== 'Numeral');
  assert.ok(noun, 'expected a strict noun root in lexiconData');
  const compound = `${noun.word}u${noun.word}`;
  assert.equal(compoundRegex.test(compound), true);
  assert.equal(checkSpelling(compound), true);

  const diagnostics = lintKalobText('Me notakalobword, Jake notakalobword.');
  assert.equal(diagnostics.length, 2);
  assert.deepEqual(
    diagnostics.map((d) => ({ word: d.word, from: d.from, to: d.to, severity: d.severity })),
    [
      { word: 'notakalobword', from: 3, to: 16, severity: 'warning' },
      { word: 'notakalobword', from: 23, to: 36, severity: 'warning' },
    ]
  );
  assert.deepEqual(findSpellingErrors('Me notakalobword'), [
    {
      from: 3,
      to: 16,
      word: 'notakalobword',
      severity: 'warning',
      message: 'Unrecognized Kalob word or invalid compound',
    },
  ]);

  assert.deepEqual(lintKalobText('notakalobword', { enabled: false }), []);
});

test('nouns support numerical suffixes with optional prefixes, endings, and compounds', () => {
  assert.equal(checkSpelling('iprojhidh'), true);
  assert.equal(checkSpelling('ipozdidh'), true);
  assert.deepEqual(lintKalobText('iprojhidh tag'), []);
  assert.deepEqual(lintKalobText('ipozdidh ren'), []);

  for (const suffix of ['am', 'idh', 'oz', 'om', 'erl', 'old']) {
    assert.equal(checkSpelling(`projh${suffix}`), true, `expected projh${suffix} to be valid`);
    assert.equal(checkSpelling(`ipozd${suffix}`), true, `expected ipozd${suffix} to be valid`);
  }

  assert.equal(checkSpelling('iprojhidhu'), true);
  assert.equal(checkSpelling('iprojhidhij'), true);
  assert.equal(checkSpelling('ipozdidhezh'), true);
  assert.equal(checkSpelling('projhidho'), true);
  assert.equal(checkSpelling('taguprojhidh'), true);
  assert.equal(checkSpelling('iprojhidhutag'), true);
  assert.equal(checkSpelling('projhambidh'), true);
  assert.equal(checkSpelling('iprojhidhxyz'), false);
});

test('custom compound words / ignored words work via constructor, methods, getter, and localStorage', () => {
  const spell = createKalobSpell({
    customWords: [{ word: 'mycustomword', eng: 'test compound', cat: 'Compound', pos: 'Noun' }],
  });
  assert.equal(spell.check('mycustomword'), true);
  assert.equal(spell.lint('mycustomword').length, 0);

  const completeCustom = spell.complete('mycustomw');
  assert.ok(completeCustom);
  assert.ok(completeCustom.options.some((o) => o.label === 'mycustomword'));

  spell.addCustomWord('ignoredtoken');
  assert.equal(spell.check('ignoredtoken'), true);
  assert.equal(spell.lint('ignoredtoken').length, 0);

  spell.removeCustomWord('ignoredtoken');
  assert.equal(spell.check('ignoredtoken'), false);

  let dynamicList = ['alphafoo'];
  const dynamicSpell = new KalobSpell({
    customWords: () => dynamicList,
  });
  assert.equal(dynamicSpell.check('alphafoo'), true);
  dynamicList = ['betabar'];
  assert.equal(dynamicSpell.check('alphafoo'), false);
  assert.equal(dynamicSpell.check('betabar'), true);

  // Mock browser localStorage behavior
  const originalLocalStorage = globalThis.localStorage;
  try {
    const store = new Map([
      [
        'compoundWords',
        JSON.stringify([{ word: 'storedcompound', eng: 'stored', cat: 'Compound', pos: 'Noun' }]),
      ],
    ]);
    globalThis.localStorage = {
      getItem: (k) => store.get(k) ?? null,
    };

    const storageSpell = createKalobSpell();
    assert.equal(storageSpell.check('storedcompound'), true);
    assert.equal(storageSpell.lint('storedcompound unknownxyz').length, 1);

    // Update localStorage dynamically without recreating engine
    store.set(
      'compoundWords',
      JSON.stringify([
        { word: 'storedcompound', eng: 'stored', cat: 'Compound', pos: 'Noun' },
        { word: 'freshcompound', eng: 'fresh', cat: 'Compound', pos: 'Noun' },
      ])
    );
    assert.equal(storageSpell.check('freshcompound'), true);
    const ac = storageSpell.complete('freshcomp');
    assert.ok(ac && ac.options.some((o) => o.label === 'freshcompound'));
  } finally {
    if (originalLocalStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = originalLocalStorage;
    }
  }
});

test('custom memories (! and !N) work via live getter and instance methods', () => {
  let memories = {
    1: { source: 'sun', target: 'sol' },
    2: { source: 'moon', target: 'lun' },
  };
  const spell = createKalobSpell({
    storageKey: false,
    getMemories: () => memories,
  });

  const listAll = spell.completeAt('hello !', 7);
  assert.ok(listAll);
  assert.equal(listAll.from, 6);
  assert.equal(listAll.options.length, 2);
  assert.deepEqual(listAll.options[0], {
    label: '!1',
    type: 'Memory',
    detail: 'sol',
    apply: 'sol',
    info: 'sun',
    from: 6,
    to: 7,
  });

  // stripPrefix=true must not duplicate memory options
  assert.equal(spell.completeAt('hello !', 7, { stripPrefix: true }), null);

  const single = spell.completeAt('hello !2', 8);
  assert.ok(single);
  assert.equal(single.from, 6);
  assert.deepEqual(single.options, [
    {
      label: '!2',
      type: 'Memory',
      detail: 'lun',
      apply: 'lun',
      info: 'moon',
      from: 6,
      to: 8,
    },
  ]);

  // Live update of memories ref
  memories = { 3: { source: 'star', target: 'astr' } };
  const updated = spell.complete('!3');
  assert.ok(updated);
  assert.equal(updated.options[0].apply, 'astr');

  // Instance-managed memories
  const statefulSpell = createKalobSpell({ storageKey: false });
  statefulSpell.setMemory(5, { source: 'water', target: 'aq' });
  const statefulResult = statefulSpell.complete('!5');
  assert.ok(statefulResult);
  assert.equal(statefulResult.options[0].apply, 'aq');
});

test('Fuse autocomplete handles roots, vowel prefixes, compounds, and suffix filtering', () => {
  const spell = createKalobSpell({ storageKey: false });
  const noun = lexiconData.find((e) => e.cat === 'Noun/Number' && e.pos !== 'Numeral');
  assert.ok(noun);

  // Direct word search
  const direct = spell.completeAt(noun.word.slice(0, Math.max(2, noun.word.length - 1)));
  assert.ok(direct);
  assert.ok(direct.options.some((o) => o.label === noun.word));

  // Vowel prefix stripping
  const prefixedInput = `a${noun.word}`;
  const stripped = spell.completeAt(prefixedInput, prefixedInput.length, { stripPrefix: true });
  assert.ok(stripped);
  assert.equal(stripped.from, 1);

  // Suffix after noun root
  const withSuffix = spell.completeAt(`${noun.word}al`);
  assert.ok(withSuffix);
  assert.equal(withSuffix.from, noun.word.length);
  assert.ok(withSuffix.options.some((o) => o.label === 'ald'));
  assert.ok(
    withSuffix.options.every((o) =>
      ['Suffix', 'Number Suffix', 'Shared Suffix', 'Primary Ending'].includes(o.cat ?? '')
    )
  );

  // Numerical suffix after noun root (direct, prefixed, and in compound)
  const nounOrdinal = spell.completeAt('projhi');
  assert.ok(nounOrdinal);
  assert.equal(nounOrdinal.from, 5);
  assert.ok(nounOrdinal.options.some((o) => o.label === 'idh' && o.cat === 'Number Suffix'));

  const prefixedOrdinal = spell.complete('iprojhi');
  assert.ok(prefixedOrdinal);
  assert.equal(prefixedOrdinal.from, 6);
  assert.ok(prefixedOrdinal.options.some((o) => o.label === 'idh' && o.cat === 'Number Suffix'));

  const compoundOrdinal = spell.completeAt('tagupozdi');
  assert.ok(compoundOrdinal);
  assert.equal(compoundOrdinal.from, 8);
  assert.ok(compoundOrdinal.options.some((o) => o.label === 'idh' && o.cat === 'Number Suffix'));

  // Overlapping suffixes (in, ag, od) should use noun Suffix meaning without duplicating Number Suffix
  const nounIn = spell.completeAt('renin');
  assert.ok(nounIn);
  assert.equal(nounIn.options.filter((o) => o.label === 'in').length, 1);
  assert.equal(nounIn.options.find((o) => o.label === 'in')?.cat, 'Suffix');

  // Compound second noun after 'u'
  const secondNounPrefix = `${noun.word}u${noun.word.slice(0, 2)}`;
  const compoundStep = spell.completeAt(secondNounPrefix);
  assert.ok(compoundStep);
  assert.equal(compoundStep.from, noun.word.length + 1);
  assert.ok(compoundStep.options.every((o) => o.cat === 'Noun/Number'));

  // Number suffix & Base Number Suffix for teen/digit
  const numWithSuffix = spell.completeAt('phwni');
  assert.ok(numWithSuffix);
  assert.equal(numWithSuffix.from, 4);
  assert.ok(
    numWithSuffix.options.every((o) =>
      ['Number Suffix', 'Shared Suffix', 'Primary Ending', 'Base Number Suffix'].includes(
        o.cat ?? ''
      )
    )
  );
  const numIn = spell.completeAt('phwnin');
  assert.ok(numIn);
  assert.equal(numIn.options.find((o) => o.label === 'in')?.cat, 'Number Suffix');
});

test('suggestCorrections and search work for non-CodeMirror editors like chwktela', () => {
  const spell = createKalobSpell({ storageKey: false });
  const suggestions = spell.suggestCorrections('phab');
  assert.ok(suggestions.some((s) => s.item.word === 'phabh'));

  const unified = buildUnifiedLexicon();
  assert.ok(unified.length > lexiconData.length);

  const searchResults = spell.search('from above');
  assert.ok(searchResults.some((r) => r.item.word === 'ibi'));
});

test('CodeMirror adapters work without runtime @codemirror imports', () => {
  const spell = createKalobSpell({
    storageKey: false,
    memories: { 1: { source: 'hi', target: 'sal' } },
  });

  const lintSource = createSpellLintSource(spell);
  const fakeView = { state: { doc: { toString: () => 'me badwordxyz' } } };
  const diagnostics = lintSource(fakeView);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].from, 3);
  assert.equal(diagnostics[0].to, 13);

  let receivedSource = null;
  const fakeLinter = (fn) => {
    receivedSource = fn;
    return { extension: true };
  };
  const ext = createSpellLinter(fakeLinter, spell, { enabled: true });
  assert.deepEqual(ext, { extension: true });
  assert.equal(receivedSource(fakeView).length, 1);

  const [primarySource, prefixSource] = createCodeMirrorAutocompleteOverrides(spell);
  const memCompletion = primarySource({
    explicit: false,
    pos: 7,
    matchBefore: (re) => (re.source === '!\\d*' ? { from: 6, to: 7, text: '!' } : null),
  });
  assert.ok(memCompletion);
  assert.equal(memCompletion.from, 6);
  assert.equal(memCompletion.options[0].apply, 'sal');

  const noun = lexiconData.find((e) => e.cat === 'Noun/Number' && e.pos !== 'Numeral');
  const prefixed = `e${noun.word}`;
  const prefixCompletion = prefixSource({
    explicit: false,
    pos: 10 + prefixed.length,
    matchBefore: (re) =>
      re.source === "[A-Za-z']*"
        ? { from: 10, to: 10 + prefixed.length, text: prefixed }
        : null,
  });
  assert.ok(prefixCompletion);
  assert.equal(prefixCompletion.from, 11);

  const prefixedOrdinalCompletion = prefixSource({
    explicit: false,
    pos: 7,
    matchBefore: (re) =>
      re.source === "[A-Za-z']*"
        ? { from: 0, to: 7, text: 'iprojhi' }
        : null,
  });
  assert.ok(prefixedOrdinalCompletion);
  assert.equal(prefixedOrdinalCompletion.from, 6);
  assert.ok(prefixedOrdinalCompletion.options.some((o) => o.label === 'idh'));

  const directCompletion = createCodeMirrorAutocomplete(spell)({
    explicit: false,
    pos: noun.word.length,
    matchBefore: (re) =>
      re.source === "[A-Za-z']*"
        ? { from: 0, to: noun.word.length, text: noun.word }
        : null,
  });
  assert.ok(directCompletion);
  assert.equal(typeof directCompletion.options[0].info, 'function');

  const origDocument = globalThis.document;
  try {
    globalThis.document = {
      createElement: (tag) => ({ tagName: tag, innerHTML: '' }),
    };
    const infoNode = directCompletion.options[0].info();
    assert.ok(infoNode.innerHTML.includes('<strong>Type:</strong>'));
    assert.ok(infoNode.innerHTML.includes('<strong>POS:</strong>'));
  } finally {
    if (origDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = origDocument;
    }
  }
});
