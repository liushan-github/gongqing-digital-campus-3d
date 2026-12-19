import type { MotionDrawingProps } from './types.js';
export declare const ringLoaderStyles: readonly [...{
    id: "ring-load-tempest" | "ring-load-loong" | "ring-load-glacier" | "ring-load-synth" | "ring-load-hivecore" | "ring-load-emerald";
    name: "闪电蓄能环" | "云纹双龙璧" | "冰棱六芒轮" | "落日节拍器" | "蜂巢接力环" | "双轨翡翠星";
    progress: 62 | 76 | 38 | 54 | 43 | 86;
    row: number;
    column: number;
    primaryColor: "#91F6FF" | "#FFE394" | "#F2FDFF" | "#FF77D9" | "#FFE955" | "#84FFC4";
    secondaryColor: "#6741FF" | "#ED3929" | "#239DF9" | "#8040FF" | "#E48911" | "#00AD91";
    description: string;
}[], {
    readonly id: "ring-load-comet-arc";
    readonly name: "蓝弧彗尾";
    readonly row: 1;
    readonly column: 1;
    readonly primaryColor: "#2476C2";
    readonly secondaryColor: "#DDF6FF";
    readonly progress: 48;
    readonly description: "蓝色圆弧从透明渐亮，末端带一颗浅蓝圆珠。";
}, {
    readonly id: "ring-load-pink-spokes";
    readonly name: "粉紫十二辐条";
    readonly row: 1;
    readonly column: 2;
    readonly primaryColor: "#FA54C8";
    readonly secondaryColor: "#BD86C7";
    readonly progress: 65;
    readonly description: "十二根圆头辐条由深紫过渡到亮粉，文字和三点置于环下。";
}, {
    readonly id: "ring-load-jade-sectors";
    readonly name: "翡翠八瓣环";
    readonly row: 1;
    readonly column: 3;
    readonly primaryColor: "#75CE85";
    readonly secondaryColor: "#3A8149";
    readonly progress: 58;
    readonly description: "八块宽扇形围住内圈，细黑缝隙分隔逐瓣渐亮的翠绿环面。";
}, {
    readonly id: "ring-load-gold-beads";
    readonly name: "金色十二珠";
    readonly row: 1;
    readonly column: 4;
    readonly primaryColor: "#E6E88A";
    readonly secondaryColor: "#AC963D";
    readonly progress: 40;
    readonly description: "十二颗黄绿色圆点从暗到亮逐级放大，标出旋转方向。";
}, {
    readonly id: "ring-load-fine-ticks";
    readonly name: "冰蓝密刻星轨";
    readonly row: 1;
    readonly column: 5;
    readonly primaryColor: "#529DD1";
    readonly secondaryColor: "#D8F9FF";
    readonly progress: 72;
    readonly description: "密集短刻线构成细圈，四芒星沿刻度亮度的峰值移动。";
}, {
    readonly id: "ring-load-blue-arch";
    readonly name: "天蓝半环栅尺";
    readonly row: 1;
    readonly column: 6;
    readonly primaryColor: "#399DDD";
    readonly secondaryColor: "#E4FBFF";
    readonly progress: 70;
    readonly description: "天蓝长刻线沿半圆展开，尾端的浅色栅格贴合弧线。";
}, {
    readonly id: "ring-load-ember-blocks";
    readonly name: "橙红八舱星环";
    readonly row: 1;
    readonly column: 7;
    readonly primaryColor: "#F75B28";
    readonly secondaryColor: "#D24C25";
    readonly progress: 38;
    readonly description: "八块厚橙红环片由宽缝隔开，亮片外侧有细长横芒。";
}, {
    readonly id: "ring-load-green-core";
    readonly name: "荧绿核心刻环";
    readonly row: 1;
    readonly column: 8;
    readonly primaryColor: "#79DA5A";
    readonly secondaryColor: "#3E9736";
    readonly progress: 64;
    readonly description: "荧绿方刻度环绕柔光球心，外沿光点随环转动。";
}, {
    readonly id: "ring-load-blue-squares";
    readonly name: "蓝格白珠轨";
    readonly row: 1;
    readonly column: 9;
    readonly primaryColor: "#387CD3";
    readonly secondaryColor: "#EBF9FF";
    readonly progress: 55;
    readonly description: "细小蓝方格组成渐亮外圈，白色圆珠位于亮端。";
}, {
    readonly id: "ring-load-lagoon-loop";
    readonly name: "湖蓝渐层实环";
    readonly row: 2;
    readonly column: 1;
    readonly primaryColor: "#40D8E6";
    readonly secondaryColor: "#16738A";
    readonly progress: 62;
    readonly description: "连续的青蓝色宽环在深蓝与湖蓝间渐变，文字位于下方。";
}, {
    readonly id: "ring-load-amber-dust";
    readonly name: "琥珀双层星尘";
    readonly row: 2;
    readonly column: 2;
    readonly primaryColor: "#FFAA40";
    readonly secondaryColor: "#FFF1CE";
    readonly progress: 67;
    readonly description: "琥珀珠链叠加细密的外侧虚线，放大的链首带有十字闪光。";
}, {
    readonly id: "ring-load-spectrum-dial";
    readonly name: "六色指针仪";
    readonly row: 2;
    readonly column: 3;
    readonly primaryColor: "#327BFC";
    readonly secondaryColor: "#FF7435";
    readonly progress: 35;
    readonly description: "六段彩色环围住金属球形轴心，细白指针绕轴摆动。";
}, {
    readonly id: "ring-load-silver-arch";
    readonly name: "银白半环栅尺";
    readonly row: 2;
    readonly column: 4;
    readonly primaryColor: "#F1F0EC";
    readonly secondaryColor: "#A9AAB2";
    readonly progress: 53;
    readonly description: "银灰短刻格沿开口圆弧渐亮，内侧留出文字区域。";
}, {
    readonly id: "ring-load-dual-bezel";
    readonly name: "蓝栅琥珀内弧";
    readonly row: 2;
    readonly column: 6;
    readonly primaryColor: "#378BE2";
    readonly secondaryColor: "#F3B253";
    readonly progress: 60;
    readonly description: "外圈蓝色方形刻度与内圈琥珀色扫弧反向转动。";
}, {
    readonly id: "ring-load-silver-dust";
    readonly name: "银灰微点星轨";
    readonly row: 2;
    readonly column: 7;
    readonly primaryColor: "#B8D6E3";
    readonly secondaryColor: "#F2FFFF";
    readonly progress: 71;
    readonly description: "银蓝细点逐渐聚亮，在弧线尖端收束为白色十字星。";
}, {
    readonly id: "ring-load-indigo-dust";
    readonly name: "靛蓝双层星轨";
    readonly row: 2;
    readonly column: 8;
    readonly primaryColor: "#638DF0";
    readonly secondaryColor: "#E4ECFF";
    readonly progress: 57;
    readonly description: "内层蓝紫珠链带星形光点，外侧另有一圈极细暗点。";
}, {
    readonly id: "ring-load-aqua-comet";
    readonly name: "青色彗星珠串";
    readonly row: 3;
    readonly column: 3;
    readonly primaryColor: "#A3F1F1";
    readonly secondaryColor: "#54A5AD";
    readonly progress: 42;
    readonly description: "青色圆珠从微点渐次长大，彗头带横芒，中心保留双点。";
}, {
    readonly id: "ring-load-rounded-arc";
    readonly name: "蓝色圆头实弧";
    readonly row: 3;
    readonly column: 4;
    readonly primaryColor: "#61B5F8";
    readonly secondaryColor: "#1269B3";
    readonly progress: 34;
    readonly description: "粗蓝色圆头短弧贴着完整深蓝底轨移动。";
}, {
    readonly id: "ring-load-ice-spokes";
    readonly name: "冰蓝圆头辐条";
    readonly row: 3;
    readonly column: 5;
    readonly primaryColor: "#83AFD5";
    readonly secondaryColor: "#F8FDFF";
    readonly progress: 58;
    readonly description: "细长蓝灰辐条围成圆环，连续两根白色辐条突出亮端。";
}, {
    readonly id: "ring-load-lime-beads";
    readonly name: "荧黄珠环";
    readonly row: 3;
    readonly column: 6;
    readonly primaryColor: "#E0ED49";
    readonly secondaryColor: "#8B9A12";
    readonly progress: 61;
    readonly description: "荧黄圆点沿圆周由暗到明排列，亮端珠径略大。";
}, {
    readonly id: "ring-load-twin-arcs";
    readonly name: "蓝黄双弧轨道";
    readonly row: 3;
    readonly column: 8;
    readonly primaryColor: "#3487E6";
    readonly secondaryColor: "#CED75A";
    readonly progress: 68;
    readonly description: "外侧长蓝弧与短黄内弧各有渐隐尾迹，中心三点依次发亮。";
}, {
    readonly id: "ring-load-wire-sectors";
    readonly name: "钢蓝镂空扇舱";
    readonly row: 3;
    readonly column: 9;
    readonly primaryColor: "#899FB2";
    readonly secondaryColor: "#36567A";
    readonly progress: 47;
    readonly description: "十二块细线勾边的梯形扇舱在暗部透空，亮端显出钢蓝填色。";
}, {
    readonly id: "ring-load-capsule-chain";
    readonly name: "蓝色胶囊链";
    readonly row: 4;
    readonly column: 1;
    readonly primaryColor: "#3D98E6";
    readonly secondaryColor: "#C2E9FF";
    readonly progress: 54;
    readonly description: "宽短圆头链节构成开放的蓝色弧链，末节呈浅冰蓝色。";
}, {
    readonly id: "ring-load-jade-orbits";
    readonly name: "青绿双层巡航";
    readonly row: 4;
    readonly column: 4;
    readonly primaryColor: "#54D5C3";
    readonly secondaryColor: "#9EFFF1";
    readonly progress: 66;
    readonly description: "两圈细青绿轨道各携一束反向渐隐的弧光，外圈尖端带星芒。";
}, {
    readonly id: "ring-load-blue-fan";
    readonly name: "蓝色宽扇格环";
    readonly row: 4;
    readonly column: 7;
    readonly primaryColor: "#63BAFF";
    readonly secondaryColor: "#1D68B2";
    readonly progress: 60;
    readonly description: "宽扇格围成厚环，底部浅蓝高光逐格过渡到深蓝。";
}];
export declare function RingLoaderDrawing(props: MotionDrawingProps): import("react/jsx-runtime").JSX.Element;
