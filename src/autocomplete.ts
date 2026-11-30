import Fuse, { FuseResult, IFuseOptions } from 'fuse.js';
import { commonSuffixes, KalobLexiconEntry, lexiconData } from './lexicon.js';
import {
  baseNumberSuffixDefinitions,
  baseTeenRegex,
  checkSpelling,
  CustomWordInput,
  CustomWordsSource,
  directionalConnectives,
  generatedNumbers,
  lintKalobText,
  nounRegex,
  numberSuffixDefinitions,
  numRegex,
  primaryEndingDefinitions,
  resolveCustomWords,
  sharedSuffixDefinitions,
  SpellCheckOptions,
  SpellDiagnostic,
} from './morphology.js';

export interface KalobMemoryEntry {
  source: string;
  target: string;
}

export type KalobMemoryMap = Record<string | number, KalobMemoryEntry>;
export type KalobMemoriesSource = KalobMemoryMap | (() => KalobMemoryMap | undefined);

export interface KalobAutocompleteItem {
  label: string;
  type: string;
  detail: string;
  apply?: string;
  info?: string;
  cat?: string;
  pos?: string;
  score?: number;
  from: number;
  to: number;
  entry?: KalobLexiconEntry;
}

export interface KalobAutocompleteResult {
  from: number;
  to: number;
  options: KalobAutocompleteItem[];
}

export interface KalobSearchResult {
  item: KalobLexiconEntry;
  score?: number;
}

export interface KalobSearchOptions {
  threshold?: number;
  keys?: string[];
  categories?: readonly string[];
  includeSuffixes?: boolean;
  limit?: number;
}

export interface KalobSuggestOptions {
  threshold?: number;
  limit?: number;
  includeSuffixes?: boolean;
}

export interface KalobCompleteOptions {
  explicit?: boolean;
  stripPrefix?: boolean;
  memories?: KalobMemoriesSource;
}

export interface KalobSpellOptions {
  customWords?: CustomWordsSource;
  compoundWords?: CustomWordsSource;
  storageKey?: string | false;
  memories?: KalobMemoriesSource;
  getMemories?: () => KalobMemoryMap | undefined;
  fuseOptions?: IFuseOptions<KalobLexiconEntry>;
  ignoreCapitalized?: boolean;
  message?: string;
}

const SUFFIX_CATEGORIES = new Set([
  'Suffix',
  'Primary Ending',
  'Number Suffix',
  'Base Number Suffix',
  'Shared Suffix',
]);

const COMMON_SUFFIX_WORDS = new Set(commonSuffixes.map((s) => s.suffix.toLowerCase()));

function resolveSuffixFilter(root: { isNumber: boolean; isBaseTeen: boolean }): {
  categories: string[];
  excludeOverlappingNumberSuffixes: boolean;
} {
  if (root.isNumber) {
    const categories = ['Number Suffix', 'Shared Suffix', 'Primary Ending'];
    if (root.isBaseTeen) categories.push('Base Number Suffix');
    return { categories, excludeOverlappingNumberSuffixes: false };
  }
  return {
    categories: ['Suffix', 'Number Suffix', 'Shared Suffix', 'Primary Ending'],
    excludeOverlappingNumberSuffixes: true,
  };
}

export function buildUnifiedLexicon(
  customWords: readonly CustomWordInput[] = []
): KalobLexiconEntry[] {
  const normalizedCustom = resolveCustomWords({ customWords }).words;
  return [
    ...lexiconData,
    ...normalizedCustom,
    ...generatedNumbers,
    ...directionalConnectives,
    ...commonSuffixes.map((s) => ({
      word: s.suffix,
      eng: s.desc,
      cat: 'Suffix',
      pos: s.name,
    })),
    ...primaryEndingDefinitions.map((s) => ({
      word: s.suffix,
      eng: s.desc,
      cat: 'Primary Ending',
      pos: s.name,
    })),
    ...numberSuffixDefinitions.map((s) => ({
      word: s.suffix,
      eng: s.desc,
      cat: 'Number Suffix',
      pos: s.name,
    })),
    ...baseNumberSuffixDefinitions.map((s) => ({
      word: s.suffix,
      eng: s.desc,
      cat: 'Base Number Suffix',
      pos: s.name,
    })),
    ...sharedSuffixDefinitions.map((s) => ({
      word: s.suffix,
      eng: s.desc,
      cat: 'Shared Suffix',
      pos: s.name,
    })),
  ];
}

