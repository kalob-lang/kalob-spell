import {
  commonSuffixes,
  KalobLexiconEntry,
  KalobSuffixEntry,
  lexiconData,
} from './lexicon.js';

export type CustomWordInput =
  | string
  | {
      word: string;
      eng?: string;
      cat?: string;
      pos?: string;
    };

export type CustomWordsSource =
  | readonly CustomWordInput[]
  | (() => readonly CustomWordInput[]);

export interface SpellDiagnostic {
  from: number;
  to: number;
  word: string;
  severity: 'warning';
  message: string;
}

export interface SpellCheckOptions {
  enabled?: boolean | (() => boolean);
  customWords?: CustomWordsSource;
  compoundWords?: CustomWordsSource;
  storageKey?: string | false;
  ignoreCapitalized?: boolean;
  message?: string;
}

export const DEFAULT_COMPOUND_WORDS_STORAGE_KEY = 'compoundWords';
export const DEFAULT_SPELL_ERROR_MESSAGE = 'Unrecognized Kalob word or invalid compound';

export const directionalConnectives: KalobLexiconEntry[] = [
  { word: 'ibi', eng: 'from above', cat: 'Connective', pos: 'Directional' },
  { word: 'ibo', eng: 'over / passing above', cat: 'Connective', pos: 'Directional' },
  { word: 'ojhi', eng: 'from under', cat: 'Connective', pos: 'Directional' },
  { word: 'ojho', eng: 'underneath / passing below', cat: 'Connective', pos: 'Directional' },
  { word: 'ozhi', eng: 'from beyond', cat: 'Connective', pos: 'Directional' },
  { word: 'ozho', eng: 'by beyond / passing beyond', cat: 'Connective', pos: 'Directional' },
  { word: 'ighi', eng: 'from this side', cat: 'Connective', pos: 'Directional' },
  { word: 'igho', eng: 'by this side / passing this side', cat: 'Connective', pos: 'Directional' },
  { word: 'ogi', eng: 'from behind', cat: 'Connective', pos: 'Directional' },
  { word: 'ogo', eng: 'by behind / passing behind', cat: 'Connective', pos: 'Directional' },
  { word: 'iji', eng: 'from in front / from before', cat: 'Connective', pos: 'Directional' },
  { word: 'ijo', eng: 'by the front / passing in front', cat: 'Connective', pos: 'Directional' },
  { word: 'odi', eng: 'from outside', cat: 'Connective', pos: 'Directional' },
  { word: 'odo', eng: 'by outside / passing outside', cat: 'Connective', pos: 'Directional' },
  { word: 'ini', eng: 'from inside / out of', cat: 'Connective', pos: 'Directional' },
  { word: 'ino', eng: 'through / by inside', cat: 'Connective', pos: 'Directional' },
  { word: 'obi', eng: 'from up / from on high', cat: 'Connective', pos: 'Directional' },
  { word: 'obo', eng: 'by up / via the top', cat: 'Connective', pos: 'Directional' },
  { word: 'ibhi', eng: 'from down / from below', cat: 'Connective', pos: 'Directional' },
  { word: 'ibho', eng: 'by down / via the bottom', cat: 'Connective', pos: 'Directional' },
  { word: 'ijhi', eng: 'from against', cat: 'Connective', pos: 'Directional' },
  { word: 'ijho', eng: 'by opposition / apart from / aside from', cat: 'Connective', pos: 'Directional' },
  { word: 'izi', eng: 'from around', cat: 'Connective', pos: 'Directional' },
  { word: 'izo', eng: 'by around / surrounding', cat: 'Connective', pos: 'Directional' },
  { word: 'oji', eng: 'from near', cat: 'Connective', pos: 'Directional' },
  { word: 'ojo', eng: 'by near / alongside', cat: 'Connective', pos: 'Directional' },
  { word: 'imi', eng: 'from such past date', cat: 'Connective', pos: 'Directional' },
  { word: 'imo', eng: 'by such future date', cat: 'Connective', pos: 'Directional' },
  { word: 'oni', eng: 'from since / from that instant', cat: 'Connective', pos: 'Directional' },
  { word: 'ono', eng: 'starting from / by since', cat: 'Connective', pos: 'Directional' },
  { word: 'ozi', eng: 'from after / subsequently / later', cat: 'Connective', pos: 'Directional' },
  { word: 'ozo', eng: 'much later / by after', cat: 'Connective', pos: 'Directional' },
];

