export declare function useElementSize<T extends HTMLElement = HTMLDivElement>(): {
    ref: import("react").RefObject<T | null>;
    width: number;
    height: number;
};