export function matchBefore(
  text: string,
  pos: number,
  expr: RegExp
): { from: number; to: number; text: string } | null {
  const clampedPos = Math.max(0, Math.min(pos, text.length));
  const lastNewline = text.lastIndexOf('\n', clampedPos - 1);
  const lineFrom = lastNewline + 1;
  const start = Math.max(lineFrom, clampedPos - 250);
  const slice = text.slice(start, clampedPos);
  const anchoredSource = expr.source.endsWith('$') ? expr.source : `(?:${expr.source})$`;
  const anchoredFlags = expr.flags.replace(/g/g, '');
  const anchored = new RegExp(anchoredSource, anchoredFlags);
  const found = slice.search(anchored);
  if (found < 0) return null;
  return {
    from: start + found,
    to: clampedPos,
    text: slice.slice(found),
  };
}

function getBestRoot(text: string): { root: string; isNumber: boolean; isBaseTeen: boolean } {
  const numMatch = text.match(numRegex);
  const nounMatch = text.match(nounRegex);
  let root = '';
  let isNumber = false;
  let isBaseTeen = false;

  if (numMatch && nounMatch) {
    if (numMatch[0].length >= nounMatch[0].length) {
      root = numMatch[0];
      isNumber = true;
    } else {
      root = nounMatch[0];
      isNumber = false;
    }
  } else if (numMatch) {
    root = numMatch[0];
    isNumber = true;
  } else if (nounMatch) {
    root = nounMatch[0];
    isNumber = false;
  }

  if (isNumber) {
    isBaseTeen = baseTeenRegex.test(root);
  }
  return { root, isNumber, isBaseTeen };
}

function resolveMemoryMap(source?: KalobMemoriesSource): KalobMemoryMap | undefined {
  if (!source) return undefined;
  return typeof source === 'function' ? source() : source;
}

export class KalobSpell {
  private readonly options: KalobSpellOptions;
  private internalCustomWords?: CustomWordsSource;
  private internalMemories: KalobMemoryMap;
  private hasInternalMemories: boolean;
  private cachedSignature: string | null = null;
  private cachedCustomWords: KalobLexiconEntry[] = [];
  private cachedUnifiedLexicon: KalobLexiconEntry[] = [];
  private cachedFuse: Fuse<KalobLexiconEntry> | null = null;
  private cachedCorrectionFuse: Fuse<KalobLexiconEntry> | null = null;

  constructor(options: KalobSpellOptions = {}) {
    this.options = options;
    if (options.customWords !== undefined) {
      this.internalCustomWords = options.customWords;
    } else if (options.compoundWords !== undefined) {
      this.internalCustomWords = options.compoundWords;
    }
    this.hasInternalMemories =
      options.memories !== undefined && typeof options.memories !== 'function';
    this.internalMemories =
      options.memories && typeof options.memories !== 'function' ? { ...options.memories } : {};
  }

  private ensureFreshIndex(): void {
    const { words, signature } = resolveCustomWords({
      customWords: this.internalCustomWords,
      storageKey: this.options.storageKey,
    });

    if (this.cachedSignature === signature && this.cachedFuse !== null) {
      return;
    }

    this.cachedSignature = signature;
    this.cachedCustomWords = words;
    this.cachedUnifiedLexicon = buildUnifiedLexicon(words);
    this.cachedFuse = new Fuse(this.cachedUnifiedLexicon, {
      keys: ['word', 'eng'],
      includeScore: true,
      threshold: 0.1,
      ...this.options.fuseOptions,
    });
    this.cachedCorrectionFuse = null;
  }

  private getCorrectionFuse(): Fuse<KalobLexiconEntry> {
    this.ensureFreshIndex();
    if (!this.cachedCorrectionFuse) {
      const standaloneWords = this.cachedUnifiedLexicon.filter(
        (entry) => !SUFFIX_CATEGORIES.has(entry.cat)
      );
      this.cachedCorrectionFuse = new Fuse(standaloneWords, {
        keys: ['word'],
        includeScore: true,
        threshold: 0.4,
      });
    }
    return this.cachedCorrectionFuse;
  }

  refresh(): void {
    this.cachedSignature = null;
    this.cachedFuse = null;
    this.cachedCorrectionFuse = null;
    this.ensureFreshIndex();
  }

  setCustomWords(words: CustomWordsSource): void {
    this.internalCustomWords = words;
    this.refresh();
  }

  addCustomWord(word: CustomWordInput): void {
    const current = this.getCustomWords();
    this.internalCustomWords = [...current, word];
    this.refresh();
  }

  removeCustomWord(word: string): void {
    const lower = word.toLowerCase();
    const current = this.getCustomWords();
    this.internalCustomWords = current.filter((w) => w.word.toLowerCase() !== lower);
    this.refresh();
  }

  getCustomWords(): KalobLexiconEntry[] {
    this.ensureFreshIndex();
    return this.cachedCustomWords;
  }

  getUnifiedLexicon(): KalobLexiconEntry[] {
    this.ensureFreshIndex();
    return this.cachedUnifiedLexicon;
  }