export const primaryEndingDefinitions: KalobSuffixEntry[] = [
  { suffix: 'i', name: 'Eternal present', desc: 'Creates a verb in the eternal present tense.' },
  { suffix: 'o', name: 'Transitory present', desc: 'Creates a verb in the transitory present tense.' },
  { suffix: 'v', name: 'Habitual present', desc: 'Creates a verb in the habitual present tense.' },
  { suffix: 'e', name: 'Past', desc: 'Creates a verb in the past tense.' },
  { suffix: 'w', name: 'Conditional', desc: 'Creates a verb in the conditional tense.' },
  { suffix: 'a', name: 'Future', desc: 'Creates a verb in the future tense.' },
  { suffix: 'ij', name: 'Present Participle (Eternal)', desc: 'Creates a participle with the idea of eternal or general action.' },
  { suffix: 'vj', name: 'Present Participle (Habitual)', desc: 'Creates a participle with the idea of habitual action.' },
  { suffix: 'oj', name: 'Present Participle (Transitory)', desc: 'Creates a participle with the idea of transitory action.' },
  { suffix: 'ej', name: 'Qualifying Adjective (General)', desc: 'Creates a qualifying adjective with the idea of general or eternal quality.' },
  { suffix: 'aj', name: 'Qualifying Adjective (Duty)', desc: 'Creates a qualifying adjective with the idea of duty or obligation.' },
  { suffix: 'wj', name: 'Qualifying Adjective (Possibility)', desc: 'Creates a qualifying adjective with the idea of possibility or potential' },
  { suffix: 'izh', name: 'Gerundive Participle (Eternal)', desc: 'Creates a gerundive with the idea of eternal or general action' },
  { suffix: 'vzh', name: 'Gerundive Participle (Habitual)', desc: 'Creates a gerundive with the idea of habitual action' },
  { suffix: 'ozh', name: 'Gerundive Participle (Transitory)', desc: 'Creates a gerundive with the idea of transitory action' },
  { suffix: 'ezh', name: 'Qualifying Adverb (General)', desc: 'Creates a qualifying adverb with the idea of general or eternal quality' },
  { suffix: 'azh', name: 'Qualifying Adverb (Duty)', desc: 'Creates a qualifying adverb with the idea of duty or obligation' },
  { suffix: 'wzh', name: 'Qualifying Adverb (Possibility)', desc: 'Creates a qualifying adverb with the idea of possibility or potential' },
];

export const numberSuffixDefinitions: KalobSuffixEntry[] = [
  { suffix: 'am', name: 'Collective', desc: 'Unit, Pair, Dozen' },
  { suffix: 'idh', name: 'Ordinal', desc: 'First, Second, Third' },
  { suffix: 'oz', name: 'Multiplier', desc: 'Single, Double, Triple' },
  { suffix: 'om', name: 'Division', desc: 'Quarter' },
  { suffix: 'erl', name: 'Distinctive Collective', desc: 'of three kinds' },
  { suffix: 'old', name: 'Multiplicative', desc: 'Once, Twice, Thrice' },
  { suffix: 'in', name: 'Inhabitant', desc: 'Russian' },
  { suffix: 'ag', name: 'Spouse', desc: "Baker's spouse" },
  { suffix: 'od', name: 'Periodic table element', desc: '"eightium" (oxygen)' },
];

export const baseNumberSuffixDefinitions: KalobSuffixEntry[] = [
  { suffix: 'en', name: 'Tens', desc: 'Forms tens' },
  { suffix: 'wnd', name: 'Hundreds', desc: 'Forms hundreds' },
];

export const sharedSuffixDefinitions: KalobSuffixEntry[] = [
  { suffix: 'u', name: 'Plural/Compound', desc: 'Plurality and compounding' },
];

const nonZeroDigitEntries = [
  { word: 'phwn', num: 1 },
  { word: 'tvbh', num: 2 },
  { word: 'threz', num: 3 },
  { word: 'qad', num: 4 },
  { word: 'phabh', num: 5 },
  { word: 'sigz', num: 6 },
  { word: 'sebd', num: 7 },
  { word: 'khogd', num: 8 },
  { word: 'nobh', num: 9 },
];

