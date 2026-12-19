import type { MotionDrawingProps } from './types.js';
export declare const ringProgressStyles: readonly [{
    readonly id: "ring-progress-citron-sectors";
    readonly name: "柠黄分段环";
    readonly row: 2;
    readonly column: 5;
    readonly primaryColor: "#e9dd55";
    readonly secondaryColor: "#9dac40";
    readonly progress: 44;
    readonly description: "十段窄环以直切缝分隔，亮黄色扇区逐段覆盖暗色底轨。";
}, {
    readonly id: "ring-progress-aqua-beads";
    readonly name: "水蓝圆珠环";
    readonly row: 2;
    readonly column: 9;
    readonly primaryColor: "#82e5ea";
    readonly secondaryColor: "#408e9c";
    readonly progress: 65;
    readonly description: "十颗等径圆珠围成一环，亮起的珠面从冰蓝渐变到青色。";
}, {
    readonly id: "ring-progress-azure-petals";
    readonly name: "蓝色椭圆瓣";
    readonly row: 3;
    readonly column: 1;
    readonly primaryColor: "#3898f4";
    readonly secondaryColor: "#15538e";
    readonly progress: 23;
    readonly description: "十片椭圆沿圆周切向排列，亮蓝进度从底端向右上方展开。";
}, {
    readonly id: "ring-progress-coral-grid";
    readonly name: "珊瑚同心扇格";
    readonly row: 3;
    readonly column: 2;
    readonly primaryColor: "#f85e42";
    readonly secondaryColor: "#a43425";
    readonly progress: 85;
    readonly description: "三道同心环与十二条径向切线组合，外圈比内圈更亮。";
}, {
    readonly id: "ring-progress-cyan-arc";
    readonly name: "冰青圆头弧";
    readonly row: 3;
    readonly column: 7;
    readonly primaryColor: "#6ae5f4";
    readonly secondaryColor: "#329cab";
    readonly progress: 85;
    readonly description: "饱满的圆头亮弧压在纤细暗轨上，缺口随完成度缩小。";
}, {
    readonly id: "ring-progress-mint-capsules";
    readonly name: "薄荷胶囊环";
    readonly row: 4;
    readonly column: 2;
    readonly primaryColor: "#72e6d5";
    readonly secondaryColor: "#20766d";
    readonly progress: 44;
    readonly description: "十四枚短胶囊首尾排列，圆润的边缘之间保留细缝。";
}, {
    readonly id: "ring-progress-dot-matrix";
    readonly name: "放射点阵环";
    readonly row: 4;
    readonly column: 3;
    readonly primaryColor: "#87baf2";
    readonly secondaryColor: "#396ba7";
    readonly progress: 85;
    readonly description: "七十二颗蓝点排成圆形点阵，由内向外逐渐增大，中央留出读数。";
}, {
    readonly id: "ring-progress-amber-flare";
    readonly name: "琥珀星芒环";
    readonly row: 4;
    readonly column: 5;
    readonly primaryColor: "#ffad39";
    readonly secondaryColor: "#288c82";
    readonly progress: 23;
    readonly description: "琥珀色弧段沿青色轨道前进，末端叠有星芒和柔光。";
}, {
    readonly id: "ring-progress-broken-orbits";
    readonly name: "三层错位弧";
    readonly row: 4;
    readonly column: 6;
    readonly primaryColor: "#59a6f4";
    readonly secondaryColor: "#a8d9fc";
    readonly progress: 23;
    readonly description: "内外装饰弧与移动的中间进度弧错开，每层都带有独立短线。";
}, {
    readonly id: "ring-progress-ice-wedge";
    readonly name: "冰白指示扇";
    readonly row: 4;
    readonly column: 8;
    readonly primaryColor: "#ddf5ff";
    readonly secondaryColor: "#7b888d";
    readonly progress: 22;
    readonly description: "细线标出已完成的范围，前端加宽为醒目的冰白色扇面。";
}, {
    readonly id: "ring-progress-blue-ticks";
    readonly name: "蓝阶刻度环";
    readonly row: 4;
    readonly column: 9;
    readonly primaryColor: "#5ca9f1";
    readonly secondaryColor: "#285675";
    readonly progress: 85;
    readonly description: "二十四枚径向刻度围住读数，亮面从深蓝过渡到天蓝。";
}];
export declare function RingProgressDrawing(props: MotionDrawingProps): import("react/jsx-runtime").JSX.Element;
