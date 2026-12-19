import type { FrameArt } from './shared.js';
export declare const MECHA_FRAMES: readonly [{
    readonly variant: "mecha-hive";
    readonly name: "蜂巢能源";
    readonly tags: readonly ["六边形", "电池", "储能"];
    readonly description: "蜂巢纹理沿标题渐隐，六角能量节点与底部充电槽相接。";
    readonly config: {
        readonly title: "储能单元负荷";
        readonly subtitle: "ENERGY CELLS";
        readonly badge: "BMS";
        readonly primaryColor: "#99FFA8";
        readonly secondaryColor: "#05B99A";
        readonly backgroundColor: "#031B19";
        readonly cornerSize: 22;
    };
    readonly sample: "bars";
}, {
    readonly variant: "mecha-vault";
    readonly name: "黑金铆舱";
    readonly tags: readonly ["铆钉", "金属", "精工"];
    readonly description: "四枚金属铆钉锁定深色护板，金色车削倒角与内凹铭牌相互呼应。";
    readonly config: {
        readonly title: "精密产线概况";
        readonly subtitle: "FACTORY INDEX";
        readonly badge: "A01";
        readonly primaryColor: "#FFE2A0";
        readonly secondaryColor: "#DB8E32";
        readonly backgroundColor: "#191615";
        readonly cornerSize: 14;
    };
    readonly sample: "kpi-grid";
}, {
    readonly variant: "mecha-alert";
    readonly name: "赤焰警戒";
    readonly tags: readonly ["警示带", "安全", "报警"];
    readonly description: "对角布置的警示带配合双侧灯带，分隔线留出三道警戒刻痕。";
    readonly config: {
        readonly title: "设备异常波形";
        readonly subtitle: "FAULT DETECTION";
        readonly badge: "WARN";
        readonly primaryColor: "#FF7960";
        readonly secondaryColor: "#F72756";
        readonly backgroundColor: "#240817";
        readonly cornerSize: 20;
    };
    readonly sample: "waveform";
}, {
    readonly variant: "mecha-wafer";
    readonly name: "晶圆引脚";
    readonly tags: readonly ["芯片", "焊盘", "计算"];
    readonly description: "圆角封装外露金属引脚，精细走线在上下两道总线处汇合。";
    readonly config: {
        readonly title: "计算资源占用";
        readonly subtitle: "PROCESSOR LOAD";
        readonly badge: "GPU";
        readonly primaryColor: "#A9C6FF";
        readonly secondaryColor: "#8054FF";
        readonly backgroundColor: "#0C1230";
        readonly cornerSize: 18;
    };
    readonly sample: "area";
}, {
    readonly variant: "mecha-turbo";
    readonly name: "竞速风道";
    readonly tags: readonly ["赛车", "方格旗", "仪表"];
    readonly description: "斜切扰流板延伸至右侧通风槽，顶部方格旗与底部加速线形成对角。";
    readonly config: {
        readonly title: "动力系统效率";
        readonly subtitle: "POWER TRAIN";
        readonly badge: "RPM";
        readonly primaryColor: "#FFD641";
        readonly secondaryColor: "#FF541B";
        readonly backgroundColor: "#20100C";
        readonly cornerSize: 26;
    };
    readonly sample: "gauge";
}, {
    readonly variant: "mecha-armor";
    readonly name: "深蓝装甲";
    readonly tags: readonly ["分层装甲", "折翼", "驾驶舱"];
    readonly description: "蓝色棱面装甲扣合四角，双向箭阵沿导光槽收拢至底部中央。";
    readonly config: {
        readonly title: "园区设备分布";
        readonly subtitle: "SITE NETWORK";
        readonly badge: "MAP";
        readonly primaryColor: "#59F1FF";
        readonly secondaryColor: "#2475FF";
        readonly backgroundColor: "#03152D";
        readonly cornerSize: 24;
    };
    readonly sample: "radar-map";
}];
export declare function MechaArt({ variant, w, h, c, sw, p, s, bg, fill, glow, head, id, url, flow, spark }: FrameArt): import("react/jsx-runtime").JSX.Element | null;
