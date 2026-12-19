import type { MotionDrawingProps } from './types.js';
import type { ShowcaseLoaderVariant } from '../ShowcaseStates.js';
type Props = MotionDrawingProps & {
    variant: ShowcaseLoaderVariant;
};
export declare function ShowcaseLoader({ uid, variant, primaryColor: a, secondaryColor: b, animated, animationSpeed, progress, determinate }: Props): import("react/jsx-runtime").JSX.Element;
export {};
