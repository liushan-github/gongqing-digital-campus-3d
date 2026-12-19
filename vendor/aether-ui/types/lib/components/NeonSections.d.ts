import type { Brushes } from './SceneSections.js';
export declare const NEON_SECTIONS: {
    variant: `section-${"warp" | "quantum" | "biosphere" | "fusion" | "abyss" | "velocity" | "astrolabe" | "twin"}`;
    name: string;
    description: string;
    tags: string[];
    config: {
        text: string;
        subtext: string;
        primaryColor: "#66F5FF" | "#EEADFF" | "#A8FF91" | "#FFE493" | "#75FFEE" | "#FFA6BB" | "#FFE8AD" | "#D4EEFF";
        secondaryColor: "#2464FF" | "#763CFF" | "#00BA91" | "#FF6329" | "#1477FC" | "#FF174D" | "#C78940" | "#5093F7";
        count: number;
        strokeWidth: number;
    };
}[];
type Variant = typeof NEON_SECTIONS[number]['variant'];
export declare function isNeonSection(variant: string): variant is Variant;
export declare function drawNeonSection(variant: Variant, b: Brushes): {
    left: number;
    right: number;
    mid: number;
    align: "center";
    art: import("react/jsx-runtime").JSX.Element;
} | {
    left: number;
    right: number;
    mid: number;
    art: import("react/jsx-runtime").JSX.Element;
    align?: undefined;
} | {
    left: number;
    right: number;
    mid: number;
    align: "right";
    art: import("react/jsx-runtime").JSX.Element;
};
export {};
