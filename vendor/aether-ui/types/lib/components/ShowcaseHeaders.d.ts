import type { ComponentProps } from 'react';
import type { NeonHeader } from './NeonHeaders.js';
export declare const SHOWCASE_HEADERS: readonly [{
    variant: "tempest";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "loong";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "glacier";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "synth";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "hivecore";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}, {
    variant: "emerald";
    name: string;
    tags: string[];
    description: string;
    config: {
        primaryColor: string;
        secondaryColor: string;
        backgroundColor: string;
        title: string;
        subtitle: string;
        titleSize: number;
        height: number;
        leftText: string;
        rightText: string;
        showStatus: boolean;
        showTime: boolean;
    };
}];
type Variant = typeof SHOWCASE_HEADERS[number]['variant'];
type Props = Omit<ComponentProps<typeof NeonHeader>, 'variant'> & {
    variant: Variant;
};
export declare function ShowcaseHeader({ variant, config, id, w, l, c, sw, glow, url, flow, star, glowLine }: Props): import("react/jsx-runtime").JSX.Element;
export {};
