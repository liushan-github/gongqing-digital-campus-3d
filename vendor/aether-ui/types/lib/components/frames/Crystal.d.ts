import type { FrameArt } from './shared.js';
export declare const CRYSTAL_FRAMES: readonly [{
    readonly variant: "crystal-wings";
    readonly name: "冰晶折翼";
    readonly tags: readonly ["蓝冰", "对称", "棱镜"];
    readonly description: "冰蓝折翼沿边框两肩展开，双层导光条在底部汇入菱形晶石。";
    readonly config: {
        readonly title: "区域客流趋势";
        readonly subtitle: "VISITOR TRENDS";
        readonly badge: "LIVE";
        readonly primaryColor: "#76F5FF";
        readonly secondaryColor: "#2871FF";
        readonly backgroundColor: "#041734";
        readonly cornerSize: 20;
    };
    readonly sample: "area";
}, {
    readonly variant: "crystal-float";
    readonly name: "悬浮镜面";
    readonly tags: readonly ["玻璃", "薄荷绿", "圆角"];
    readonly description: "通透圆角玻璃叠在一层薄荷色悬浮底座上，左侧镜面折射细光。";
    readonly config: {
        readonly title: "园区能耗概览";
        readonly subtitle: "CAMPUS ENERGY";
        readonly badge: "TODAY";
        readonly primaryColor: "#7CFFDA";
        readonly secondaryColor: "#0BA4AC";
        readonly backgroundColor: "#061F2F";
        readonly cornerSize: 24;
    };
    readonly sample: "kpi-grid";
}, {
    readonly variant: "crystal-tide";
    readonly name: "潮汐波廊";
    readonly tags: readonly ["海洋", "光带", "波浪"];
    readonly description: "用交织的透明浪带和多根细光丝勾勒水面，标题下方以浅弧过渡。";
    readonly config: {
        readonly title: "近海潮位变化";
        readonly subtitle: "OCEAN TIDES";
        readonly badge: "24H";
        readonly primaryColor: "#50E5FF";
        readonly secondaryColor: "#446AFF";
        readonly backgroundColor: "#04142F";
        readonly cornerSize: 14;
    };
    readonly sample: "waveform";
}, {
    readonly variant: "crystal-orbit";
    readonly name: "珠光星环";
    readonly tags: readonly ["银河", "星球", "环轨"];
    readonly description: "一颗珠光行星悬在半透明星环前方，两侧星链环抱深色面板。";
    readonly config: {
        readonly title: "卫星覆盖范围";
        readonly subtitle: "SATELLITE LINKS";
        readonly badge: "GEO";
        readonly primaryColor: "#FFB9F1";
        readonly secondaryColor: "#8260F9";
        readonly backgroundColor: "#191031";
        readonly cornerSize: 30;
    };
    readonly sample: "radar-map";
}, {
    readonly variant: "crystal-gilt";
    readonly name: "鎏金典藏";
    readonly tags: readonly ["金色", "双线", "扇纹"];
    readonly description: "对角扇纹、香槟金双线与细小菱形铆点围合出深色琥珀面板。";
    readonly config: {
        readonly title: "集团营收排行";
        readonly subtitle: "REVENUE RANK";
        readonly badge: "YTD";
        readonly primaryColor: "#FFE6A5";
        readonly secondaryColor: "#CF7930";
        readonly backgroundColor: "#23171B";
        readonly cornerSize: 16;
    };
    readonly sample: "bars";
}, {
    readonly variant: "crystal-amethyst";
    readonly name: "紫晶棱堡";
    readonly tags: readonly ["紫晶", "多面体", "非对称"];
    readonly description: "非对称切口嵌入紫色多面晶体，折射光自左肩斜向右下方延展。";
    readonly config: {
        readonly title: "算力资源利用率";
        readonly subtitle: "COMPUTE CAPACITY";
        readonly badge: "GPU";
        readonly primaryColor: "#BEBDFF";
        readonly secondaryColor: "#963BFF";
        readonly backgroundColor: "#140D30";
        readonly cornerSize: 26;
    };
    readonly sample: "gauge";
}];
export declare function CrystalArt({ variant, w, h, c, sw, p, s, bg, fill, glow, head, id, url, flow, spark }: FrameArt): import("react/jsx-runtime").JSX.Element | null;
