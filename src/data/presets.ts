import type { PluginPreset } from '../lib/types';

const presetModules = import.meta.glob<PluginPreset>('../../plugins/*.json', {
  eager: true,
  import: 'default',
});

export const COMMUNITY_PRESETS: PluginPreset[] = Object.values(presetModules)
  .filter(
    (item): item is PluginPreset =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.id === 'string' &&
      typeof item.name === 'string',
  )
  .sort((a, b) => a.name.localeCompare(b.name));