export const generatedNumbers: KalobLexiconEntry[] = (() => {
  const numbers: KalobLexiconEntry[] = [];
  for (const d of nonZeroDigitEntries) {
    numbers.push({ word: `ce${d.word}`, eng: `${d.num + 10} / ${d.num + 10}`, cat: 'Noun/Number', pos: 'Numeral' });
    numbers.push({ word: `${d.word}en`, eng: `${d.num * 10} / ${d.num * 10}`, cat: 'Noun/Number', pos: 'Numeral' });
    numbers.push({ word: `ce${d.word}en`, eng: `${(d.num + 10) * 10} / ${(d.num + 10) * 10}`, cat: 'Noun/Number', pos: 'Numeral' });

    if (d.num > 1) {
      numbers.push({ word: `${d.word}wnd`, eng: `${d.num * 100} / ${d.num * 100}`, cat: 'Noun/Number', pos: 'Numeral' });
    }
    numbers.push({ word: `ce${d.word}wnd`, eng: `${(d.num + 10) * 100} / ${(d.num + 10) * 100}`, cat: 'Noun/Number', pos: 'Numeral' });

    numbers.push({ word: `${d.word}myon`, eng: `${d.num * 1000} / ${d.num * 1000}`, cat: 'Noun/Number', pos: 'Numeral' });
    numbers.push({ word: `ce${d.word}myon`, eng: `${(d.num + 10) * 1000} / ${(d.num + 10) * 1000}`, cat: 'Noun/Number', pos: 'Numeral' });
  }
  return numbers;
})();

export const nounRootsArray: string[] = lexiconData
  .filter((w) => w.cat === 'Noun/Number')
  .map((w) => w.word.toLowerCase())
  .sort((a, b) => b.length - a.length);

export const strictNounRootsArray: string[] = lexiconData
  .filter((w) => w.cat === 'Noun/Number' && w.pos !== 'Numeral')
  .map((w) => w.word.toLowerCase())
  .sort((a, b) => b.length - a.length);

export const allRoots: Set<string> = new Set([
  ...lexiconData.map((w) => w.word.toLowerCase()),
  ...directionalConnectives.map((c) => c.word.toLowerCase()),
]);

export const commonSuffixesArray: string[] = commonSuffixes
  .map((s) => s.suffix.toLowerCase())
  .sort((a, b) => b.length - a.length);

export const numberSuffixesArray: string[] = numberSuffixDefinitions
  .map((s) => s.suffix.toLowerCase())
  .sort((a, b) => b.length - a.length);

export const suffixesArray: string[] = Array.from(
  new Set([...commonSuffixesArray, ...numberSuffixesArray])
).sort((a, b) => b.length - a.length);

const nonZeroDigit = 'phwn|tvbh|threz|qad|phabh|sigz|sebd|khogd|nobh';
const digit = `ling|${nonZeroDigit}`;
const teens = `ce(?:${nonZeroDigit})`;
const tenBase = `cen|${teens}|(?:${nonZeroDigit}|${teens})en`;
const hundredsDigit = `tvbh|threz|qad|phabh|sigz|sebd|khogd|nobh|${teens}`;
const hundredBase = `khwnd|(?:${hundredsDigit})wnd`;

const multiplier = `(?:${hundredBase}|${tenBase}|${digit})`;
const myoBlock = `(?:${multiplier})?myo(?:n|${multiplier})`;
const numberEntity = `(?:${myoBlock}|${multiplier})`;

const numberSuffixPattern = `(?:${numberSuffixesArray.join('|')})`;
const nounPattern = `(?:${strictNounRootsArray.join('|')})`;
const suffixPattern = `(?:${suffixesArray.join('|')})`;

const headNoun = `${nounPattern}(?:${suffixPattern}){0,3}`;
const headNumber = `${numberEntity}(?:${numberSuffixPattern}){0,3}`;
const compoundPart = `(?:${headNoun}|${headNumber})`;
const coreCompound = `(?:(?:${compoundPart}u)*${compoundPart})`;

export const compoundRegex = new RegExp(`^[aeiouvw]?${coreCompound}u?[eioavw]?(?:zh|j)?$`);
export const numRegex = new RegExp(`^${numberEntity}`);
export const nounRegex = new RegExp(`^${nounPattern}`);
export const baseTeenRegex = new RegExp(`^(?:${nonZeroDigit}|${teens})$`);