  setMemories(memories: KalobMemoryMap): void {
    this.internalMemories = { ...memories };
    this.hasInternalMemories = true;
  }

  setMemory(key: number | string, entry: KalobMemoryEntry): void {
    this.internalMemories = { ...this.internalMemories, [key]: entry };
    this.hasInternalMemories = true;
  }

  removeMemory(key: number | string): void {
    const next = { ...this.internalMemories };
    delete next[key];
    this.internalMemories = next;
  }

  getMemories(): KalobMemoryMap | undefined {
    if (this.options.getMemories) {
      return this.options.getMemories();
    }
    if (typeof this.options.memories === 'function') {
      return this.options.memories();
    }
    return this.hasInternalMemories ? this.internalMemories : undefined;
  }

  check(word: string): boolean {
    this.ensureFreshIndex();
    return checkSpelling(word, this.cachedCustomWords);
  }

  lint(text: string, overrides?: SpellCheckOptions): SpellDiagnostic[] {
    if (
      overrides?.customWords !== undefined ||
      overrides?.compoundWords !== undefined ||
      overrides?.storageKey !== undefined
    ) {
      return lintKalobText(text, {
        ignoreCapitalized: this.options.ignoreCapitalized,
        message: this.options.message,
        ...overrides,
      });
    }

    this.ensureFreshIndex();
    return lintKalobText(text, {
      ignoreCapitalized: this.options.ignoreCapitalized,
      message: this.options.message,
      ...overrides,
      customWords: this.cachedCustomWords,
    });
  }

  findErrors(text: string, overrides?: SpellCheckOptions): SpellDiagnostic[] {
    return this.lint(text, overrides);
  }

