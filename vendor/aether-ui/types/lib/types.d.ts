import type { MotionVariant } from "./motionStyles.js";
export type ComponentCategory = 'data-chart' | 'chart-frame' | 'header-frame' | 'decoration' | 'loading' | 'empty';
export type DataChartVariant = import('./components/frames/shared.js').FrameSample;
export interface DataChartConfig {
    primaryColor: string;
    secondaryColor: string;
    metricValue: string;
    metricUnit: string;
    trend: string;
    series: string;
    comparison?: string;
    weights?: string;
    labels: string;
    secondValue?: string;
    thirdValue?: string;
    captions?: string;
    animated: boolean;
    animationSpeed: number;
}
export type ChartFrameVariant = import('./components/frames/catalog.js').AdvancedFrameVariant | 'chamfer' | 'brackets' | 'cyber-tab' | 'optic-grid' | 'segmented' | 'holo-card' | 'circuit' | 'notched' | 'section-ledger';
export type HeaderFrameVariant = (typeof import('./components/AdvancedHeaders.js').ADVANCED_HEADERS)[number]['variant'] | 'command' | 'orbital' | 'prism' | 'minimal-rail' | 'cyber-bridge' | 'split-horizon' | 'signal-deck' | 'facet-wing' | 'offset-ribbon';
export type DecorationVariant = (typeof import('./components/AdvancedSections.js').ADVANCED_SECTIONS)[number]['variant'] | import('./components/ornaments/catalog.js').OrnamentVariant | 'section-rail' | 'section-tab';
export type LoadingVariant = 'orbital' | 'radar' | 'hex-matrix' | 'dna-wave' | 'core-reactor' | 'quantum-cube' | 'signal-bars' | 'pulse-dots' | 'segmented-ring' | 'comet-ring' | 'dot-orbit' | 'segment-rail' | 'stripe-rail' | MotionVariant;
export type EmptyVariant = import('./components/ShowcaseStates.js').ShowcaseEmptyVariant | 'no-data' | 'signal-lost' | 'awaiting-data' | 'filtered-out';
export interface EmptyConfig extends BaseDvConfig {
    showText?: boolean;
    title: string;
    description: string;
    code: string;
    showAction: boolean;
    actionText: string;
    compact: boolean;
    size: number;
}
export interface BaseDvConfig {
    primaryColor: string;
    secondaryColor: string;
    animated: boolean;
    animationSpeed: number;
    glowIntensity: number;
}
export interface ChartFrameConfig extends BaseDvConfig {
    backgroundColor: string;
    backgroundOpacity: number;
    strokeWidth: number;
    cornerSize: number;
    padding: number;
    showHeader: boolean;
    headingMark?: keyof typeof import('./components/frames/shared.js').FRAME_MARKS;
    title: string;
    subtitle: string;
    badge: string;
    showScanline: boolean;
    loading: boolean;
    loadingText: string;
    loadingVariant: LoadingVariant;
    empty: boolean;
    emptyVariant: EmptyVariant;
    emptyShowText?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
}
export interface HeaderFrameConfig extends BaseDvConfig {
    backgroundColor: string;
    title: string;
    subtitle: string;
    leftText: string;
    rightText: string;
    statusText: string;
    showStatus: boolean;
    showTime: boolean;
    strokeWidth: number;
    height: number;
    titleSize: number;
}
export interface DecorationConfig extends BaseDvConfig {
    showText?: boolean;
    text: string;
    subtext: string;
    strokeWidth: number;
    count: number;
    reverse: boolean;
    scale: number;
}
export interface LoadingConfig extends BaseDvConfig {
    size: number;
    text: string;
    showText: boolean;
    strokeWidth: number;
    progress?: number;
    showProgress: boolean;
}
export type AnyComponentConfig = DataChartConfig | ChartFrameConfig | HeaderFrameConfig | DecorationConfig | LoadingConfig | EmptyConfig;
export interface ThemePreset {
    id: string;
    name: string;
    cnName: string;
    primaryColor: string;
    secondaryColor: string;
    backgroundColor: string;
    accentDesc: string;
}
export declare const THEME_PRESETS: ThemePreset[];
export type ConfigFieldType = 'color' | 'range' | 'boolean' | 'text' | 'select';
export interface ConfigFieldSchema {
    key: string;
    label: string;
    type: ConfigFieldType;
    group: '外观色彩' | '几何尺寸' | '文案内容' | '动效与状态';
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    options?: {
        label: string;
        value: string;
    }[];
}
export interface ComponentMeta {
    id: string;
    componentName: string;
    cnName: string;
    category: ComponentCategory;
    variant: DataChartVariant | ChartFrameVariant | HeaderFrameVariant | DecorationVariant | LoadingVariant | EmptyVariant;
    description: string;
    tags: string[];
    defaultSize: {
        width: number;
        height: number;
    };
    defaultConfig: Record<string, unknown>;
    schema: ConfigFieldSchema[];
}
export interface DashboardModuleSpec {
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    chartType: DataChartVariant;
    frameVariant: ChartFrameVariant;
    metricValue: string;
    metricUnit: string;
    trend: string;
}
export interface DashboardScenario {
    animationSpeed?: number;
    id: string;
    name: string;
    industry: string;
    themeId: string;
    headerVariant: HeaderFrameVariant;
    headerTitle: string;
    headerSubtitle: string;
    leftText: string;
    rightText: string;
    statusText: string;
    defaultFrameVariant: ChartFrameVariant;
    decorationVariant: DecorationVariant;
    loadingVariant: LoadingVariant;
    modules: DashboardModuleSpec[];
}
