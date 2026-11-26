import type {
  CleanedUrlRecord,
  UrlCleanerOptions,
  UrlCleanResult,
} from './types';

export const DEFAULT_URL_CLEANER_OPTIONS: UrlCleanerOptions = {
  stripKnownTrackers: true,
  stripUtmParams: true,
  sortQueryParams: false,
  preserveHash: true,
  customStripParams: [],
};

const KNOWN_TRACKER_PARAMS = new Set<string>([
  'fbclid',
  'gclid',
  'dclid',
  'gbraid',
  'wbraid',
  'mc_cid',
  'mc_eid',
  'igsh',
  'igshid',
  'si',
  'ref',
  'ref_src',
  'ref_url',
  'ref_campaign',
  'yclid',
  'msclkid',
  'twclid',
  'ttclid',
  'spm',
  'vero_id',
  'vero_conv',
  'hsctatracking',
  '_hsenc',
  '_hsmi',
  'mkt_tok',
  'oly_enc_id',
  'oly_anon_id',
  'rb_clickid',
  'wickedid',
  'epik',
  'scid',
  'srsltid',
  'trk',
  'trkcampaign',
  'trkid',
  'lipi',
  'licu',
  'icid',
  'cmpid',
  'ncid',
  's_kwcid',
  'ef_id',
  'zanpid',
  'awc',
  'cjevent',
  'irclickid',
  'clickid',
  'fb_action_ids',
  'fb_action_types',
  'fb_source',
  'ga_source',
  'ga_medium',
  'ga_campaign',
  'ga_term',
  'ga_content',
  'pk_campaign',
  'pk_kwd',
  'pk_source',
  'pk_medium',
  'mtm_source',
  'mtm_medium',
  'mtm_campaign',
  'mtm_keyword',
  'mtm_content',
  'hsa_acc',
  'hsa_cam',
  'hsa_grp',
  'hsa_ad',
  'hsa_src',
  'hsa_net',
  'hsa_ver',
  'hsa_la',
  'hsa_ol',
  'hsa_kw',
  'hsa_mt',
  'hsa_tgt',
]);

const URL_MATCH_REGEX = /https?:\/\/[^\s<>"'`]+/gi;

function splitTrailingPunctuation(rawUrl: string): {
  core: string;
  trailing: string;
} {
  let core = rawUrl;
  let trailing = '';

  while (core.length > 0) {
    const last = core[core.length - 1];
    if (/[.,;:!?]/.test(last)) {
      trailing = last + trailing;
      core = core.slice(0, -1);
      continue;
    }

    if (last === ')' || last === ']' || last === '}') {
      const opener = last === ')' ? '(' : last === ']' ? '[' : '{';
      let opens = 0;
      let closes = 0;
      for (const ch of core) {
        if (ch === opener) opens += 1;
        if (ch === last) closes += 1;
      }
      if (closes > opens) {
        trailing = last + trailing;
        core = core.slice(0, -1);
        continue;
      }
    }

    break;
  }

  return { core, trailing };
}

function shouldStripParam(
  paramKey: string,
  options: UrlCleanerOptions,
  customSet: Set<string>,
): boolean {
  const lower = paramKey.toLowerCase();
  if (customSet.has(lower)) {
    return true;
  }
  if (options.stripUtmParams && lower.startsWith('utm_')) {
    return true;
  }
  if (options.stripKnownTrackers && KNOWN_TRACKER_PARAMS.has(lower)) {
    return true;
  }
  return false;
}

export function cleanSingleUrl(
  rawUrl: string,
  partialOptions: Partial<UrlCleanerOptions> = {},
): CleanedUrlRecord {
  const options: UrlCleanerOptions = {
    ...DEFAULT_URL_CLEANER_OPTIONS,
    ...partialOptions,
  };
  const customSet = new Set(
    options.customStripParams
      .map((param) => param.trim().toLowerCase())
      .filter(Boolean),
  );

  try {
    const hadExplicitRootSlash = /^https?:\/\/[^/?#]+\//i.test(rawUrl);
    const parsed = new URL(rawUrl);
    const removedParams: string[] = [];
    const keptEntries: Array<[string, string]> = [];

    for (const [key, value] of parsed.searchParams.entries()) {
      if (shouldStripParam(key, options, customSet)) {
        removedParams.push(key);
      } else {
        keptEntries.push([key, value]);
      }
    }

    if (options.sortQueryParams) {
      keptEntries.sort((a, b) => a[0].localeCompare(b[0]));
    }

    const nextParams = new URLSearchParams();
    for (const [key, value] of keptEntries) {
      nextParams.append(key, value);
    }

    const nextSearch = nextParams.toString();
    parsed.search = nextSearch ? `?${nextSearch}` : '';

    if (!options.preserveHash) {
      parsed.hash = '';
    }

    let cleaned = parsed.toString();
    if (
      !hadExplicitRootSlash &&
      parsed.pathname === '/' &&
      !parsed.search &&
      !parsed.hash &&
      cleaned.endsWith('/')
    ) {
      cleaned = cleaned.slice(0, -1);
    }

    return {
      original: rawUrl,
      cleaned,
      removedParams,
    };
  } catch {
    return {
      original: rawUrl,
      cleaned: rawUrl,
      removedParams: [],
    };
  }
}

export function cleanUrlsInText(
  input: string,
  partialOptions: Partial<UrlCleanerOptions> = {},
): UrlCleanResult {
  const options: UrlCleanerOptions = {
    ...DEFAULT_URL_CLEANER_OPTIONS,
    ...partialOptions,
  };

  if (!input) {
    return {
      output: '',
      records: [],
      stats: {
        urlsFound: 0,
        urlsModified: 0,
        paramsRemoved: 0,
      },
    };
  }

  const records: CleanedUrlRecord[] = [];
  let urlsModified = 0;
  let paramsRemoved = 0;

  const output = input.replace(URL_MATCH_REGEX, (match) => {
    const { core, trailing } = splitTrailingPunctuation(match);
    const record = cleanSingleUrl(core, options);
    records.push(record);

    if (record.cleaned !== record.original) {
      urlsModified += 1;
    }
    paramsRemoved += record.removedParams.length;

    return `${record.cleaned}${trailing}`;
  });

  return {
    output,
    records,
    stats: {
      urlsFound: records.length,
      urlsModified,
      paramsRemoved,
    },
  };
}
