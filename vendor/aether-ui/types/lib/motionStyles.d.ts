import { ringLoaderStyles } from './components/reference-loaders/ringLoaders.js';
import { ringProgressStyles } from './components/reference-loaders/ringProgress.js';
import { linearProgressStyles } from './components/reference-loaders/linearProgress.js';
import type { MotionSpec } from './components/reference-loaders/types.js';
export declare const MOTION_CATEGORIES: {
    readonly 'ring-loading': {
        readonly name: "环形加载";
        readonly component: "DvRingLoader";
    };
    readonly 'ring-progress': {
        readonly name: "环形进度";
        readonly component: "DvRingProgress";
    };
    readonly 'linear-progress': {
        readonly name: "横向进度条";
        readonly component: "DvLinearProgress";
    };
};
export type MotionCategory = keyof typeof MOTION_CATEGORIES;
export type RingLoaderVariant = (typeof ringLoaderStyles)[number]['id'];
export type RingProgressVariant = (typeof ringProgressStyles)[number]['id'];
export type LinearProgressVariant = (typeof linearProgressStyles)[number]['id'];
interface VariantByCategory {
    'ring-loading': RingLoaderVariant;
    'ring-progress': RingProgressVariant;
    'linear-progress': LinearProgressVariant;
}
export type MotionVariant = VariantByCategory[MotionCategory];
export type MotionStyle<Category extends MotionCategory = MotionCategory> = {
    [Group in Category]: MotionSpec & {
        category: Group;
        id: VariantByCategory[Group];
    };
}[Category];
export declare const MOTION_STYLES: readonly MotionStyle[];
export declare function getMotionStyle(variant: string): MotionStyle | undefined;
export declare function getMotionStyles<Category extends MotionCategory>(category: Category): readonly MotionStyle<Category>[];
export {};
