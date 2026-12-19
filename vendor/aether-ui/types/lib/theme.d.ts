import { type ThemePreset } from './types.js';
export declare function getMatchingThemePreset(theme: ThemePreset): ThemePreset | undefined;
/** Shared CSS variables for dashboard surfaces and data graphics. */
export declare function getThemeTokens(theme: ThemePreset): {
    '--dv-accent': string;
    '--dv-secondary': string;
    '--dv-surface': string;
    '--dv-text': string;
    '--dv-muted': string;
    '--dv-border': string;
};
