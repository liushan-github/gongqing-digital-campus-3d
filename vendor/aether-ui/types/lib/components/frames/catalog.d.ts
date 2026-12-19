import { PRISM_FRAMES } from './Prism.js';
import { NEON_FRAMES } from './Neon.js';
export { NEON_FRAMES, PRISM_FRAMES };
export declare const ADVANCED_FRAMES: readonly [{
    readonly variant: "prism-tempest";
    readonly name: "脉冲电网";
    readonly tags: readonly ["磁暴雷霆", "电力", "机械", "闪电"];
    readonly description: "双侧电极锁紧嵌板，交错折线与蓝紫电弧沿着顶栏和底部导体穿行。";
    readonly config: {
        readonly title: "电压波动";
        readonly subtitle: "VOLTAGE RANGE";
        readonly badge: "V";
        readonly primaryColor: "#91F6FF";
        readonly secondaryColor: "#6741FF";
        readonly backgroundColor: "#0B1039";
        readonly cornerSize: 21;
    };
    readonly sample: "range-beam";
}, {
    readonly variant: "prism-loong";
    readonly name: "丹阙流云";
    readonly tags: readonly ["赤金龙脉", "国风", "回纹", "朱漆"];
    readonly description: "赤色漆面配重檐金线，云纹衬托日轮，四角嵌入贯穿式回纹与小金钉。";
    readonly config: {
        readonly title: "文化客流";
        readonly subtitle: "VISITOR PROFILE";
        readonly badge: "文旅";
        readonly primaryColor: "#FFE394";
        readonly secondaryColor: "#ED3929";
        readonly backgroundColor: "#321118";
        readonly cornerSize: 15;
    };
    readonly sample: "jade-fan";
}, {
    readonly variant: "prism-glacier";
    readonly name: "极昼冰原";
    readonly tags: readonly ["极地冰川", "冰川", "雪线", "雪山"];
    readonly description: "雪线在玻璃边缘起伏，山峰投下淡蓝阴影，角部的冰晶折射出明亮切面。";
    readonly config: {
        readonly title: "冰层剖面";
        readonly subtitle: "ICE PROFILE";
        readonly badge: "ICE";
        readonly primaryColor: "#F2FDFF";
        readonly secondaryColor: "#239DF9";
        readonly backgroundColor: "#071F3C";
        readonly cornerSize: 27;
    };
    readonly sample: "ridge-lines";
}, {
    readonly variant: "prism-synth";
    readonly name: "落日电台";
    readonly tags: readonly ["霓虹音浪", "霓虹", "棕榈", "日落"];
    readonly description: "分层日落和霓虹都市点亮弧形顶栏，两侧音轨刻度延伸到底部透视网格。";
    readonly config: {
        readonly title: "声道振幅";
        readonly subtitle: "STEREO PULSE";
        readonly badge: "L/R";
        readonly primaryColor: "#FF77D9";
        readonly secondaryColor: "#8040FF";
        readonly backgroundColor: "#1C0D37";
        readonly cornerSize: 26;
    };
    readonly sample: "stereo-pulse";
}, {
    readonly variant: "prism-hivecore";
    readonly name: "蜂窝机匣";
    readonly tags: readonly ["钛金蜂巢", "机甲", "蜂窝", "六边形"];
    readonly description: "黑钛金属压条、蜂窝通风孔与斜向警示纹形成工业外壳，两侧卡扣带有金色紧固件。";
    readonly config: {
        readonly title: "单元负载";
        readonly subtitle: "CELL LOAD";
        readonly badge: "HUB";
        readonly primaryColor: "#FFE955";
        readonly secondaryColor: "#E48911";
        readonly backgroundColor: "#15171E";
        readonly cornerSize: 16;
    };
    readonly sample: "hex-load";
}, {
    readonly variant: "prism-emerald";
    readonly name: "翡翠轨道舱";
    readonly tags: readonly ["翡翠星环", "天体", "轨迹", "星空"];
    readonly description: "双曲线边缘模拟舷窗轮廓，带环行星掠过星图，发光节点沿轨迹移动。";
    readonly config: {
        readonly title: "轨道里程";
        readonly subtitle: "ORBIT DISTANCE";
        readonly badge: "KM";
        readonly primaryColor: "#84FFC4";
        readonly secondaryColor: "#00AD91";
        readonly backgroundColor: "#001E22";
        readonly cornerSize: 29;
    };
    readonly sample: "orbit-rank";
}, {
    readonly variant: "neon-warp";
    readonly name: "跃迁翼舱";
    readonly tags: readonly ["深空跃迁", "光翼", "太空", "飞船"];
    readonly description: "两组升力翼片沿面板上缘张开，分段引擎在底部收拢成一条明亮的航迹。";
    readonly config: {
        readonly title: "供能构成";
        readonly subtitle: "POWER MIX";
        readonly badge: "PWR";
        readonly primaryColor: "#66F5FF";
        readonly secondaryColor: "#2464FF";
        readonly backgroundColor: "#031631";
        readonly cornerSize: 22;
    };
    readonly sample: "holo-pie";
}, {
    readonly variant: "neon-quantum";
    readonly name: "量子冰棱";
    readonly tags: readonly ["量子晶格", "棱镜", "折射", "紫晶"];
    readonly description: "对角的晶簇切开紫色玻璃面，两束光线在晶体之间穿行。";
    readonly config: {
        readonly title: "节点分布";
        readonly subtitle: "NODE DISTRIBUTION";
        readonly badge: "QNT";
        readonly primaryColor: "#EEADFF";
        readonly secondaryColor: "#763CFF";
        readonly backgroundColor: "#190D35";
        readonly cornerSize: 24;
    };
    readonly sample: "bubble-field";
}, {
    readonly variant: "neon-biosphere";
    readonly name: "叶脉光合";
    readonly tags: readonly ["万物共生", "森林", "生态", "叶片"];
    readonly description: "透亮的叶片沿弧形轮廓生长，分叉脉络接入绿色光带，适合生态与能源数据。";
    readonly config: {
        readonly title: "分区碳汇";
        readonly subtitle: "CARBON SINKS";
        readonly badge: "CO₂";
        readonly primaryColor: "#A8FF91";
        readonly secondaryColor: "#00BA91";
        readonly backgroundColor: "#042321";
        readonly cornerSize: 26;
    };
    readonly sample: "twin-columns";
}, {
    readonly variant: "neon-fusion";
    readonly name: "熔核反应舱";
    readonly tags: readonly ["聚变熔芯", "反应堆", "合金", "工业"];
    readonly description: "合金扣件压住两侧的高温导管，炽热的散热鳍片排列在底部聚变核心两侧。";
    readonly config: {
        readonly title: "输出功率";
        readonly subtitle: "POWER OUTPUT";
        readonly badge: "CORE";
        readonly primaryColor: "#FFE493";
        readonly secondaryColor: "#FF6329";
        readonly backgroundColor: "#291411";
        readonly cornerSize: 14;
    };
    readonly sample: "power-dial";
}, {
    readonly variant: "neon-abyss";
    readonly name: "蓝鲸回声";
    readonly tags: readonly ["深海潜航", "声呐", "鲸鱼", "海洋"];
    readonly description: "鲸群穿过青蓝声呐波纹。细光沿海浪移动，圆角玻璃外沿映出水下光束。";
    readonly config: {
        readonly title: "海域波幅";
        readonly subtitle: "WAVE AMPLITUDE";
        readonly badge: "SEA";
        readonly primaryColor: "#75FFEE";
        readonly secondaryColor: "#1477FC";
        readonly backgroundColor: "#031933";
        readonly cornerSize: 28;
    };
    readonly sample: "strata-wave";
}, {
    readonly variant: "neon-velocity";
    readonly name: "极速尾翼";
    readonly tags: readonly ["极速赛道", "赛车", "赛旗", "速度"];
    readonly description: "斜切边框、电光红尾翼和方格旗帜组合出冲线动势，右侧速度标沿直轨逐级收窄。";
    readonly config: {
        readonly title: "车队进度";
        readonly subtitle: "TEAM PROGRESS";
        readonly badge: "LAP";
        readonly primaryColor: "#FFA6BB";
        readonly secondaryColor: "#FF174D";
        readonly backgroundColor: "#260B1D";
        readonly cornerSize: 22;
    };
    readonly sample: "pace-lanes";
}, {
    readonly variant: "neon-astrolabe";
    readonly name: "黄道星盘";
    readonly tags: readonly ["黄金星盘", "天文", "星座", "时钟"];
    readonly description: "黄铜弧尺环抱四角，星座与菱形光标沿细金线延伸，底部嵌入一枚罗盘星。";
    readonly config: {
        readonly title: "时段分布";
        readonly subtitle: "HOURLY PROFILE";
        readonly badge: "24H";
        readonly primaryColor: "#FFE8AD";
        readonly secondaryColor: "#C78940";
        readonly backgroundColor: "#1E1922";
        readonly cornerSize: 28;
    };
    readonly sample: "polar-clock";
}, {
    readonly variant: "neon-twin";
    readonly name: "孪生云城";
    readonly tags: readonly ["数字孪生", "等距", "楼群", "方块"];
    readonly description: "悬浮的方块楼群立在透视网格上，白银金属立柱沿面板边缘排布。";
    readonly config: {
        readonly title: "机柜占用";
        readonly subtitle: "RACK USAGE";
        readonly badge: "IDC";
        readonly primaryColor: "#D4EEFF";
        readonly secondaryColor: "#5093F7";
        readonly backgroundColor: "#0C1E38";
        readonly cornerSize: 18;
    };
    readonly sample: "voxel-matrix";
}, {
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
}, {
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
}, {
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
export type AdvancedFrameVariant = typeof ADVANCED_FRAMES[number]['variant'];
export declare const FRAME_FAMILIES: {
    prism: string;
    neon: string;
    crystal: string;
    mecha: string;
    atlas: string;
    classic: string;
};
export type FrameFamily = keyof typeof FRAME_FAMILIES;
export declare const getFrameSpec: (variant: string) => {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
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
} | {
    readonly variant: "prism-tempest";
    readonly name: "脉冲电网";
    readonly tags: readonly ["磁暴雷霆", "电力", "机械", "闪电"];
    readonly description: "双侧电极锁紧嵌板，交错折线与蓝紫电弧沿着顶栏和底部导体穿行。";
    readonly config: {
        readonly title: "电压波动";
        readonly subtitle: "VOLTAGE RANGE";
        readonly badge: "V";
        readonly primaryColor: "#91F6FF";
        readonly secondaryColor: "#6741FF";
        readonly backgroundColor: "#0B1039";
        readonly cornerSize: 21;
    };
    readonly sample: "range-beam";
} | {
    readonly variant: "prism-loong";
    readonly name: "丹阙流云";
    readonly tags: readonly ["赤金龙脉", "国风", "回纹", "朱漆"];
    readonly description: "赤色漆面配重檐金线，云纹衬托日轮，四角嵌入贯穿式回纹与小金钉。";
    readonly config: {
        readonly title: "文化客流";
        readonly subtitle: "VISITOR PROFILE";
        readonly badge: "文旅";
        readonly primaryColor: "#FFE394";
        readonly secondaryColor: "#ED3929";
        readonly backgroundColor: "#321118";
        readonly cornerSize: 15;
    };
    readonly sample: "jade-fan";
} | {
    readonly variant: "prism-glacier";
    readonly name: "极昼冰原";
    readonly tags: readonly ["极地冰川", "冰川", "雪线", "雪山"];
    readonly description: "雪线在玻璃边缘起伏，山峰投下淡蓝阴影，角部的冰晶折射出明亮切面。";
    readonly config: {
        readonly title: "冰层剖面";
        readonly subtitle: "ICE PROFILE";
        readonly badge: "ICE";
        readonly primaryColor: "#F2FDFF";
        readonly secondaryColor: "#239DF9";
        readonly backgroundColor: "#071F3C";
        readonly cornerSize: 27;
    };
    readonly sample: "ridge-lines";
} | {
    readonly variant: "prism-synth";
    readonly name: "落日电台";
    readonly tags: readonly ["霓虹音浪", "霓虹", "棕榈", "日落"];
    readonly description: "分层日落和霓虹都市点亮弧形顶栏，两侧音轨刻度延伸到底部透视网格。";
    readonly config: {
        readonly title: "声道振幅";
        readonly subtitle: "STEREO PULSE";
        readonly badge: "L/R";
        readonly primaryColor: "#FF77D9";
        readonly secondaryColor: "#8040FF";
        readonly backgroundColor: "#1C0D37";
        readonly cornerSize: 26;
    };
    readonly sample: "stereo-pulse";
} | {
    readonly variant: "prism-hivecore";
    readonly name: "蜂窝机匣";
    readonly tags: readonly ["钛金蜂巢", "机甲", "蜂窝", "六边形"];
    readonly description: "黑钛金属压条、蜂窝通风孔与斜向警示纹形成工业外壳，两侧卡扣带有金色紧固件。";
    readonly config: {
        readonly title: "单元负载";
        readonly subtitle: "CELL LOAD";
        readonly badge: "HUB";
        readonly primaryColor: "#FFE955";
        readonly secondaryColor: "#E48911";
        readonly backgroundColor: "#15171E";
        readonly cornerSize: 16;
    };
    readonly sample: "hex-load";
} | {
    readonly variant: "prism-emerald";
    readonly name: "翡翠轨道舱";
    readonly tags: readonly ["翡翠星环", "天体", "轨迹", "星空"];
    readonly description: "双曲线边缘模拟舷窗轮廓，带环行星掠过星图，发光节点沿轨迹移动。";
    readonly config: {
        readonly title: "轨道里程";
        readonly subtitle: "ORBIT DISTANCE";
        readonly badge: "KM";
        readonly primaryColor: "#84FFC4";
        readonly secondaryColor: "#00AD91";
        readonly backgroundColor: "#001E22";
        readonly cornerSize: 29;
    };
    readonly sample: "orbit-rank";
} | {
    readonly variant: "neon-warp";
    readonly name: "跃迁翼舱";
    readonly tags: readonly ["深空跃迁", "光翼", "太空", "飞船"];
    readonly description: "两组升力翼片沿面板上缘张开，分段引擎在底部收拢成一条明亮的航迹。";
    readonly config: {
        readonly title: "供能构成";
        readonly subtitle: "POWER MIX";
        readonly badge: "PWR";
        readonly primaryColor: "#66F5FF";
        readonly secondaryColor: "#2464FF";
        readonly backgroundColor: "#031631";
        readonly cornerSize: 22;
    };
    readonly sample: "holo-pie";
} | {
    readonly variant: "neon-quantum";
    readonly name: "量子冰棱";
    readonly tags: readonly ["量子晶格", "棱镜", "折射", "紫晶"];
    readonly description: "对角的晶簇切开紫色玻璃面，两束光线在晶体之间穿行。";
    readonly config: {
        readonly title: "节点分布";
        readonly subtitle: "NODE DISTRIBUTION";
        readonly badge: "QNT";
        readonly primaryColor: "#EEADFF";
        readonly secondaryColor: "#763CFF";
        readonly backgroundColor: "#190D35";
        readonly cornerSize: 24;
    };
    readonly sample: "bubble-field";
} | {
    readonly variant: "neon-biosphere";
    readonly name: "叶脉光合";
    readonly tags: readonly ["万物共生", "森林", "生态", "叶片"];
    readonly description: "透亮的叶片沿弧形轮廓生长，分叉脉络接入绿色光带，适合生态与能源数据。";
    readonly config: {
        readonly title: "分区碳汇";
        readonly subtitle: "CARBON SINKS";
        readonly badge: "CO₂";
        readonly primaryColor: "#A8FF91";
        readonly secondaryColor: "#00BA91";
        readonly backgroundColor: "#042321";
        readonly cornerSize: 26;
    };
    readonly sample: "twin-columns";
} | {
    readonly variant: "neon-fusion";
    readonly name: "熔核反应舱";
    readonly tags: readonly ["聚变熔芯", "反应堆", "合金", "工业"];
    readonly description: "合金扣件压住两侧的高温导管，炽热的散热鳍片排列在底部聚变核心两侧。";
    readonly config: {
        readonly title: "输出功率";
        readonly subtitle: "POWER OUTPUT";
        readonly badge: "CORE";
        readonly primaryColor: "#FFE493";
        readonly secondaryColor: "#FF6329";
        readonly backgroundColor: "#291411";
        readonly cornerSize: 14;
    };
    readonly sample: "power-dial";
} | {
    readonly variant: "neon-abyss";
    readonly name: "蓝鲸回声";
    readonly tags: readonly ["深海潜航", "声呐", "鲸鱼", "海洋"];
    readonly description: "鲸群穿过青蓝声呐波纹。细光沿海浪移动，圆角玻璃外沿映出水下光束。";
    readonly config: {
        readonly title: "海域波幅";
        readonly subtitle: "WAVE AMPLITUDE";
        readonly badge: "SEA";
        readonly primaryColor: "#75FFEE";
        readonly secondaryColor: "#1477FC";
        readonly backgroundColor: "#031933";
        readonly cornerSize: 28;
    };
    readonly sample: "strata-wave";
} | {
    readonly variant: "neon-velocity";
    readonly name: "极速尾翼";
    readonly tags: readonly ["极速赛道", "赛车", "赛旗", "速度"];
    readonly description: "斜切边框、电光红尾翼和方格旗帜组合出冲线动势，右侧速度标沿直轨逐级收窄。";
    readonly config: {
        readonly title: "车队进度";
        readonly subtitle: "TEAM PROGRESS";
        readonly badge: "LAP";
        readonly primaryColor: "#FFA6BB";
        readonly secondaryColor: "#FF174D";
        readonly backgroundColor: "#260B1D";
        readonly cornerSize: 22;
    };
    readonly sample: "pace-lanes";
} | {
    readonly variant: "neon-astrolabe";
    readonly name: "黄道星盘";
    readonly tags: readonly ["黄金星盘", "天文", "星座", "时钟"];
    readonly description: "黄铜弧尺环抱四角，星座与菱形光标沿细金线延伸，底部嵌入一枚罗盘星。";
    readonly config: {
        readonly title: "时段分布";
        readonly subtitle: "HOURLY PROFILE";
        readonly badge: "24H";
        readonly primaryColor: "#FFE8AD";
        readonly secondaryColor: "#C78940";
        readonly backgroundColor: "#1E1922";
        readonly cornerSize: 28;
    };
    readonly sample: "polar-clock";
} | {
    readonly variant: "neon-twin";
    readonly name: "孪生云城";
    readonly tags: readonly ["数字孪生", "等距", "楼群", "方块"];
    readonly description: "悬浮的方块楼群立在透视网格上，白银金属立柱沿面板边缘排布。";
    readonly config: {
        readonly title: "机柜占用";
        readonly subtitle: "RACK USAGE";
        readonly badge: "IDC";
        readonly primaryColor: "#D4EEFF";
        readonly secondaryColor: "#5093F7";
        readonly backgroundColor: "#0C1E38";
        readonly cornerSize: 18;
    };
    readonly sample: "voxel-matrix";
} | undefined;
export declare function frameFamily(variant: string): FrameFamily;
