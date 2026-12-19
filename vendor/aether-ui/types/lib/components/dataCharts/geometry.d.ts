export declare function seriesGeometry(values: readonly number[], columns: boolean): {
    points: {
        x: number;
        y: number;
        value: number;
    }[];
    baseline: number;
    low: number;
    high: number;
};
export declare function curve(points: readonly {
    x: number;
    y: number;
}[]): string;
export declare function polar(radius: number, degrees: number): {
    x: number;
    y: number;
};
export declare function dialArc(radius: number, fraction: number): string;
