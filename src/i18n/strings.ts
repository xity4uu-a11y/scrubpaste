export type Locale = 'en' | 'ur';

export interface UiStrings {
  dir: 'ltr' | 'rtl';
  brandTagline: string;
  localBadge: string;
  presetLabel: string;
  presetNone: string;
  themeLight: string;
  themeDark: string;
  langToggle: string;
  tabs: {
    pdf: string;
    pii: string;
    url: string;
    table: string;
  };
  tabDescriptions: {
    pdf: string;
    pii: string;
    url: string;
    table: string;
  };
  actions: {
    loadSample: string;
    clear: string;
    copy: string;
    copied: string;
    download: string;
    resetRules: string;
    restoreOriginal: string;
    loadSampleReply: string;
    clearVault: string;
    revealValues: string;
    maskValues: string;
  };
  panes: {
    inputTitle: string;
    outputTitle: string;
    inputPlaceholders: {
      pdf: string;
      pii: string;
      url: string;
      table: string;
    };
    emptyOutput: string;
  };
  metrics: {
    charsCleaned: string;
    lineWrapsJoined: string;
    hyphenationsFixed: string;
    hiddenCharsStripped: string;
    ligaturesFixed: string;
    piiMasked: string;
    uniqueVaultKeys: string;
    urlsCleaned: string;
    trackersStripped: string;
    tableSize: string;
    detectedFormat: string;
    formulasNeutralized: string;
  };
  rules: {
    sectionTitle: string;
    rejoinLineWraps: string;
    rejoinHyphenation: string;
    normalizeLigatures: string;
    normalizeQuotesAndDashes: string;
    stripHiddenChars: string;
    collapseExtraSpaces: string;
    stripUrlTrackers: string;
    strictIbanChecksum: string;
    strictLuhnCheck: string;
    stripKnownTrackers: string;
    stripUtmParams: string;
    sortQueryParams: string;
    preserveHash: string;
    delimiter: string;
    delimiterOptions: {
      auto: string;
      tab: string;
      pipe: string;
      comma: string;
      semicolon: string;
      spaces: string;
    };
    hasHeader: string;
    trimCells: string;
    neutralizeCsvFormulas: string;
    inferJsonTypes: string;
    markdownAlignColumns: string;
  };
  vault: {
    title: string;
    subtitle: string;
    empty: string;
    placeholderCol: string;
    categoryCol: string;
    originalCol: string;
    hitsCol: string;
    restoreTitle: string;
    restoreSubtitle: string;
    restoreInputPlaceholder: string;
    restoreOutputLabel: string;
    restoredBadge: string;
    unresolvedNote: string;
  };
  table: {
    previewTitle: string;
    csvTab: string;
    markdownTab: string;
    jsonTab: string;
    emptyPreview: string;
    owaspProtected: string;
  };
  footerNote: string;
}

