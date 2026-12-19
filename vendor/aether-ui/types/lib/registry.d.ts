import { type ChartChoice } from './chartExamples.js';
import { ComponentCategory, ComponentMeta, type ThemePreset } from './types.js';
export declare const CATEGORY_META: Record<ComponentCategory, {
    label: string;
    enLabel: string;
    countDesc: string;
}>;
export declare function isSectionHeading(meta: ComponentMeta): boolean;
export declare function componentLabel(meta: ComponentMeta): string;
export declare const COMPONENT_REGISTRY: ComponentMeta[];
export declare function tsxExportName(meta: ComponentMeta): string;
export declare function tsxLiteral(value: unknown, spaces?: number): string;
export declare function generateTsxCode(meta: ComponentMeta, config: Record<string, unknown>, activeTheme?: ThemePreset | null, chart?: ChartChoice): string;
export declare function generateJsonConfig(meta: ComponentMeta, config: Record<string, unknown>): string;
