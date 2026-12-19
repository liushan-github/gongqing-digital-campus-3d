import type { Brushes } from './SceneSections.js';
export declare const SHOWCASE_SECTIONS: {
    variant: `section-${"tempest" | "loong" | "glacier" | "synth" | "hivecore" | "emerald"}`;
    name: string;
    description: string;
    tags: string[];
    config: {
        text: string;
        subtext: string;
        primaryColor: string;
        secondaryColor: string;
        count: number;
        strokeWidth: number;
    };
}[];
type Variant = typeof SHOWCASE_SECTIONS[number]['variant'];
export declare function isShowcaseSection(variant: string): variant is Variant;
export declare function drawShowcaseSection(variant: Variant, b: Brushes): {
    left: number;
    right: number;
    mid: number;
    art: import("react/jsx-runtime").JSX.Element;
    align?: undefined;
} | {
    left: number;
    right: number;
    mid: number;
    align: "center";
    art: import("react/jsx-runtime").JSX.Element;
} | {
    left: number;
    right: number;
    mid: number;
    align: "right";
    art: import("react/jsx-runtime").JSX.Element;
};
export {};