export const UI_STRINGS: Record<Locale, UiStrings> = {
  en: {
    dir: 'ltr',
    brandTagline: 'Local Copy-Paste Repair, AI PII Scrubber & Table Studio',
    localBadge: '0 bytes uploaded / Browser memory only',
    presetLabel: 'Preset',
    presetNone: 'Custom rules',
    themeLight: 'Light',
    themeDark: 'Dark',
    langToggle: 'اردو',
    tabs: {
      pdf: 'PDF Copy-Paste Fix',
      pii: 'AI PII Scrubber + Restore',
      url: 'URL Tracker Cleaner',
      table: 'Table -> CSV/MD/JSON',
    },
    tabDescriptions: {
      pdf: 'Rejoin broken mid-sentence PDF line wraps, heal hyphenated words, normalize ligatures, and strip invisible zero-width junk.',
      pii: 'Replace private identifiers with deterministic placeholders before pasting into AI chats, then restore original values locally when the reply comes back.',
      url: 'Strip UTM tags, click IDs, and social tracking parameters from every link in your text while keeping real query parameters intact.',
      table: 'Auto-detect tab, pipe, comma, semicolon, or space-aligned PDF tables and export RFC 4180 CSV (with OWASP formula protection), Markdown, or JSON.',
    },
    actions: {
      loadSample: 'Load Sample',
      clear: 'Clear',
      copy: 'Copy Output',
      copied: 'Copied',
      download: 'Download',
      resetRules: 'Reset Rules',
      restoreOriginal: 'Restore Original Values',
      loadSampleReply: 'Load Sample AI Reply',
      clearVault: 'Clear Vault',
      revealValues: 'Reveal Values',
      maskValues: 'Mask Values',
    },
    panes: {
      inputTitle: 'Raw Input',
      outputTitle: 'Cleaned Output',
      inputPlaceholders: {
        pdf: 'Paste broken text copied from a PDF paper, slide deck, or web article...',
        pii: 'Paste a draft prompt containing emails, phone numbers, CNIC, SSN, IBAN, card numbers, IPs, or tokens...',
        url: 'Paste links or notes containing URLs with utm_*, fbclid, gclid, igsh, or si tracking tags...',
        table: 'Paste a messy table copied from a PDF, Excel, Google Sheets, or Markdown document...',
      },
      emptyOutput: 'Cleaned output will appear here instantly as you type or paste.',
    },
    metrics: {
      charsCleaned: 'Delta Chars',
      lineWrapsJoined: 'Wraps Joined',
      hyphenationsFixed: 'Hyphens Healed',
      hiddenCharsStripped: 'Hidden Stripped',
      ligaturesFixed: 'Ligatures Fixed',
      piiMasked: 'PII Masked',
      uniqueVaultKeys: 'Vault Keys',
      urlsCleaned: 'URLs Cleaned',
      trackersStripped: 'Trackers Stripped',
      tableSize: 'Rows x Cols',
      detectedFormat: 'Detected',
      formulasNeutralized: 'Formulas Neutralized',
    },
    rules: {
      sectionTitle: 'Active Rules',
      rejoinLineWraps: 'Rejoin broken line wraps',
      rejoinHyphenation: 'Heal hyphenated word breaks',
      normalizeLigatures: 'Normalize PDF ligatures (fi, fl, ff)',
      normalizeQuotesAndDashes: 'Normalize smart quotes & dashes',
      stripHiddenChars: 'Strip zero-width & soft hyphens',
      collapseExtraSpaces: 'Collapse redundant whitespace',
      stripUrlTrackers: 'Clean URL trackers in text',
      strictIbanChecksum: 'Verify IBAN Mod-97 checksum',
      strictLuhnCheck: 'Verify payment cards with Luhn',
      stripKnownTrackers: 'Strip fbclid, gclid, igsh, si, ref',
      stripUtmParams: 'Strip utm_* campaign tags',
      sortQueryParams: 'Sort remaining query params',
      preserveHash: 'Keep #anchor fragments',
      delimiter: 'Delimiter',
      delimiterOptions: {
        auto: 'Auto-detect',
        tab: 'Tab (TSV)',
        pipe: 'Pipe (|)',
        comma: 'Comma (CSV)',
        semicolon: 'Semicolon (;)',
        spaces: 'Aligned Spaces',
      },
      hasHeader: 'First row is header',
      trimCells: 'Trim cell whitespace',
      neutralizeCsvFormulas: 'OWASP CSV formula neutralization',
      inferJsonTypes: 'Infer JSON numbers & booleans',
      markdownAlignColumns: 'Align Markdown column widths',
    },
    vault: {
      title: 'Local Reversible Vault',
      subtitle: 'Stored strictly in browser RAM. Never sent over the network and cleared on reload.',
      empty: 'No sensitive entities detected yet. Paste text above to populate the local vault.',
      placeholderCol: 'Placeholder',
      categoryCol: 'Type',
      originalCol: 'Original Value',
      hitsCol: 'Hits',
      restoreTitle: 'Restore AI Response Locally',
      restoreSubtitle: 'Paste the AI reply containing [EMAIL_1], [CNIC_1], or other placeholders to swap your original values back in one click.',
      restoreInputPlaceholder: 'Paste AI assistant response here (for example: "Please contact [EMAIL_1] or call [PHONE_1]...")',
      restoreOutputLabel: 'Restored Output',
      restoredBadge: 'placeholders restored',
      unresolvedNote: 'Unresolved placeholders left unchanged:',
    },
    table: {
      previewTitle: 'Parsed Table Preview',
      csvTab: 'CSV (RFC 4180)',
      markdownTab: 'Markdown (GFM)',
      jsonTab: 'JSON',
      emptyPreview: 'Paste tabular rows above to preview parsed columns and export clean CSV, Markdown, or JSON.',
      owaspProtected: 'OWASP formula cells neutralized',
    },
    footerNote: 'scrubpaste runs 100% client-side in your browser memory. Zero telemetry, zero external requests.',
  },
  ur: {
    dir: 'rtl',
    brandTagline: 'لوکل کاپی پیسٹ مرمت، اے آئی رازداری اسکر بر اور ٹیبل اسٹوڈیو',
    localBadge: '0 بائٹس اپلوڈ / صرف براؤزر میموری',
    presetLabel: 'پری سیٹ',
    presetNone: 'کسٹم اصول',
    themeLight: 'روشن',
    themeDark: 'تاریک',
    langToggle: 'English',
    tabs: {
      pdf: 'پی ڈی ایف کاپی پیسٹ مرمت',
      pii: 'اے آئی رازداری اسکر بر + بحالی',
      url: 'لنک ٹریکر کلینر',
      table: 'ٹیبل -> CSV/MD/JSON',
    },
    tabDescriptions: {
      pdf: 'پی ڈی ایف سے کاپی شدہ ٹوٹی ہوئی سطروں اور ہائفن والے الفاظ کو جوڑیں، لیگیچرز درست کریں اور غیر مرئی حروف حذف کریں۔',
      pii: 'اے آئی چیٹ میں پیسٹ کرنے سے پہلے ای میل، فون، شناختی کارڈ، آئی بان اور ٹوکنز کو عارضی کوڈ میں بدلیں اور جواب آنے پر اصل قدریں مقامی طور پر واپس لائیں۔',
      url: 'متن میں موجود تمام لنکس سے UTM اور ٹریکنگ پیرامیٹرز ہٹائیں جبکہ اصل ضروری پیرامیٹرز محفوظ رکھیں۔',
      table: 'پی ڈی ایف، ایکسل یا مارک ڈاؤن کے بکھرے ٹیبلز کو خودکار پہچان کے ساتھ صاف CSV، Markdown یا JSON میں تبدیل کریں۔',
    },
    actions: {
      loadSample: 'نمونہ لوڈ کریں',
      clear: 'صاف کریں',
      copy: 'آؤٹ پٹ کاپی کریں',
      copied: 'کاپی ہو گیا',
      download: 'ڈاؤن لوڈ',
      resetRules: 'اصول ری سیٹ',
      restoreOriginal: 'اصل قدریں بحال کریں',
      loadSampleReply: 'نمونہ اے آئی جواب لوڈ کریں',
      clearVault: 'والٹ خالی کریں',
      revealValues: 'قدریں دکھائیں',
      maskValues: 'قدریں چھپائیں',
    },
    panes: {
      inputTitle: 'خام ان پٹ',
      outputTitle: 'صاف آؤٹ پٹ',
      inputPlaceholders: {
        pdf: 'پی ڈی ایف مقالے، سلائیڈ یا ویب مضمون سے کاپی شدہ ٹوٹا ہوا متن یہاں پیسٹ کریں...',
        pii: 'اے آئی پرامپٹ یہاں پیسٹ کریں جس میں ای میل، فون نمبر، شناختی کارڈ، آئی بان، کارڈ یا ٹوکن موجود ہوں...',
        url: 'ٹریکنگ لنکس (utm_*، fbclid، gclid، igsh) والا متن یہاں پیسٹ کریں...',
        table: 'پی ڈی ایف، ایکسل یا گوگل شیٹس سے کاپی شدہ بکھرا ہوا ٹیبل یہاں پیسٹ کریں...',
      },
      emptyOutput: 'ٹائپ یا پیسٹ کرتے ہی صاف شدہ نتیجہ یہاں فوری نظر آئے گا۔',
    },
    metrics: {
      charsCleaned: 'حروف کا فرق',
      lineWrapsJoined: 'جڑی سطریں',
      hyphenationsFixed: 'درست ہائفن',
      hiddenCharsStripped: 'حذف شدہ خفیہ حروف',
      ligaturesFixed: 'درست لیگیچرز',
      piiMasked: 'محفوظ شدہ معلومات',
      uniqueVaultKeys: 'والٹ کلیدیں',
      urlsCleaned: 'صاف لنکس',
      trackersStripped: 'حذف ٹریکرز',
      tableSize: 'قطاریں x کالم',
      detectedFormat: 'شناخت شدہ فارمیٹ',
      formulasNeutralized: 'محفوظ فارمولے',
    },
    rules: {
      sectionTitle: 'فعال اصول',
      rejoinLineWraps: 'ٹوٹی ہوئی سطریں جوڑیں',
      rejoinHyphenation: 'ہائفن سے ٹوٹے الفاظ جوڑیں',
      normalizeLigatures: 'پی ڈی ایف لیگیچرز درست کریں',
      normalizeQuotesAndDashes: 'اسمارٹ کوٹس اور ڈیش درست کریں',
      stripHiddenChars: 'غیر مرئی اور سافٹ ہائفن حروف ہٹائیں',
      collapseExtraSpaces: 'اضافی خالی جگہیں سمیٹیں',
      stripUrlTrackers: 'متن کے لنکس سے ٹریکرز ہٹائیں',
      strictIbanChecksum: 'IBAN Mod-97 تصدیق کریں',
      strictLuhnCheck: 'کارڈ نمبر Luhn تصدیق کریں',
      stripKnownTrackers: 'fbclid، gclid، igsh، si، ref ہٹائیں',
      stripUtmParams: 'utm_* کیمپین ٹیگز ہٹائیں',
      sortQueryParams: 'باقی پیرامیٹرز ترتیب دیں',
      preserveHash: '#اینکر محفوظ رکھیں',
      delimiter: 'تقسیم کار',
      delimiterOptions: {
        auto: 'خودکار شناخت',
        tab: 'ٹیب (TSV)',
        pipe: 'پائپ (|)',
        comma: 'کوما (CSV)',
        semicolon: 'سیمی کولن (;)',
        spaces: 'متوازی خالی جگہیں',
      },
      hasHeader: 'پہلی قطار ہیڈر ہے',
      trimCells: 'سیل کے کنارے صاف کریں',
      neutralizeCsvFormulas: 'OWASP CSV فارمولا تحفظ',
      inferJsonTypes: 'JSON اعداد اور بولین شناخت',
      markdownAlignColumns: 'مارک ڈاؤن کالم برابر کریں',
    },
    vault: {
      title: 'مقامی ریورس ایبل والٹ',
      subtitle: 'صرف براؤزر میموری میں محفوظ رہتا ہے۔ کبھی انٹرنیٹ پر نہیں بھیجا جاتا۔',
      empty: 'ابھی تک کوئی نجی معلومات نہیں ملیں۔ مقامی والٹ بھرنے کے لیے اوپر متن پیسٹ کریں۔',
      placeholderCol: 'پلیس ہولڈر',
      categoryCol: 'قسم',
      originalCol: 'اصل قدر',
      hitsCol: 'تعداد',
      restoreTitle: 'اے آئی جواب مقامی طور پر بحال کریں',
      restoreSubtitle: 'اے آئی کا جواب یہاں پیسٹ کریں جس میں [EMAIL_1] یا [CNIC_1] شامل ہوں اور ایک کلک میں اصل قدریں واپس حاصل کریں۔',
      restoreInputPlaceholder: 'اے آئی اسسٹنٹ کا جواب یہاں پیسٹ کریں...',
      restoreOutputLabel: 'بحال شدہ آؤٹ پٹ',
      restoredBadge: 'پلیس ہولڈرز بحال ہوئے',
      unresolvedNote: 'غیر حل شدہ پلیس ہولڈرز:',
    },
    table: {
      previewTitle: 'پارْس شدہ ٹیبل پیش نظارہ',
      csvTab: 'CSV (RFC 4180)',
      markdownTab: 'Markdown (GFM)',
      jsonTab: 'JSON',
      emptyPreview: 'کالمز دیکھنے اور CSV، Markdown یا JSON بنانے کے لیے اوپر ٹیبل پیسٹ کریں۔',
      owaspProtected: 'OWASP فارمولا سیل محفوظ کیے گئے',
    },
    footerNote: 'scrubpaste مکمل طور پر آپ کے براؤزر میں مقامی طور پر چلتا ہے۔ صفر ڈیٹا اپلوڈ، صفر ٹریکنگ۔',
  },
};
