import { type ReactNode } from 'react';
import { type ThemePreset } from './types.js';
export interface DvThemeProviderProps {
    /** A preset ID or custom palette. Pass null to use each component's own colors. */
    theme?: string | ThemePreset | null;
    children?: ReactNode;
}
export declare function DvThemeProvider({ theme, children }: DvThemeProviderProps): import("react/jsx-runtime").JSX.Element;
export declare function useDvTheme(): ThemePreset | null;
type ComponentPalette = Pick<ThemePreset, 'primaryColor' | 'secondaryColor'> & {
    backgroundColor?: string;
};
export declare function resolveThemedConfig<T extends ComponentPalette>(defaults: T, config: Partial<T> | undefined, theme: ThemePreset | null): T;
export {};
