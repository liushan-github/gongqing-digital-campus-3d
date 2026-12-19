// Public facts only. All operational values are a synthetic teaching-day snapshot.
export const college = {since:1985, acres:1014, departments:6, enrollment:'1万余'}
export const sites = [
 {id:'hall',name:'第一教学楼',label:'教学楼群',x:99,z:119,alt:20,radius:39,people:1486,energy:2841,use:'公共教学',note:'教室 48 间 · 多媒体教室 36 间'},
 {id:'library',name:'图书馆',label:'图书馆',x:14,z:-111,alt:22,radius:37,people:1052,energy:2126,use:'学习阅览',note:'阅览座位 1,280 席 · 开放至 22:00'},
 {id:'lab',name:'实验楼',label:'实验楼',x:105,z:6,alt:21,radius:37,people:864,energy:3568,use:'实验实训',note:'实验室 32 间 · 开放机房 8 间'},
 {id:'field',name:'田径场',label:'田径场',x:-101,z:-130,alt:0.3,radius:57,people:326,energy:268,use:'体育运动',note:'环形跑道 · 足球场 · 西侧看台'},
 {id:'dorm',name:'学生公寓',label:'学生公寓',x:-51,z:-184,alt:23,radius:29,people:2604,energy:4786,use:'学生生活',note:'学生住宿与公共活动空间'},
 {id:'gate',name:'北门广场',label:'北门广场',x:0,z:207,alt:4.5,radius:18,people:133,energy:128,use:'校园入口',note:'校训石 · 立德、善事、思源、奋进'},
 {id:'admin',name:'行政大楼',label:'行政大楼',x:0,z:-4,alt:24,radius:43,people:218,energy:1093,use:'行政办公',note:'综合办公 · 师生事务服务'},
 {id:'courts',name:'篮球场',label:'篮球场',x:-34,z:120,alt:0.2,radius:40,people:183,energy:176,use:'体育运动',note:'室外球场 · 夜间照明'},
] as const
export const homeMarkers:Record<string,[number,number]>={
  field:[784,333],admin:[1124,417],hall:[1267,682],courts:[612,700]
}
export type Mode='orbit'|'first'|'third'|'fly'
export type Site = typeof sites[number]
export type Layer = 'overview'|'people'|'energy'
export const classes = [
 {name:'公共教室',total:96,open:[82,68]}, {name:'实验实训室',total:40,open:[28,32]}, {name:'专业教室',total:32,open:[25,20]},
]
export const seats=[['综合阅览区',412,512],['自习区',346,448],['电子阅览区',202,320]] as const
export const services=[['校园网络',4812,'在线终端'],['一卡通',8316,'消费笔数'],['智慧门户',3150,'访问人次'],['图书借阅',628,'借阅册数']] as const
export const power=[
 [410,372,355,348,388,482,762,986,1340,1490,1388,1200,1048,1150,1358,1470,1395,1478,1276],
 [385,330,327,320,340,440,654,850,1126,1286,1235,1140,982,1050,1234,1310,1392,1270,1170]
]
export const total=(values:readonly number[])=>values.reduce((a,b)=>a+b,0)
export const fmt=(value:number)=>value.toLocaleString('en-US')