  completeAt(
    text: string,
    pos: number = text.length,
    callOptions: KalobCompleteOptions = {}
  ): KalobAutocompleteResult | null {
    this.ensureFreshIndex();
    const stripPrefix = callOptions.stripPrefix ?? false;
    const explicit = callOptions.explicit ?? false;
    const clampedPos = Math.max(0, Math.min(pos, text.length));

    const memoryTag = matchBefore(text, clampedPos, /!\d*/);
    if (memoryTag) {
      if (stripPrefix) return null;
      const memories =
        resolveMemoryMap(callOptions.memories) ?? this.getMemories();
      if (memories) {
        if (memoryTag.text === '!') {
          const entries = Object.entries(memories);
          return {
            from: memoryTag.from,
            to: memoryTag.to,
            options: entries.map(([num, mem]) => ({
              label: `!${num}`,
              type: 'Memory',
              detail: mem.target,
              apply: mem.target,
              info: mem.source,
              from: memoryTag.from,
              to: memoryTag.to,
            })),
          };
        }
        const num = parseInt(memoryTag.text.substring(1), 10);
        const memory = memories[num];
        if (memory) {
          return {
            from: memoryTag.from,
            to: memoryTag.to,
            options: [
              {
                label: `!${num}`,
                type: 'Memory',
                detail: memory.target,
                apply: memory.target,
                info: memory.source,
                from: memoryTag.from,
                to: memoryTag.to,
              },
            ],
          };
        }
      }
    }

    const word = matchBefore(text, clampedPos, /[A-Za-z']*/);
    if (!word || (word.from === word.to && !explicit)) {
      return null;
    }

    const textToParse = word.text;
    let parsedLength = 0;

    if (stripPrefix) {
      if (/^[aeiouvw]/.test(textToParse)) {
        parsedLength += 1;
      } else {
        return null;
      }
    }

    let searchTerm = textToParse.substring(parsedLength);
    let fromPos = word.from + parsedLength;
    let categoryFilter: string[] | null = null;
    let excludeOverlappingNumberSuffixes = false;

    const r1 = getBestRoot(textToParse.substring(parsedLength));

    if (r1.root) {
      parsedLength += r1.root.length;
      if (parsedLength < textToParse.length) {
        if (textToParse[parsedLength] === 'u') {
          parsedLength += 1;
          const r2 = getBestRoot(textToParse.substring(parsedLength));

          if (r2.root) {
            const afterRoot2Length = parsedLength + r2.root.length;
            if (afterRoot2Length < textToParse.length) {
              const filter = resolveSuffixFilter(r2);
              categoryFilter = filter.categories;
              excludeOverlappingNumberSuffixes = filter.excludeOverlappingNumberSuffixes;
              searchTerm = textToParse.substring(afterRoot2Length);
              fromPos = word.from + afterRoot2Length;
            } else {
              categoryFilter = ['Noun/Number'];
              searchTerm = textToParse.substring(parsedLength);
              fromPos = word.from + parsedLength;
            }
          } else {
            categoryFilter = ['Noun/Number'];
            searchTerm = textToParse.substring(parsedLength);
            fromPos = word.from + parsedLength;
          }
        } else {
          const filter = resolveSuffixFilter(r1);
          categoryFilter = filter.categories;
          excludeOverlappingNumberSuffixes = filter.excludeOverlappingNumberSuffixes;
          searchTerm = textToParse.substring(parsedLength);
          fromPos = word.from + parsedLength;
        }
      }
    }

    let results = this.cachedFuse!.search(searchTerm);
    if (categoryFilter) {
      results = results.filter((r) => {
        if (!categoryFilter!.includes(r.item.cat)) return false;
        if (
          excludeOverlappingNumberSuffixes &&
          r.item.cat === 'Number Suffix' &&
          COMMON_SUFFIX_WORDS.has(r.item.word.toLowerCase())
        ) {
          return false;
        }
        return true;
      });
    }

    return {
      from: fromPos,
      to: word.to,
      options: results.map((r) => ({
        label: r.item.word,
        type: r.item.cat,
        detail: r.item.eng,
        cat: r.item.cat,
        pos: r.item.pos,
        score: r.score,
        from: fromPos,
        to: word.to,
        entry: r.item,
      })),
    };
  }

  complete(
    text: string,
    pos: number = text.length,
    callOptions: Omit<KalobCompleteOptions, 'stripPrefix'> = {}
  ): KalobAutocompleteResult | null {
    const primary = this.completeAt(text, pos, { ...callOptions, stripPrefix: false });
    const stripped = this.completeAt(text, pos, { ...callOptions, stripPrefix: true });

    if (!primary && !stripped) return null;
    if (!primary) return stripped;
    if (!stripped) return primary;
    if (primary.options.length === 0 && stripped.options.length > 0) return stripped;

    const seen = new Set(primary.options.map((o) => `${o.from}:${o.label}:${o.cat ?? ''}`));
    const mergedOptions = [...primary.options];
    for (const opt of stripped.options) {
      const key = `${opt.from}:${opt.label}:${opt.cat ?? ''}`;
      if (!seen.has(key)) {
        seen.add(key);
        mergedOptions.push(opt);
      }
    }

    return {
      from: primary.from,
      to: primary.to,
      options: mergedOptions,
    };
  }

  search(query: string, options: KalobSearchOptions = {}): KalobSearchResult[] {
    this.ensureFreshIndex();
    const {
      threshold,
      keys,
      categories,
      includeSuffixes = true,
      limit,
    } = options;

    let pool = this.cachedUnifiedLexicon;
    if (!includeSuffixes) {
      pool = pool.filter((entry) => !SUFFIX_CATEGORIES.has(entry.cat));
    }
    if (categories && categories.length > 0) {
      const categorySet = new Set(categories);
      pool = pool.filter((entry) => categorySet.has(entry.cat));
    }

    const useDefaultFuse =
      threshold === undefined &&
      keys === undefined &&
      includeSuffixes &&
      (!categories || categories.length === 0);

    const fuse = useDefaultFuse
      ? this.cachedFuse!
      : new Fuse(pool, {
          keys: keys ?? ['word', 'eng'],
          includeScore: true,
          threshold: threshold ?? 0.1,
        });

    const raw = fuse.search(query, limit !== undefined ? { limit } : undefined);
    return raw.map((r) => ({ item: r.item, score: r.score }));
  }

  suggestCorrections(
    word: string,
    options: KalobSuggestOptions = {}
  ): KalobSearchResult[] {
    const trimmed = word.trim();
    if (!trimmed) return [];

    const { threshold = 0.4, limit = 10, includeSuffixes = false } = options;
    const useCached = threshold === 0.4 && !includeSuffixes;

    let results: FuseResult<KalobLexiconEntry>[];
    if (useCached) {
      results = this.getCorrectionFuse().search(trimmed);
    } else {
      this.ensureFreshIndex();
      const pool = includeSuffixes
        ? this.cachedUnifiedLexicon
        : this.cachedUnifiedLexicon.filter((entry) => !SUFFIX_CATEGORIES.has(entry.cat));
      const fuse = new Fuse(pool, {
        keys: ['word'],
        includeScore: true,
        threshold,
      });
      results = fuse.search(trimmed);
    }

    const seenWords = new Set<string>();
    const deduped: KalobSearchResult[] = [];
    for (const r of results) {
      const key = r.item.word.toLowerCase();
      if (seenWords.has(key)) continue;
      seenWords.add(key);
      deduped.push({ item: r.item, score: r.score });
      if (deduped.length >= limit) break;
    }
    return deduped;
  }
}

export function createKalobSpell(options?: KalobSpellOptions): KalobSpell {
  return new KalobSpell(options);
}