export const letterNames: Set<string> = new Set([
  'a', 'bx', 'bhx', 'cx', 'chx', 'dx', 'dhx', 'e', 'gx', 'ghx', 'i',
  'jx', 'jhx', 'kx', 'khx', 'lx', 'mx', 'nx', 'o', 'px', 'phx', 'qx',
  'qhx', 'rx', 'sx', 'shx', 'tx', 'thx', 'u', 'v', 'w', 'x', 'yx', 'zx', 'zhx',
]);

export function normalizeCustomWords(customWords?: CustomWordsSource): KalobLexiconEntry[] {
  if (!customWords) return [];
  const rawList = typeof customWords === 'function' ? customWords() : customWords;
  if (!Array.isArray(rawList)) return [];

  const normalized: KalobLexiconEntry[] = [];
  for (const item of rawList) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed) {
        normalized.push({ word: trimmed, eng: 'Custom word', cat: 'Custom', pos: 'Custom' });
      }
    } else if (item && typeof item.word === 'string' && item.word.trim()) {
      normalized.push({
        word: item.word.trim(),
        eng: item.eng ?? '',
        cat: item.cat ?? 'Custom',
        pos: item.pos ?? 'Custom',
      });
    }
  }
  return normalized;
}

export function loadStoredCompoundWords(
  storageKey: string = DEFAULT_COMPOUND_WORDS_STORAGE_KEY
): KalobLexiconEntry[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? normalizeCustomWords(parsed as CustomWordInput[]) : [];
  } catch (e) {
    console.error('Failed to parse compound words', e);
    return [];
  }
}

export function resolveCustomWords(options?: {
  customWords?: CustomWordsSource;
  compoundWords?: CustomWordsSource;
  storageKey?: string | false;
}): { words: KalobLexiconEntry[]; signature: string } {
  let words: KalobLexiconEntry[];
  if (options?.customWords !== undefined) {
    words = normalizeCustomWords(options.customWords);
  } else if (options?.compoundWords !== undefined) {
    words = normalizeCustomWords(options.compoundWords);
  } else if (options?.storageKey !== false) {
    words = loadStoredCompoundWords(options?.storageKey ?? DEFAULT_COMPOUND_WORDS_STORAGE_KEY);
  } else {
    words = [];
  }

  const signature = words.map((w) => `${w.word}\x01${w.eng}\x01${w.cat}\x01${w.pos}`).join('\x02');
  return { words, signature };
}

export function checkSpelling(
  word: string,
  customWords: readonly CustomWordInput[] = []
): boolean {
  const lowerWord = word.toLowerCase();
  if (letterNames.has(lowerWord)) return true;
  if (allRoots.has(lowerWord)) return true;
  if (compoundRegex.test(lowerWord)) return true;
  if (
    customWords.some((cw) => {
      const candidate = typeof cw === 'string' ? cw : cw?.word;
      return typeof candidate === 'string' && candidate.toLowerCase() === lowerWord;
    })
  ) {
    return true;
  }
  return false;
}

export function lintKalobText(text: string, options?: SpellCheckOptions): SpellDiagnostic[] {
  const enabled =
    typeof options?.enabled === 'function' ? options.enabled() : options?.enabled ?? true;
  if (!enabled) return [];

  const ignoreCapitalized = options?.ignoreCapitalized ?? true;
  const message = options?.message ?? DEFAULT_SPELL_ERROR_MESSAGE;
  const { words: customWords } = resolveCustomWords(options);
  const diagnostics: SpellDiagnostic[] = [];

  try {
    const lookbehind = '(?<=^|[\\s\\-"\'“«<¿])';
    const lookahead = '(?=[\\s\\.,;:\\-"\'”»>?]|$)';
    const wordRegex = new RegExp(`${lookbehind}\\p{Letter}+${lookahead}`, 'gv');

    for (const match of text.matchAll(wordRegex)) {
      const word = match[0];
      if (ignoreCapitalized && /^[A-Z]/.test(word)) continue;
      if (!checkSpelling(word, customWords)) {
        const from = match.index!;
        diagnostics.push({
          from,
          to: from + word.length,
          word,
          severity: 'warning',
          message,
        });
      }
    }
  } catch (e) {
    console.error(e);
  }

  return diagnostics;
}

export const findSpellingErrors = lintKalobText;
