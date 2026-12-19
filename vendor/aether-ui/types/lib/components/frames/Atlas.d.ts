import type { FrameArt } from './shared.js';
export declare const ATLAS_FRAMES: readonly [{
    readonly variant: "atlas-chart";
    readonly name: "经纬航图";
    readonly tags: readonly ["经纬线", "地图", "标尺"];
    readonly description: "双层经纬刻度环绕图面，四角用菱形交点定位，底边落在一枚罗盘针上。";
    readonly config: {
        readonly title: "区域分布态势";
        readonly subtitle: "REGIONAL ATLAS";
        readonly badge: "GIS";
        readonly primaryColor: "#6CF8FE";
        readonly secondaryColor: "#3388F9";
        readonly backgroundColor: "#031930";
        readonly cornerSize: 14;
    };
    readonly sample: "radar-map";
}, {
    readonly variant: "atlas-radar";
    readonly name: "极坐标雷达";
    readonly tags: readonly ["雷达", "方位", "弧形"];
    readonly description: "四角采用同心扇形刻度，两侧方位指针与流动的测距弧线呼应。";
    readonly config: {
        readonly title: "目标追踪总览";
        readonly subtitle: "RADAR TRACKING";
        readonly badge: "SCAN";
        readonly primaryColor: "#83FFBB";
        readonly secondaryColor: "#0DB993";
        readonly backgroundColor: "#021D1D";
        readonly cornerSize: 24;
    };
    readonly sample: "gauge";
}, {
    readonly variant: "atlas-optic";
    readonly name: "光学取景";
    readonly tags: readonly ["取景框", "光学", "监控"];
    readonly description: "分离式取景角标和细密的胶片齿孔围绕画幅，底部保留镜头刻度。";
    readonly config: {
        readonly title: "视频接入统计";
        readonly subtitle: "OPTICAL CHANNELS";
        readonly badge: "REC";
        readonly primaryColor: "#FFDA86";
        readonly secondaryColor: "#F88439";
        readonly backgroundColor: "#21170F";
        readonly cornerSize: 20;
    };
    readonly sample: "bars";
}, {
    readonly variant: "atlas-sonar";
    readonly name: "声呐舷窗";
    readonly tags: readonly ["波浪", "海洋", "声场"];
    readonly description: "波纹从标题下方穿过，圆弧舷窗两侧标注水深刻度，水波在底部汇聚。";
    readonly config: {
        readonly title: "海域声场监测";
        readonly subtitle: "SONAR CHANNEL";
        readonly badge: "ECHO";
        readonly primaryColor: "#61F2FF";
        readonly secondaryColor: "#3355ED";
        readonly backgroundColor: "#041432";
        readonly cornerSize: 26;
    };
    readonly sample: "waveform";
}, {
    readonly variant: "atlas-flight";
    readonly name: "领航双翼";
    readonly tags: readonly ["航线", "导航", "飞行"];
    readonly description: "航向指示器嵌入上沿，分段翼线向中央收拢，在下沿形成悬浮的双翼底托。";
    readonly config: {
        readonly title: "空域流量分析";
        readonly subtitle: "FLIGHT DENSITY";
        readonly badge: "AIR";
        readonly primaryColor: "#ACDDFF";
        readonly secondaryColor: "#3D82FC";
        readonly backgroundColor: "#081731";
        readonly cornerSize: 18;
    };
    readonly sample: "area";
}, {
    readonly variant: "atlas-stars";
    readonly name: "星座穹顶";
    readonly tags: readonly ["星云", "星图", "天文"];
    readonly description: "非对称星座连线与纤细的双曲线相映，微光沿紫色穹顶划过。";
    readonly config: {
        readonly title: "卫星运行概况";
        readonly subtitle: "STELLAR NETWORK";
        readonly badge: "SAT";
        readonly primaryColor: "#E3C1FF";
        readonly secondaryColor: "#9754FF";
        readonly backgroundColor: "#180C37";
        readonly cornerSize: 22;
    };
    readonly sample: "kpi-grid";
}];
export declare function AtlasArt({ variant, w, h, c, sw, p, s, bg, fill, glow, head, url, flow, spark }: FrameArt): import("react/jsx-runtime").JSX.Element | null;
