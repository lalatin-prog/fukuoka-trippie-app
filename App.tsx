import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plane, Calendar, CheckSquare, Wallet, MapPin, 
  Plus, Trash2, Edit2, Settings, Users, ChevronRight, 
  CreditCard, Banknote, Ticket, AlertCircle, Sparkles,
  PieChart as PieChartIcon, Home, ArrowLeftRight, Menu, X, MoreVertical,
  CloudSun, Sun, CloudRain, Thermometer, Wind, Clock, AlignLeft,
  Filter, Save,
  Utensils, Train, Bed, ShoppingBag, FileText,
  LayoutList, CalendarDays, RefreshCw,
  List, ChartPie, Camera, Image as ImageIcon,
  ArrowRight, TrendingUp, ArrowDown,
  Link as LinkIcon, ExternalLink, Luggage, Car,
  Briefcase, FileCheck, Shirt, Gift, User, ShieldCheck, Download,
  Activity, Info, Link2, CloudFog, CloudLightning, CloudDrizzle, Cloud, Snowflake,
  Droplets, ThermometerSun, ThermometerSnowflake, File
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { TripData, Member, Wallet as WalletType, Expense, Booking, ItineraryItem, ChecklistCategory, TransactionType, ChecklistItem } from './types';
import { generateItinerarySuggestion, getRealTimeWeather, getOpenMeteoWeather, WeatherResponse } from './geminiService';

// --- Constants & Defaults ---

const KYUSHU_REGIONS = [
  { id: 'fukuoka', names: ['福岡', '博多', '天神', '太宰府', '柳川', 'FUK'], label: '福岡區域', lat: 33.59, lng: 130.40, avgMax: 14, avgMin: 6, isMountain: false },
  { id: 'yufuin', names: ['由布院', '湯布院', '金鱗湖', '大分', '九州自然動物園', '別府'], label: '由布院/大分區域', lat: 33.26, lng: 131.36, avgMax: 13, avgMin: 3, isMountain: true },
  { id: 'takachiho', names: ['高千穗', '高千穂'], label: '高千穗區域', lat: 32.71, lng: 131.31, avgMax: 12, avgMin: 2, isMountain: true },
  { id: 'aso', names: ['阿蘇', '草千里', '中岳'], label: '阿蘇區域', lat: 32.93, lng: 131.12, avgMax: 11, avgMin: 1, isMountain: true },
  { id: 'kumamoto', names: ['熊本'], label: '熊本區域', lat: 32.80, lng: 130.70, avgMax: 15, avgMin: 5, isMountain: false },
];

const LUGGAGE_PRESETS: Record<string, string[]> = {
  '文件': ['護照', '簽證', '機票證明', '訂房確認單', '駕照/譯本', '大頭照', '筆/筆記本'],
  '電子產品': ['手機', '充電線', '行動電源', '轉接頭', '網卡/Wi-Fi機', '耳機', '相機/記憶卡'],
  '健康用品': ['常備藥(感冒/腸胃)', 'OK繃', '維他命', '暈車藥', '口罩', '防蚊液', '乾洗手'],
  '個人盥洗': ['牙刷/牙膏', '毛巾', '洗面乳', '卸妝用品', '刮鬍刀', '保養品', '隱形眼鏡'],
  '衣物': ['換洗衣物', '睡衣', '外套', '內衣褲', '襪子', '帽子', '好走的鞋'],
  '其它': ['雨傘/雨衣', '塑膠袋(裝髒衣)', '面紙/濕紙巾', '太陽眼鏡', '水壺']
};

const PRE_TRIP_CATEGORIES = [
  { id: 'transport', label: '交通', icon: Train, color: 'text-blue-500 bg-blue-50' },
  { id: 'stay', label: '住宿', icon: Bed, color: 'text-orange-500 bg-orange-50' },
  { id: 'ticket', label: '門票', icon: Ticket, color: 'text-purple-500 bg-purple-50' },
  { id: 'insurance', label: '保險', icon: ShieldCheck, color: 'text-green-500 bg-green-50' },
  { id: 'doc', label: '文件', icon: FileText, color: 'text-gray-700 bg-gray-50' },
  { id: 'other', label: '其它', icon: MoreVertical, color: 'text-gray-700 bg-gray-100' },
];

const SHOPPING_CATEGORIES = [
  { id: 'self', label: '自己', icon: User, color: 'text-morandi-500 bg-morandi-50' },
  { id: 'proxy', label: '代買', icon: ShoppingBag, color: 'text-pink-500 bg-pink-50' },
  { id: 'gift', label: '伴手禮', icon: Gift, color: 'text-yellow-500 bg-yellow-50' },
];

const DEFAULT_TRIP: TripData = {
  id: 'default_trip',
  title: "九州自駕溫泉之旅",
  destination: "日本九州",
  startDate: "2026-03-11",
  endDate: "2026-03-16",
  members: [
    { id: '1', name: '我', avatarColor: 'bg-stone-400' },
    { id: '2', name: '同行夥伴', avatarColor: 'bg-morandi-400' },
  ],
  settings: {
    homeCurrency: 'TWD',
    tripCurrency: 'JPY',
    cashRate: 0.215,
    cardRate: 0.22,
  },
  wallets: [
    { id: 'w1', name: '日幣現金', type: 'CASH', currency: 'JPY', initialBalance: 150000 },
    { id: 'w2', name: '信用卡', type: 'CREDIT', currency: 'TWD', initialBalance: 0 },
    { id: 'w3', name: 'Suica', type: 'IC_CARD', currency: 'JPY', initialBalance: 5000 },
  ],
  expenses: [],
  bookings: [
    { 
      id: 'b1', type: 'FLIGHT', title: '中華航空', status: 'BOOKED', notes: '確認代碼: D842EL',
      flightNumber: 'CI110', originAirport: 'TPE', destinationAirport: 'FUK', 
      departureDate: '2026-03-11', departureTime: '06:50', arrivalTime: '10:00',
      luggageWeight: '23kg x 2'
    },
    { 
      id: 'b2', type: 'FLIGHT', title: '中華航空', status: 'BOOKED', notes: '回程',
      flightNumber: 'CI111', originAirport: 'FUK', destinationAirport: 'TPE', 
      departureDate: '2026-03-16', departureTime: '11:00', arrivalTime: '12:35'
    },
    {
      id: 'b3', type: 'CAR', rentalCompany: '福岡機場租車', status: 'BOOKED',
      pickupDate: '2026-03-11', pickupTime: '11:00', dropoffDate: '2026-03-14', dropoffTime: '19:00',
      notes: '注意事項：\n1. 必須攜帶駕照正本 + 日文譯本。\n2. 現場購買 KEP (Kyushu Expressway Pass).\n3. 還車前請加滿油 (Full Tank).'
    },
    { 
      id: 'b4', type: 'HOTEL', title: '湯布院民泊 由布倉院', status: 'BOOKED', 
      checkInDate: '2026-03-11', checkOutDate: '2026-03-12',
      notes: '電話: +81977845050\nMapcode: 269 359 286*33\n說明：旅館可停一台車。\n附近停車場：\n- Time\'s 湯布院金鱗湖：平日¥600/天 (Mapcode: 269 359 614*11)\n- 金鱗湖入口前駐車場：¥400/次 (Mapcode: 269 359 552*47)'
    },
    { 
      id: 'b5', type: 'HOTEL', title: '高千穂 日向の宿', status: 'BOOKED', 
      checkInDate: '2026-03-12', checkOutDate: '2026-03-13',
      notes: 'Mapcode: 330 742 761*41\nDay 2 高千穗入住'
    },
    { 
      id: 'b6', type: 'HOTEL', title: '相鐵Grand Fresa 熊本', status: 'BOOKED', 
      checkInDate: '2026-03-13', checkOutDate: '2026-03-14',
      notes: 'Day 3 熊本入住連通房*3 (含早餐)\n配合停車場資訊請見筆記。'
    },
    { 
      id: 'b7', type: 'HOTEL', title: 'Richmond Hotel 福岡天神', status: 'BOOKED', 
      checkInDate: '2026-03-14', checkOutDate: '2026-03-16',
      notes: 'Day 4-5 入住\n交通導引：\n1. 『天神南站』西12c號出口步行1分鐘。\n2. 或由『天神站』順著地下街步行至西12b出口。'
    },
  ],
  checklists: [
    { id: 'cl_pretrip', title: '行前準備', items: [{ id: 'i1', text: '換護照', checked: false, category: '文件' }, { id: 'i2', text: '日文譯本', checked: false, category: '文件', note: '租車必備' }] },
    { id: 'cl_luggage', title: '行李清單', items: [] },
    { id: 'cl_shopping', title: '採購清單', items: [] },
  ],
  itinerary: [
    // Day 1 (3/11)
    { id: 'i1-1', dayIndex: 0, time: '06:50', title: '桃園 T2 > 福岡空港', location: 'FUK Airport', notes: '航班: 華航 CI110\n機票訂位代號: D842EL', bookingId: 'b1' },
    { id: 'i1-2', dayIndex: 0, time: '11:00', title: '機場租車取車', location: '福岡機場租車櫃檯', notes: '攜帶台灣駕照+日文譯本、確認購買 KEP', bookingId: 'b3' },
    { id: 'i1-3', dayIndex: 0, time: '12:00', title: '福岡 > 太宰府', location: '太宰府', notes: '【停車資訊】\n*太宰府停車場 (MapCode: 553 640 69 *00)\n*太宰府天滿宮前 (MapCode: 553 641 60 *81)\n*木村駐車場 (MapCode: 553 641 28 *36)' },
    { id: 'i1-4', dayIndex: 0, time: '12:30', title: '午餐: 一蘭拉麵 太宰府参道店', location: '一蘭 太宰府', notes: '先去抽號碼牌。必點限定 No.1「合格套餐」 (五角形碗)' },
    { id: 'i1-5', dayIndex: 0, time: '14:00', title: '太宰府散策', location: '太宰府天滿宮', notes: '參拜天滿宮、吃梅枝餅' },
    { id: 'i1-6', dayIndex: 0, time: '15:00', title: '前往由布院', location: '由布院', notes: '需 ETC 卡，經九州自動車道 (過路費約 ¥2,500)' },
    { id: 'i1-7', dayIndex: 0, time: '17:00', title: '由布倉院 Check-in', location: '湯布院民泊 由布倉院', notes: '電話: +81977845050\nMapcode: 269 359 286*33\n旅館可停一台車、附近停車場：\n- Time\'s 湯布院金鱗湖：平日¥600/天 (Mapcode: 269 359 614*11)\n- 金鱗湖入口前駐車場：¥400/次 (Mapcode: 269 359 552*47)', bookingId: 'b4' },
    { id: 'i1-8', dayIndex: 0, time: '18:00', title: '晚餐: 由布釜飯 心', location: '由布釜飯 心', notes: '【分店資訊】\n1. 湯布院站前店：+81-977-84-5825\n2. 金鱗湖本店：+81-977-85-7880 (10:30~18:30)\n\n【必吃推薦】\n豐後牛釜飯 (釜飯三吃)：①原味 ②搭調味料 ③茶泡飯\n預算：豐後牛 3200円、地雞 2850円\n★只收現金' },
    { id: 'i1-9', dayIndex: 0, time: '21:00', title: '宵夜: CARNE 串燒', location: 'CARNE', notes: '串燒推薦: 雞腿串、雞心、雞胗、雞肉刺身' },
    
    // Day 2 (3/12)
    { id: 'i2-1', dayIndex: 1, time: '08:00', title: '金鱗湖晨遊', location: '金鱗湖', notes: '晨霧最美時刻' },
    { id: 'i2-2', dayIndex: 1, time: '09:30', title: '九州自然野生動物園', location: '九州自然動物園', notes: 'MapCode: 46 634 565\n體驗 Jungle Bus 餵獅子\n門票: 成人¥2,600 / 巴士¥1,500' },
    { id: 'i2-samurai', dayIndex: 1, time: '12:00', title: '午餐: 拉麵 侍', location: '拉麵 侍', notes: '電話：+81-977-76-5232 (10:30～21:00)\n\n【推薦必點】\n1. 侍湯布膳 (拉麵+煎餃+叉燒飯)\n2. 椿盛叉燒拉麵：叉燒多到如山茶花盛開\n3. 炒飯 (¥580)：蛋香蔥香十足\n★只收現金' },
    { id: 'i2-3', dayIndex: 1, time: '13:00', title: '湯之坪街道 / 貓頭鷹之森', location: '湯之坪街道', notes: '停車: ゆふいん駐車場 (單日¥500)' },
    { id: 'i2-4', dayIndex: 1, time: '15:30', title: '前往高千穗', location: '高千穗', notes: 'Check-in 高千穂 日向の宿（ひむかのやど）', bookingId: 'b5' },
    { id: 'i2-5', dayIndex: 1, time: '18:00', title: '晚餐: 高千穗牛燒肉 和', location: '燒肉 和', notes: 'MapCode: 330 741 508*11\nTel: +81982731109 (週三休)' },
    { id: 'i2-6', dayIndex: 1, time: '20:00', title: '夜遊 / 藥妝採購', location: '高千穗神社', notes: '高千穗神社 + Cosmos 藥妝店 (可退稅)' },
    { id: 'i2-7', dayIndex: 1, time: '22:00', title: '住宿: 日向之宿', location: '高千穗 日向の宿', notes: 'MapCode: 330 742 761*41', bookingId: 'b5' },

    // Day 3 (3/13)
    { id: 'i3-1', dayIndex: 2, time: '09:00', title: '高千穗小火車', location: '高千穗站', notes: '★09:20開始賣票 ★09:40發車 (需預約)\nMapCode: 330 772 334*26\n票價: 大人¥2,000' },
    { id: 'i3-2', dayIndex: 2, time: '11:00', title: '高千穗峽划船', location: '高千穗峽', notes: '第一御鹽井停車場 MapCode: 330 711 699*11\n預約購票後仍需至窗口換票' },
    { id: 'i3-3', dayIndex: 2, time: '12:30', title: '午餐: 流水素麵', location: '千穗の家', notes: '推薦: 山女魚定食 ¥1300' },
    { id: 'i3-4', dayIndex: 2, time: '13:00', title: '白川水源', location: '白川水源', notes: 'MapCode: 256 672 338\n自備水壺裝天然水' },
    { id: 'i3-5', dayIndex: 2, time: '14:30', title: '阿蘇火山直升機', location: '阿蘇卡德利動物樂園', notes: 'MapCode: 256 458 574*08\nC方案: 火山口航線 (7分鐘) ¥10,000' },
    { id: 'i3-6', dayIndex: 2, time: '16:00', title: '阿蘇草千里 / 火山博物館', location: '草千里', notes: 'MapCode: 256 456 710*61' },
    { id: 'i3-7', dayIndex: 2, time: '17:00', title: '中岳火山口', location: '中岳火山口', notes: 'MapCode: 256 459 156*10' },
    { id: 'i3-8', dayIndex: 2, time: '19:00', title: '前往熊本 Check-in', location: '熊本市', notes: '住宿: 相鐵Grand Fresa\n特約停車: Passurt24 熊本中央 (¥1,200/晚)', bookingId: 'b6' },

    // Day 4 (3/14)
    { id: 'i4-1', dayIndex: 3, time: '09:00', title: '前往柳川', location: '柳川', notes: '車程約 1.5 小時' },
    { id: 'i4-2', dayIndex: 3, time: '11:00', title: '柳川遊船', location: '松月乘船場', notes: '終點：御花北門乘船場 (航程60分)\n美食: 元祖本吉屋 鰻魚飯、立花烏龍麵、椛島氷菓' },
    { id: 'i4-3', dayIndex: 3, time: '14:00', title: '筑紫野市綜合公園', location: '筑紫野市', notes: 'MapCode: 55 180 321*14\n海盜船裝飾溜滑梯 (親子放電)' },
    { id: 'i4-4', dayIndex: 3, time: '17:00', title: 'LaLaport 福岡', location: 'LaLaport', notes: '1:1 鋼彈立像表演\n4F: GUNDAM SIDE-F\n1F: Painpati 麵包' },
    { id: 'i4-5', dayIndex: 3, time: '18:00', title: '晚餐: LaLaport 美食', location: 'LaLaport', notes: '推薦: 上村牧場 (燒肉吃到飽)、利久牛舌' },
    { id: 'i4-6', dayIndex: 3, time: '19:00', title: '福岡市區/機場還車', location: '福岡市區還車點', notes: '先去飯店下行李，司機去還車\n★記得加滿油', bookingId: 'b3' },
    { id: 'i4-7', dayIndex: 3, time: '20:30', title: '住宿: Richmond Hotel 福岡天神', location: 'Richmond Hotel 福岡天神', notes: 'MapCode: 13 318 015*51\n【交通指引】\n地鐵七隈線「天神南」站步行3分鐘\n從西12-C出口出來即達\n飯店備有洗脫烘衣機', bookingId: 'b7' },

    // Day 5 (3/15)
    { id: 'i5-1', dayIndex: 4, time: '08:30', title: '前往海之中道', location: '海之中道', notes: 'JR鹿兒島本線: 博多（往小倉方向） > 香椎 > JR香椎線：海之中道' },
    { id: 'i5-2', dayIndex: 4, time: '09:30', title: '海洋世界海之中道', location: 'Marine World', notes: '海豚/海獅餵食體驗\n門票: 成人¥2,500 兒童（6到15歲）：¥1200\n★建議先買電子票' },
    { id: 'i5-3', dayIndex: 4, time: '14:00', title: '回福岡市區', location: '福岡市區', notes: '下午茶: 藍瓶咖啡 (警固神社內)' },
    { id: 'i5-4', dayIndex: 4, time: '16:00', title: '市區逛街', location: '天神/博多', notes: '天神地下街 / 博多運河城' },
    { id: 'i5-5', dayIndex: 4, time: '18:00', title: '晚餐: 博多名物', location: '福岡餐廳', notes: '水炊鍋 / 烤雞皮' },

    // Day 6 (3/16)
    { id: 'i6-1', dayIndex: 5, time: '07:00', title: '福岡空港', location: 'FUK Airport', notes: '整理行李前往機場，從飯店步行至天神站 (地鐵空港線)，從天神站搭乘往機場方向的列車至福岡機場站' },
    { id: 'i6-2', dayIndex: 5, time: '11:00', title: '福岡空港 > 桃園 T2', location: 'FUK Airport', notes: '華航 CI111，辦理登機', bookingId: 'b2' },
    { id: 'i6-3', dayIndex: 5, time: '12:35', title: '抵達桃園', location: '臺灣桃園國際機場 第二航廈', notes: '' },
  ],
};

const EXPENSE_CATEGORIES = [
  { id: 'food', name: '餐飲', icon: Utensils, color: '#D4A373' },
  { id: 'transport', name: '交通', icon: Train, color: '#90A4AE' },
  { id: 'stay', name: '住宿', icon: Bed, color: '#8FA396' },
  { id: 'shop', name: '購物', icon: ShoppingBag, color: '#E6B8A2' },
  { id: 'ticket', name: '票券', icon: Ticket, color: '#B5838D' },
  { id: 'other', name: '其它', icon: FileText, color: '#CBC0D3' },
];

// --- Helper Functions ---

const formatMoney = (amount: number, currency: string) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0 }).format(amount);
};

const getDaysArray = (start: string, end: string) => {
  const arr = [];
  const dt = new Date(start);
  const endDt = new Date(end);
  if (isNaN(dt.getTime()) || isNaN(endDt.getTime())) return [];
  
  while (dt <= endDt) {
    arr.push(new Date(dt));
    dt.setDate(dt.getDate() + 1);
  }
  return arr;
};

/**
 * WMO Weather Code to Lucide Icon mapping.
 */
const getWeatherIconByCode = (code?: number, descriptiveText: string = "", size: number = 20) => {
  if (code !== undefined && code !== -1) {
    if (code === 0) return <Sun size={size} className="text-yellow-300 drop-shadow-md" />; 
    if ([1, 2, 3].includes(code)) return <CloudSun size={size} className="text-white drop-shadow-sm" />; 
    if ([45, 48].includes(code)) return <CloudFog size={size} className="text-stone-200" />; 
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return <CloudRain size={size} className="text-blue-200" />; 
    if ([71, 73, 75, 77, 85, 86].includes(code)) return <Snowflake size={size} className="text-white" />; 
    if (code >= 95) return <CloudLightning size={size} className="text-yellow-200" />; 
  }

  const t = descriptiveText.toLowerCase();
  if (t.includes('晴時多雲') || t.includes('多雲時晴') || t.includes('晴') || t.includes('sunny') || t.includes('clear')) return <Sun size={size} className="text-yellow-300 drop-shadow-md" />;
  if (t.includes('雲') || t.includes('多雲') || t.includes('陰') || t.includes('cloudy')) return <CloudSun size={size} className="text-white drop-shadow-sm" />;
  if (t.includes('雨') || t.includes('rain') || t.includes('shower')) return <CloudRain size={size} className="text-blue-200" />;
  
  return <Cloud size={size} className="text-white opacity-80" />;
};

/**
 * Generates an outfit suggestion based on temperature and terrain.
 */
const getOutfitSuggestion = (maxTemp?: number, minTemp?: number, isMountain?: boolean) => {
  if (maxTemp === undefined || minTemp === undefined) return "建議採洋蔥式穿法，因應氣候變化。";
  
  let suggestion = "";
  if (minTemp < 5) {
    suggestion = "極寒：發熱衣、厚毛衣、抗寒大衣，圍巾毛帽必備。";
  } else if (minTemp < 12) {
    // 符合使用者建議：5-12度清爽乾燥時，長袖上衣搭配輕便大衣或防風外套即可
    suggestion = "涼冷：長袖上衣搭配防風外套或輕薄大衣，適合日本乾爽春季。";
  } else if (minTemp < 18) {
    suggestion = "舒適：薄長袖、針織衫，加一件休閒外套即可。";
  } else {
    suggestion = "舒適：短袖或薄長袖，隨身帶一件輕便外衣防風。";
  }

  if (isMountain) {
    suggestion += " 山區溫差極大且多風，請加強防風與頭部保暖。";
  }
  return suggestion;
};

// --- Components ---

const Modal = ({ isOpen, onClose, title, children, zIndex = 'z-50' }: { isOpen: boolean; onClose: () => void; title: string; children?: React.ReactNode; zIndex?: string }) => {
  if (!isOpen) return null;
  return (
    <div className={`fixed inset-0 ${zIndex} flex items-center justify-center p-6 bg-morandi-900/40 backdrop-blur-sm animate-fade-in`}>
      <div className="bg-paper rounded-[2rem] w-full max-w-lg shadow-float overflow-hidden max-h-[90vh] flex flex-col border border-white">
        <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-white/50">
          <h3 className="font-bold text-xl text-morandi-800 tracking-wide">{title}</h3>
          <button onClick={onClose} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition text-gray-700">✕</button>
        </div>
        <div className="p-6 overflow-y-auto no-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};

const TabButton = ({ active, onClick, icon: Icon, label }: any) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-full py-1 transition-all duration-300 ${
      active ? 'text-morandi-coffee scale-105' : 'text-gray-600 hover:text-gray-800'
    }`}
  >
    <div className={`p-1.5 rounded-2xl transition-all ${active ? 'bg-morandi-100' : 'bg-transparent'}`}>
      <Icon size={22} strokeWidth={active ? 2.5 : 2} />
    </div>
    <span className={`text-[10px] font-bold tracking-wide ${active ? 'text-morandi-coffee' : 'text-gray-700'}`}>{label}</span>
  </button>
);

// --- Main App Component ---

export default function App() {
  // --- Initialization Logic ---
  const loadInitialData = () => {
    const savedTrips = localStorage.getItem('trippie_trips');
    if (savedTrips) {
      try {
        const parsed = JSON.parse(savedTrips);
        if (Array.isArray(parsed) && parsed.length > 0) return { trips: parsed, active: parsed[0] };
      } catch(e) {}
    }
    const def = JSON.parse(JSON.stringify(DEFAULT_TRIP));
    def.id = 'def_' + Date.now();
    return { trips: [def], active: def };
  };

  const initial = loadInitialData();

  // --- State ---
  const [savedTrips, setSavedTrips] = useState<TripData[]>(initial.trips);
  const [data, setData] = useState<TripData>(initial.active);
  const [activeTab, setActiveTab] = useState<'HOME' | 'BOOKING' | 'PREP' | 'ITINERARY' | 'WALLET'>('HOME');
  
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [itineraryViewMode, setItineraryViewMode] = useState<'LIST' | 'CALENDAR'>('LIST');

  const [prepTab, setPrepTab] = useState<'PRET' | 'LUGG' | 'SHOP'>('PRET');
  const [bookingTab, setBookingTab] = useState<'FLIGHT' | 'HOTEL' | 'CAR' | 'OTHER'>('FLIGHT');
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [walletTab, setWalletTab] = useState<'LOG' | 'STATS'>('LOG');
  const [statsCurrency, setStatsCurrency] = useState<'TRIP' | 'HOME'>('TRIP');

  // Weather State
  const [weatherMap, setWeatherMap] = useState<Record<string, WeatherResponse & { isHistorical?: boolean, outfit?: string, regionName?: string }>>({});
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);

  // Modals
  const [isExpenseModalOpen, setExpenseModalOpen] = useState(false);
  const [isSettingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isMemberModalOpen, setMemberModalOpen] = useState(false);
  const [isTripManagerOpen, setTripManagerOpen] = useState(false);
  const [isEditTripModalOpen, setIsEditTripModalOpen] = useState(false);
  
  const [activeChecklistId, setActiveChecklistId] = useState<string | null>(null);
  const [isChecklistModalOpen, setIsChecklistModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingChecklistItem, setEditingChecklistItem] = useState<Partial<ChecklistItem>>({});
  const [importSelection, setImportSelection] = useState<string[]>([]);
  const [importTab, setImportTab] = useState(Object.keys(LUGGAGE_PRESETS)[0]);

  const [isItineraryModalOpen, setIsItineraryModalOpen] = useState(false);
  const [isItineraryDetailModalOpen, setIsItineraryDetailModalOpen] = useState(false);
  const [editingItineraryItem, setEditingItineraryItem] = useState<Partial<ItineraryItem>>({});
  const [viewingItineraryItem, setViewingItineraryItem] = useState<ItineraryItem | null>(null);

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Partial<WalletType>>({});

  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isBookingDetailModalOpen, setIsBookingDetailModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Partial<Booking>>({});
  const [viewingBooking, setViewingBooking] = useState<Booking | null>(null);

  const [newMemberName, setNewMemberName] = useState('');
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);

  const [transactionType, setTransactionType] = useState<TransactionType>('EXPENSE');
  const [newExpense, setNewExpense] = useState<Partial<Expense>>({
    currency: data.settings.tripCurrency,
    date: new Date().toISOString().split('T')[0],
    splitWith: [], 
    category: 'food',
    type: 'EXPENSE'
  });
  
  const [editingTrip, setEditingTrip] = useState<Partial<TripData>>({});
  const [aiLoading, setAiLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bookingFileInputRef = useRef<HTMLInputElement>(null);
  const checklistImageRef = useRef<HTMLInputElement>(null);

  // --- Helpers ---
  const getExchangeRate = (walletId?: string) => {
    if (!walletId) return data.settings.cashRate; 
    const wallet = data.wallets.find(w => w.id === walletId);
    if (wallet && wallet.type === 'CREDIT') return data.settings.cardRate;
    return data.settings.cashRate;
  };

  const convertToHome = (amount: number, currency: string, walletId?: string) => {
    if (currency === data.settings.homeCurrency) return amount;
    const rate = getExchangeRate(walletId);
    return amount * rate;
  };

  const calculateWalletBalance = (wallet: WalletType) => {
    let balance = wallet.initialBalance;
    const rate = wallet.type === 'CREDIT' ? data.settings.cardRate : data.settings.cashRate;
    const tripCurr = data.settings.tripCurrency;
    const homeCurr = data.settings.homeCurrency;

    data.expenses.forEach(tx => {
       const type = tx.type || 'EXPENSE';
       const getAmountInWalletCurrency = (amt: number, txCurrency: string) => {
         if (txCurrency === wallet.currency) return amt;
         if (txCurrency === tripCurr && wallet.currency === homeCurr) return amt * rate;
         if (txCurrency === homeCurr && wallet.currency === tripCurr) return amt / rate;
         return amt;
       };

       if (type === 'EXPENSE') {
          if (tx.walletId === wallet.id) {
            balance -= getAmountInWalletCurrency(tx.amount, tx.currency);
          }
       } else if (type === 'INCOME') {
          if (tx.walletId === wallet.id) {
            balance += getAmountInWalletCurrency(tx.amount, tx.currency);
          }
       } else if (type === 'TRANSFER') {
          if (tx.walletId === wallet.id) {
            balance -= getAmountInWalletCurrency(tx.amount, tx.currency);
          }
          if (tx.toWalletId === wallet.id) {
            const toAmt = tx.toAmount !== undefined ? tx.toAmount : tx.amount;
            const toCurr = tx.toCurrency || tx.currency;
            balance += getAmountInWalletCurrency(toAmt, toCurr);
          }
       }
    });
    return balance;
  };

  const listExpenses = useMemo(() => {
    let filtered = data.expenses;
    if (selectedWalletId) {
      filtered = filtered.filter(e => e.walletId === selectedWalletId || e.toWalletId === selectedWalletId);
    }
    if (selectedCategoryId) {
      filtered = filtered.filter(e => e.category === selectedCategoryId);
    }
    return [...filtered].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.createdAt - a.createdAt);
  }, [data.expenses, selectedWalletId, selectedCategoryId]);

  const expensesGroupedByDate = useMemo(() => {
      const groups: Record<string, Expense[]> = {};
      listExpenses.forEach(e => {
          if (!groups[e.date]) groups[e.date] = [];
          groups[e.date].push(e);
      });
      return groups;
  }, [listExpenses]);

  const statsBaseExpenses = useMemo(() => {
    if (selectedWalletId) {
      return data.expenses.filter(e => e.walletId === selectedWalletId || e.toWalletId === selectedWalletId);
    }
    return data.expenses;
  }, [data.expenses, selectedWalletId]);

  const statsPieData = useMemo(() => {
    const getAmt = (e: Expense) => {
        const rate = getExchangeRate(e.walletId);
        if (statsCurrency === 'HOME') return convertToHome(e.amount, e.currency, e.walletId);
        return e.currency === data.settings.tripCurrency ? e.amount : e.amount / rate;
    };

    return EXPENSE_CATEGORIES.map(cat => ({
       id: cat.id,
       name: cat.name,
       value: statsBaseExpenses.filter(e => e.category === cat.id && (e.type === 'EXPENSE' || !e.type)).reduce((sum, e) => sum + getAmt(e), 0),
       color: cat.color
    })).filter(d => d.value > 0);
  }, [statsBaseExpenses, statsCurrency, data.settings, data.wallets]);

  const walletCurrencyStats = useMemo(() => {
      const stats: Record<string, { walletName: string, amount: number, currency: string, color: string }> = {};
      data.expenses.filter(e => (e.type || 'EXPENSE') === 'EXPENSE').forEach(e => {
          const wallet = data.wallets.find(w => w.id === e.walletId);
          if (!wallet) return;
          const key = `${e.walletId}_${e.currency}`;
          if (!stats[key]) {
              stats[key] = {
                  walletName: wallet.name,
                  amount: 0,
                  currency: e.currency,
                  color: wallet.type === 'CASH' ? '#4CAF50' : wallet.type === 'CREDIT' ? '#2196F3' : '#FF9800'
              };
          }
          stats[key].amount += e.amount;
      });
      return Object.values(stats).sort((a, b) => b.amount - a.amount);
  }, [data.expenses, data.wallets]);

  const totalExpenseInStats = useMemo(() => {
    return statsPieData.reduce((sum, d) => sum + d.value, 0);
  }, [statsPieData]);

  // --- Effects ---
  useEffect(() => {
    setSavedTrips(prevTrips => {
      const newTrips = prevTrips.map(t => t.id === data.id ? data : t);
      if (!newTrips.find(t => t.id === data.id)) newTrips.push(data);
      localStorage.setItem('trippie_trips', JSON.stringify(newTrips));
      return newTrips;
    });
  }, [data]);

  useEffect(() => {
    const days = getDaysArray(data.startDate, data.endDate);
    const day = days[selectedDayIdx];
    if (day && activeTab === 'ITINERARY' && !weatherMap[day.toISOString().split('T')[0]]) {
      fetchWeather(day.toISOString().split('T')[0], selectedDayIdx);
    }
  }, [selectedDayIdx, activeTab, data.destination, data.itinerary]);

  const fetchWeather = async (dateStr: string, dayIndex: number) => {
    setIsWeatherLoading(true);
    
    const dayItems = data.itinerary.filter(i => i.dayIndex === dayIndex).sort((a,b) => a.time.localeCompare(b.time));
    let matchedRegion = null;
    
    for (const item of dayItems) {
      matchedRegion = KYUSHU_REGIONS.find(r => 
        r.names.some(name => item.location.includes(name) || item.title.includes(name))
      );
      if (matchedRegion) break;
    }

    if (!matchedRegion) {
      matchedRegion = KYUSHU_REGIONS.find(r => r.names.some(name => data.destination.includes(name) || data.title.includes(name)));
    }
    
    const activeRegion = matchedRegion || KYUSHU_REGIONS[0];

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(dateStr);
    const timeDiffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 3600 * 24));

    if (timeDiffDays > 14 || timeDiffDays < 0) {
      // PLANNING MODE: Optimized with fallback description to match common March patterns
      setWeatherMap(prev => ({ 
        ...prev, 
        [dateStr]: { 
          text: `${activeRegion.avgMax}°C / ${activeRegion.avgMin}°C, 多雲時晴`, 
          maxTemp: activeRegion.avgMax,
          minTemp: activeRegion.avgMin,
          sources: [], 
          isHistorical: true, 
          code: 2, // Set to 2 (Partly Cloudy) to ensure Sun/Cloud icon displays
          regionName: activeRegion.label,
          outfit: getOutfitSuggestion(activeRegion.avgMax, activeRegion.avgMin, activeRegion.isMountain)
        } 
      }));
    } else {
      const result = await getOpenMeteoWeather(activeRegion.lat, activeRegion.lng, dateStr);
      setWeatherMap(prev => ({ 
        ...prev, 
        [dateStr]: { 
          ...result,
          isHistorical: false, 
          regionName: activeRegion.label,
          outfit: getOutfitSuggestion(result.maxTemp, result.minTemp, activeRegion.isMountain)
        } 
      }));
    }
    setIsWeatherLoading(false);
  };

  const getTotalSpentHomeCurrency = () => {
    return data.expenses.reduce((sum, e) => {
      if ((e.type || 'EXPENSE') === 'EXPENSE') {
        return sum + convertToHome(e.amount, e.currency, e.walletId);
      }
      return sum;
    }, 0);
  };

  // --- Actions ---

  const handleSaveChecklistItem = () => {
    if (!editingChecklistItem.text || !activeChecklistId) return;
    setData(prev => {
        const newChecklists = prev.checklists.map(c => {
          if (c.id !== activeChecklistId) return c;
          let newItems;
          if (editingChecklistItem.id) {
            newItems = c.items.map(itm => itm.id === editingChecklistItem.id ? { ...itm, ...editingChecklistItem as ChecklistItem } : itm);
          } else {
            newItems = [...c.items, { id: Date.now().toString(), text: editingChecklistItem.text!, note: editingChecklistItem.note, category: editingChecklistItem.category, image: editingChecklistItem.image, checked: false }];
          }
          return { ...c, items: newItems };
        });
        return { ...prev, checklists: newChecklists };
    });
    setIsChecklistModalOpen(false);
    setEditingChecklistItem({});
  };

  const handleImportLuggage = () => {
      if (!activeChecklistId || importSelection.length === 0) return;
      setData(prev => {
          const newChecklists = prev.checklists.map(c => {
            if (c.id !== activeChecklistId) return c;
            const newItems = [...c.items];
            importSelection.forEach(text => {
                let cat = '其它';
                Object.entries(LUGGAGE_PRESETS).forEach(([key, items]) => { if (items.includes(text)) cat = key; });
                newItems.push({ id: (Date.now() + Math.random()).toString(), text, category: cat, checked: false });
            });
            return { ...c, items: newItems };
          });
          return { ...prev, checklists: newChecklists };
      });
      setIsImportModalOpen(false);
      setImportSelection([]);
  };

  const handleAddTransaction = () => {
    if (!newExpense.date) { alert("請選擇日期"); return; }
    if (transactionType === 'EXPENSE') {
        if (!newExpense.amount) { alert("請輸入金額"); return; }
        if (!newExpense.walletId) { alert("請選擇支付錢包"); return; }
    } else if (transactionType === 'INCOME') {
        if (!newExpense.amount) { alert("請輸入金額"); return; }
        if (!newExpense.walletId) { alert("請選擇存入錢包"); return; }
    } else if (transactionType === 'TRANSFER') {
        if (!newExpense.amount) { alert("請輸入轉出金額"); return; }
        if (!newExpense.walletId) { alert("請選擇轉出錢包"); return; }
        if (!newExpense.toWalletId) { alert("請選擇轉入錢包"); return; }
        if (newExpense.walletId === newExpense.toWalletId) { alert("轉出與轉入錢包不能相同"); return; }
    }
    
    if (newExpense.id) {
        setData(prev => ({
            ...prev,
            expenses: prev.expenses.map(e => e.id === newExpense.id ? { 
                ...e, ...newExpense, type: transactionType,
                toWalletId: transactionType === 'TRANSFER' ? newExpense.toWalletId : undefined,
                toAmount: transactionType === 'TRANSFER' ? (newExpense.toAmount || newExpense.amount) : undefined,
                toCurrency: transactionType === 'TRANSFER' ? newExpense.toCurrency : undefined,
            } as Expense : e)
        }));
    } else {
        const expense: Expense = {
          id: Date.now().toString(),
          type: transactionType,
          date: newExpense.date!,
          amount: Number(newExpense.amount),
          currency: newExpense.currency as any,
          walletId: newExpense.walletId!,
          category: transactionType === 'EXPENSE' ? (newExpense.category || 'other') : undefined,
          note: newExpense.note || '',
          splitWith: transactionType === 'EXPENSE' ? (newExpense.splitWith || []) : [],
          receiptImage: newExpense.receiptImage,
          toWalletId: transactionType === 'TRANSFER' ? newExpense.toWalletId : undefined,
          toAmount: transactionType === 'TRANSFER' ? Number(newExpense.toAmount || newExpense.amount) : undefined,
          toCurrency: transactionType === 'TRANSFER' ? newExpense.toCurrency : undefined,
          createdAt: Date.now()
        };
        setData(prev => ({ ...prev, expenses: [expense, ...prev.expenses] }));
    }
    setExpenseModalOpen(false);
    setNewExpense({ currency: data.settings.tripCurrency, date: new Date().toISOString().split('T')[0], splitWith: [], category: 'food', amount: undefined, note: '', walletId: undefined, id: undefined, receiptImage: undefined, type: 'EXPENSE', toWalletId: undefined, toAmount: undefined, toCurrency: data.settings.tripCurrency });
    setTransactionType('EXPENSE');
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setNewExpense(prev => ({ ...prev, receiptImage: reader.result as string })); };
      reader.readAsDataURL(file);
    }
  };

  const handleChecklistImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setEditingChecklistItem(prev => ({ ...prev, image: reader.result as string })); };
      reader.readAsDataURL(file);
    }
  };

  const handleBookingImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setEditingBooking(prev => ({ ...prev, confirmationImage: reader.result as string })); };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveWallet = () => {
    if (!editingWallet.name) { alert("請輸入錢包名稱"); return; }
    setData(prev => {
      let newWallets;
      if (editingWallet.id) {
        newWallets = prev.wallets.map(w => w.id === editingWallet.id ? { ...w, ...editingWallet } as WalletType : w);
      } else {
        newWallets = [...prev.wallets, { ...editingWallet, id: Date.now().toString(), currency: editingWallet.currency || prev.settings.tripCurrency, initialBalance: Number(editingWallet.initialBalance) || 0, type: editingWallet.type || 'CASH' } as WalletType];
      }
      return { ...prev, wallets: newWallets };
    });
    setIsWalletModalOpen(false);
    setSettingsModalOpen(true);
  };

  const handleSaveBooking = () => {
    if (!editingBooking.title && !editingBooking.rentalCompany) {
         if (editingBooking.type !== 'CAR') { alert("請輸入標題/名稱"); return; } 
         else if (editingBooking.type === 'CAR' && !editingBooking.rentalCompany) { alert("請輸入租車公司"); return; }
    }
    setData(prev => {
        let newBookings;
        if (editingBooking.id) {
          newBookings = prev.bookings.map(b => b.id === editingBooking.id ? { ...b, ...editingBooking } as Booking : b);
        } else {
          newBookings = [...prev.bookings, { ...editingBooking, id: Date.now().toString(), type: editingBooking.type || 'OTHER', status: editingBooking.status || 'PENDING', date: editingBooking.date || editingBooking.departureDate || editingBooking.checkInDate || editingBooking.pickupDate || 'TBD' } as Booking];
        }
        return { ...prev, bookings: newBookings };
    });
    setIsBookingModalOpen(false);
  };

  const handleSaveItineraryItem = () => {
    if (!editingItineraryItem.title) { alert("請輸入標題"); return; }
    if (!editingItineraryItem.time) { alert("請輸入時間"); return; }
    setData(prev => {
        let newItinerary;
        if (editingItineraryItem.id) {
            newItinerary = prev.itinerary.map(itm => itm.id === editingItineraryItem.id ? { ...itm, ...editingItineraryItem } as ItineraryItem : itm);
        } else {
            newItinerary = [...prev.itinerary, { ...editingItineraryItem, id: Date.now().toString(), dayIndex: selectedDayIdx, location: editingItineraryItem.location || 'TBD', notes: editingItineraryItem.notes || '' } as ItineraryItem];
        }
        return { ...prev, itinerary: [...newItinerary].sort((a,b) => a.time.localeCompare(b.time)) };
    });
    setIsItineraryModalOpen(false);
  };

  const handleSmartPlan = async (dayIndex: number) => {
    setAiLoading(true);
    const dateStr = getDaysArray(data.startDate, data.endDate)[dayIndex].toISOString().split('T')[0];
    const dayItems = data.itinerary.filter(i => i.dayIndex === dayIndex).map(i => i.title);
    const suggestions = await generateItinerarySuggestion(data.destination, dateStr, dayItems);
    if (suggestions.length > 0) {
      const newItems = suggestions.map((s, idx) => ({ id: Date.now() + idx + '', dayIndex, time: s.time || '10:00', title: s.title || 'New Activity', location: s.location || '', notes: s.notes || 'Suggested by AI' }));
      setData(prev => ({ ...prev, itinerary: [...prev.itinerary, ...newItems].sort((a, b) => a.time.localeCompare(b.time)) }));
    }
    setAiLoading(false);
  };

  const handleAddMember = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newMemberName.trim()) { alert("請輸入成員名字"); return; }
    const colors = ['bg-blue-500', 'bg-red-500', 'bg-green-500', 'bg-yellow-500', 'bg-purple-500', 'bg-indigo-500', 'bg-pink-500', 'bg-orange-500'];
    const color = colors[data.members.length % colors.length];
    setData(prev => ({ ...prev, members: [...prev.members, { id: Date.now() + '', name: newMemberName.trim(), avatarColor: color }] }));
    setNewMemberName('');
  };

  const switchTrip = (tripId: string) => {
    const target = savedTrips.find(t => t.id === tripId);
    if (target) { setData(target); setTripManagerOpen(false); setActiveTab('HOME'); }
  };

  const createNewTrip = () => {
    const newId = 'trip_' + Date.now();
    setEditingTrip({ id: newId, title: '新旅程', destination: '目的地', startDate: new Date().toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0] });
    setIsEditTripModalOpen(true);
  };

  const saveTripInfo = () => {
    if (!editingTrip.title) return;
    if (savedTrips.find(t => t.id === editingTrip.id)) { setData(prev => ({ ...prev, ...editingTrip as any })); } 
    else {
      const cleanChecklists = JSON.parse(JSON.stringify(DEFAULT_TRIP.checklists)).map((cat: any) => ({ ...cat, items: cat.items.map((item: any) => ({ ...item, checked: false })) }));
      const newTrip: TripData = { ...DEFAULT_TRIP, ...editingTrip as any, id: editingTrip.id!, members: [{ id: '1', name: '我', avatarColor: 'bg-stone-400' }], checklists: cleanChecklists, wallets: JSON.parse(JSON.stringify(DEFAULT_TRIP.wallets)), bookings: [], itinerary: [], expenses: [] };
      setSavedTrips(prev => [...prev, newTrip]); setData(newTrip); setActiveTab('HOME'); setTripManagerOpen(false);
    }
    setIsEditTripModalOpen(false);
  };

  const deleteTrip = (tripId: string) => {
    if (!confirm("確定要刪除這個旅程嗎？")) return;
    const remaining = savedTrips.filter(t => t.id !== tripId);
    setSavedTrips(remaining.length ? remaining : [{...DEFAULT_TRIP, id: 'def_'+Date.now()}]);
    if (data.id === tripId) setData(remaining.length ? remaining[0] : {...DEFAULT_TRIP, id: 'def_'+Date.now()});
  };

  const jumpToBooking = (bookingId: string) => {
    const booking = data.bookings.find(b => b.id === bookingId);
    if (booking) {
      setViewingBooking(booking);
      setIsItineraryDetailModalOpen(false);
      setIsBookingDetailModalOpen(true);
    }
  };

  const renderHome = () => {
    const today = new Date().getTime();
    const start = new Date(data.startDate).getTime();
    const diff = Math.ceil((start - today) / (1000 * 60 * 60 * 24));
    return (
      <div className="space-y-6 pb-20">
        <div className="bg-morandi-500 rounded-b-[2.5rem] p-6 text-white shadow-float pt-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl"></div>
          <div className="flex justify-between items-start mb-6 relative z-10">
            <button onClick={() => setTripManagerOpen(true)} className="bg-white/10 p-2.5 rounded-full backdrop-blur-md flex items-center gap-2 hover:bg-white/20 transition border border-white/10">
              <Menu size={18} /> <span className="text-xs font-bold tracking-wide">我的旅程</span>
            </button>
            <button onClick={() => setMemberModalOpen(true)} className="bg-white/10 p-2.5 rounded-full backdrop-blur-md hover:bg-white/20 transition border border-white/10"><Users size={18} /></button>
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2 opacity-80"><MapPin size={14} /><span className="text-sm font-medium tracking-wider uppercase">{data.destination}</span></div>
            <div className="flex items-center gap-3 mb-6">
                 <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">{data.title}</h1>
                 <button onClick={() => { setEditingTrip(data); setIsEditTripModalOpen(true); }} className="text-white/60 hover:text-white transition"><Edit2 size={16}/></button>
            </div>
          </div>
          <div className="flex gap-4 relative z-10">
            <div className="bg-white/10 rounded-2xl p-4 flex-1 backdrop-blur-sm border border-white/10">
              <p className="text-xs text-morandi-100 mb-1 font-medium tracking-wider">倒數</p><p className="text-3xl font-bold">{diff > 0 ? diff : 0}<span className="text-sm font-normal ml-1 opacity-80">Days</span></p>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 flex-1 backdrop-blur-sm border border-white/10">
              <p className="text-xs text-morandi-100 mb-1 font-medium tracking-wider">日期</p>
              <p className="text-sm font-bold leading-relaxed">{data.startDate.replace(/-/g, '.')} <br/> {data.endDate.replace(/-/g, '.')} </p>
            </div>
          </div>
        </div>
        <div className="px-5">
          <div className="bg-white rounded-[2rem] p-5 shadow-soft flex items-center justify-between border-l-4 border-morandi-coffee">
             <div>
                <p className="text-gray-700 text-xs font-bold mb-1 tracking-wider uppercase">總消費 (TWD)</p>
                <p className="text-2xl font-bold text-morandi-800 tracking-tight">{formatMoney(getTotalSpentHomeCurrency(), data.settings.homeCurrency)}</p>
             </div>
             <div onClick={() => setActiveTab('WALLET')} className="w-12 h-12 bg-morandi-50 rounded-full flex items-center justify-center text-morandi-600 cursor-pointer hover:bg-morandi-100 transition shadow-sm"><ChevronRight size={20} /></div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 px-5">
           <button onClick={() => setActiveTab('ITINERARY')} className="bg-white p-5 rounded-[2rem] flex flex-col items-center gap-3 text-morandi-600 hover:shadow-soft transition group">
              <div className="p-3 bg-morandi-50 rounded-full group-hover:scale-110 transition duration-300"><Calendar size={24} className="text-morandi-coffee" /></div><span className="font-bold text-sm tracking-wide text-gray-700">行程表</span>
           </button>
           <button onClick={() => setActiveTab('WALLET')} className="bg-white p-5 rounded-[2rem] flex flex-col items-center gap-3 text-morandi-600 hover:shadow-soft transition group">
              <div className="p-3 bg-orange-50 rounded-full group-hover:scale-110 transition duration-300 text-orange-400"><Wallet size={24} /></div><span className="font-bold text-sm tracking-wide text-gray-700">記帳</span>
           </button>
        </div>
      </div>
    );
  };
  
  const renderBookings = () => {
      const filteredBookings = data.bookings.filter(b => { if (bookingTab === 'OTHER') return b.type === 'OTHER' || !b.type; return b.type === bookingTab; });
      return (
        <div className="pb-24 pt-8 h-full flex flex-col bg-paper">
            <div className="px-5 mb-4 flex justify-between items-center shrink-0">
                <h2 className="text-2xl font-bold text-morandi-900 tracking-wide">預訂管理</h2>
            </div>
            <div className="px-5 mb-6 overflow-x-auto no-scrollbar shrink-0">
                <div className="flex gap-2 w-max">
                    {[{ id: 'FLIGHT', label: '機票', icon: Plane }, { id: 'HOTEL', label: '住宿', icon: Bed }, { id: 'CAR', label: '租車', icon: Car }, { id: 'OTHER', label: '其它', icon: Ticket }].map(tab => {
                        const isActive = bookingTab === tab.id;
                        return (<button key={tab.id} onClick={() => setBookingTab(tab.id as any)} className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold transition-all ${isActive ? 'bg-morandi-500 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-100'}`}><tab.icon size={16} />{tab.label}</button>)
                    })}
                </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 space-y-4 no-scrollbar">
                {filteredBookings.length === 0 ? (<div className="text-center py-10 text-gray-600">尚無預訂</div>) : (
                    filteredBookings.map(booking => (
                        <div key={booking.id} onClick={() => { setViewingBooking(booking); setIsBookingDetailModalOpen(true); }} className="bg-white rounded-[1.5rem] p-5 shadow-soft border border-transparent hover:border-morandi-100 transition group relative overflow-hidden cursor-pointer active:scale-[0.98]">
                             <div className="flex justify-between items-start mb-4 relative z-10">
                                <div className="flex items-center gap-2">
                                     <div className={`p-2 rounded-xl ${booking.type === 'FLIGHT' ? 'bg-blue-50 text-blue-500' : booking.type === 'HOTEL' ? 'bg-orange-50 text-orange-500' : booking.type === 'CAR' ? 'bg-green-50 text-green-500' : 'bg-gray-100 text-gray-700'}`}>
                                         {booking.type === 'FLIGHT' && <Plane size={18} />} {booking.type === 'HOTEL' && <Bed size={18} />} {booking.type === 'CAR' && <Car size={18} />} {booking.type === 'OTHER' && <Ticket size={18} />}
                                     </div>
                                     {booking.type === 'FLIGHT' && <span className="text-[10px] px-2 py-1 rounded-full font-bold tracking-wide bg-blue-50 text-blue-700">{booking.departureDate}</span>}
                                     {booking.type === 'HOTEL' && <span className="text-[10px] px-2 py-1 rounded-full font-bold tracking-wide bg-orange-50 text-orange-700">{booking.checkInDate}</span>}
                                     {(booking.type === 'OTHER' || booking.type === 'CAR') && <span className="text-[10px] px-2 py-1 rounded-full font-bold tracking-wide bg-gray-100 text-gray-700">{booking.date || booking.pickupDate}</span>}
                                </div>
                                <div className="flex gap-2">
                                    {booking.confirmationImage && <div className="p-1.5 text-morandi-600 bg-morandi-50 rounded-lg"><ImageIcon size={16}/></div>}
                                    <button onClick={(e) => { e.stopPropagation(); setEditingBooking(booking); setIsBookingModalOpen(true); }} className="p-1.5 text-gray-400 hover:text-morandi-500 hover:bg-morandi-50 rounded-lg transition"><Edit2 size={16} /></button>
                                    <button onClick={(e) => { e.stopPropagation(); if(confirm("確定刪除?")) setData(prev => ({...prev, bookings: prev.bookings.filter(b => b.id !== booking.id)})); }} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-50 rounded-lg transition"><Trash2 size={16} /></button> </div>
                             </div>
                             <div className="relative z-10">
                                {booking.type === 'FLIGHT' && (<><div className="flex items-center justify-between mb-2 px-1"><h3 className="font-bold text-2xl text-gray-800">{booking.originAirport || 'ORIGIN'}</h3><div className="flex-1 border-t-2 border-dashed border-gray-200 mx-4 relative top-0.5"><Plane size={24} className="absolute -top-[14px] left-1/2 -translate-x-1/2 text-gray-300 rotate-90" /></div><h3 className="font-bold text-2xl text-gray-800">{booking.destinationAirport || 'DEST'}</h3></div><div className="flex justify-between text-sm font-bold text-morandi-600 mb-3 px-1"><span>{booking.departureTime || '--:--'}</span><span className="text-gray-700 text-xs font-medium">{booking.title} {booking.flightNumber}</span><span>{booking.arrivalTime || '--:--'}</span></div><div className="flex items-center justify-between gap-2 text-xs text-gray-700 font-bold bg-gray-50 p-2.5 rounded-xl border border-gray-100">
                                    <span className={`px-2 py-0.5 rounded-full ${booking.status === 'BOOKED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{booking.status}</span>
                                    {booking.luggageWeight && <span className="flex items-center gap-1.5 text-morandi-600"><Luggage size={14}/> {booking.luggageWeight}</span>}
                                </div></>)}
                                {booking.type === 'HOTEL' && (<><h3 className="font-bold text-xl text-gray-800 mb-1">{booking.title}</h3><div className="flex items-center gap-2 text-sm text-gray-700 mb-3 font-medium"><Calendar size={14} className="text-morandi-400" /><span>{booking.checkInDate}</span><ArrowRight size={12} /><span>{booking.checkOutDate}</span></div><div className="flex justify-between items-center bg-orange-50/50 p-2.5 rounded-xl border border-orange-100/30"><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${booking.status === 'BOOKED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{booking.status}</span><span className="font-bold text-orange-600">{booking.price ? formatMoney(booking.price, booking.currency || data.settings.tripCurrency) : '--'}</span></div></>)}
                                {booking.type === 'CAR' && (<><h3 className="font-bold text-xl text-gray-800 mb-2">{booking.rentalCompany || '租車公司'}</h3><div className="space-y-2 mb-3 bg-gray-50 p-3 rounded-2xl border border-gray-100">
                                  <div className="flex justify-between items-center text-xs font-medium">
                                    <span className="text-gray-500 uppercase flex items-center gap-1"><ArrowRight size={10} className="text-green-500"/> 取車</span>
                                    <span className="text-gray-800 font-bold">{booking.pickupDate} {booking.pickupTime}</span>
                                  </div>
                                  <div className="flex justify-between items-center text-xs font-medium">
                                    <span className="text-gray-500 uppercase flex items-center gap-1"><ArrowLeftRight size={10} className="text-red-400 rotate-90"/> 還車</span>
                                    <span className="text-gray-800 font-bold">{booking.dropoffDate} {booking.dropoffTime}</span>
                                  </div>
                                </div><div className="flex justify-start"><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${booking.status === 'BOOKED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{booking.status}</span></div></>)}
                                {(booking.type === 'OTHER' || !booking.type) && (<><h3 className="font-bold text-xl text-gray-800 mb-1">{booking.title}</h3><p className="text-sm text-gray-700 font-medium mb-3">{booking.date}</p><div className="flex justify-start"><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${booking.status === 'BOOKED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{booking.status}</span></div></>)}
                             </div>
                        </div>
                    ))
                )}
            </div>
            <button onClick={() => { setEditingBooking({ type: bookingTab }); setIsBookingModalOpen(true); }} className="fixed bottom-24 right-5 bg-morandi-500 text-white p-4 rounded-[1.5rem] shadow-float hover:bg-morandi-600 transition active:scale-95 z-30"><Plus size={26} /></button>
        </div>
      );
  };

  const renderChecklists = () => {
    const listIdMap = { 'PRET': 'cl_pretrip', 'LUGG': 'cl_luggage', 'SHOP': 'cl_shopping' };
    const activeList = data.checklists.find(c => c.id === listIdMap[prepTab]);
    if (!activeList) return null;

    const renderItem = (item: ChecklistItem) => (
      <div key={item.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-xl group transition relative">
        <div onClick={() => setData(prev => {
          const newChecklists = prev.checklists.map(c => {
            if (c.id !== listIdMap[prepTab]) return c;
            const newItems = c.items.map(itm => itm.id === item.id ? { ...itm, checked: !itm.checked } : itm);
            return { ...c, items: newItems };
          });
          return { ...prev, checklists: newChecklists };
        })} className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 cursor-pointer ${item.checked ? 'bg-morandi-50 border-morandi-500' : 'border-gray-500 hover:border-morandi-400'}`}> {item.checked && <CheckSquare size={12} className="text-white" />} </div>
        
        {item.image && (
          <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-gray-100 shadow-sm cursor-pointer" onClick={() => window.open(item.image)}>
            <img src={item.image} alt="Ref" className={`w-full h-full object-cover ${item.checked ? 'grayscale opacity-40' : ''}`} />
          </div>
        )}

        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2"> <span className={`font-bold text-gray-800 transition-colors ${item.checked ? "text-gray-500 line-through" : ""}`}>{item.text}</span> </div>
            {item.note && <p className={`text-xs text-gray-700 mt-1 ${item.checked ? "opacity-50" : ""}`}>{item.note}</p>}
        </div>
        <div className="flex gap-1 shrink-0 self-center opacity-0 group-hover:opacity-100 transition">
            <button onClick={() => { setActiveChecklistId(listIdMap[prepTab]); setEditingChecklistItem(item); setIsChecklistModalOpen(true); }} className="text-gray-500 hover:text-morandi-400"><Edit2 size={14}/></button>
            <button onClick={() => { if(confirm("刪除此項目?")) setData(prev => {
              const newChecklists = prev.checklists.map(c => {
                if (c.id !== listIdMap[prepTab]) return c;
                return { ...c, items: c.items.filter(i => i.id !== item.id) };
              });
              return { ...prev, checklists: newChecklists };
            }); }} className="text-gray-500 hover:text-red-400"><Trash2 size={14}/></button>
        </div>
      </div>
    );

    const luggageGroups: Record<string, ChecklistItem[]> = {};
    if (prepTab === 'LUGG') {
        activeList.items.forEach(item => {
            const cat = item.category || '其它';
            if (!luggageGroups[cat]) luggageGroups[cat] = [];
            luggageGroups[cat].push(item);
        });
    }

    return (
      <div className="pb-24 pt-8 h-full flex flex-col bg-paper">
         <div className="px-5 mb-4 flex justify-between items-center shrink-0"> <h2 className="text-2xl font-bold text-morandi-900 tracking-wide">準備清單</h2> </div>
         <div className="px-5 mb-6 shrink-0">
            <div className="bg-gray-100 p-1 rounded-2xl flex">
                {[{ id: 'PRET', label: '行前準備', icon: FileCheck }, { id: 'LUGG', label: '行李清單', icon: Briefcase }, { id: 'SHOP', label: '採購清單', icon: ShoppingBag }].map(tab => (
                  <button key={tab.id} onClick={() => setPrepTab(tab.id as any)} className={`flex-1 py-2 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 transition-all duration-300 ${prepTab === tab.id ? 'bg-white text-morandi-800 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}> <tab.icon size={16} /> {tab.label} </button>
                ))}
            </div>
         </div>
         <div className="flex-1 overflow-y-auto px-5 no-scrollbar space-y-4">
            {prepTab === 'LUGG' ? ( Object.keys(luggageGroups).length === 0 ? (<div className="text-center py-10 text-gray-700 bg-white rounded-[2rem] shadow-soft">清單是空的</div>) : (
                  Object.keys(LUGGAGE_PRESETS).concat(Object.keys(luggageGroups).filter(k => !LUGGAGE_PRESETS[k])).map(groupName => {
                    const items = luggageGroups[groupName];
                    if (!items || items.length === 0) return null;
                    return (
                      <div key={groupName} className="bg-white rounded-[2rem] shadow-soft overflow-hidden">
                        <div className="bg-morandi-50/50 p-4 px-6 font-bold text-morandi-800 text-sm tracking-wide border-b border-gray-100 flex justify-between items-center">
                           <span>{groupName}</span> <span className="text-[10px] bg-white px-2 py-0.5 rounded-full text-morandi-500">{items.length}</span>
                        </div>
                        <div className="p-2"> {items.map(item => renderItem(item))} </div>
                      </div>
                    );
                  })
                )
            ) : (
                <div className="bg-white rounded-[2rem] shadow-soft overflow-hidden p-3">
                   {activeList.items.length === 0 ? (<div className="text-center py-10 text-gray-700">清單是空的</div>) : ( activeList.items.map(item => renderItem(item)) )}
                </div>
            )}
            <div className="pt-2 flex gap-3">
                <button onClick={() => { setActiveChecklistId(listIdMap[prepTab]); setEditingChecklistItem({}); setIsChecklistModalOpen(true); }} className="flex-1 text-sm text-white font-bold flex items-center justify-center gap-2 py-4 bg-morandi-500 rounded-2xl shadow-float transition hover:bg-morandi-600"> <Plus size={18} /> 新增項目 </button>
                {prepTab === 'LUGG' && ( <button onClick={() => { setActiveChecklistId('cl_luggage'); setIsImportModalOpen(true); }} className="px-6 text-sm text-morandi-600 font-bold flex items-center justify-center gap-2 bg-morandi-50 rounded-2xl border border-morandi-100 hover:bg-morandi-100 transition"> <Download size={18} /> 常見清單 </button> )}
            </div>
         </div>
      </div>
    );
  };

  const renderItinerary = () => { 
    const days = getDaysArray(data.startDate, data.endDate);
    const selectedDay = days[selectedDayIdx];
    if (!selectedDay && days.length > 0) { setSelectedDayIdx(0); return null; }
    if (days.length === 0) { return <div className="p-10 text-center text-gray-700">請先設定正確的旅遊日期</div> }
    const dateStr = selectedDay.toISOString().split('T')[0];
    const weather = weatherMap[dateStr];
    const dayItems = data.itinerary.filter(i => i.dayIndex === selectedDayIdx).sort((a,b) => a.time.localeCompare(b.time));

    const renderCalendarView = () => {
        const start = new Date(data.startDate); const end = new Date(data.endDate); const tripDaysStr = days.map(d => d.toISOString().split('T')[0]); const months = []; let current = new Date(start.getFullYear(), start.getMonth(), 1); const endMonth = new Date(end.getFullYear(), end.getMonth(), 1);
        while (current <= endMonth) { months.push(new Date(current)); current.setMonth(current.getMonth() + 1); }
        return ( 
            <div className="px-5 pb-24 space-y-8 animate-fade-in overflow-y-auto no-scrollbar"> 
                {months.map(month => { 
                    const monthName = month.toLocaleString('default', { month: 'long', year: 'numeric' }); const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(); const firstDayOfWeek = new Date(month.getFullYear(), month.getMonth(), 1).getDay(); const blanks = Array(firstDayOfWeek).fill(null); const monthDays = Array.from({ length: daysInMonth }, (_, i) => i + 1); 
                    return ( 
                        <div key={month.toISOString()}> 
                            <h3 className="font-bold text-lg mb-4 text-morandi-900 sticky top-0 bg-paper py-2 z-10">{monthName}</h3> 
                            <div className="grid grid-cols-7 gap-1 text-center mb-2"> {['S','M','T','W','T','F','S'].map(d => <span key={d} className="text-xs font-bold text-gray-600">{d}</span>)} </div> 
                            <div className="grid grid-cols-7 gap-y-3 gap-x-1"> 
                                {blanks.map((_, i) => <div key={`blank-${i}`} />)} 
                                {monthDays.map(d => { 
                                    const currentDate = new Date(month.getFullYear(), month.getMonth(), d); const dStr = currentDate.toISOString().split('T')[0]; const isTripDay = tripDaysStr.includes(dStr); const tripDayIdx = tripDaysStr.indexOf(dStr); const isSelected = selectedDayIdx === tripDayIdx; const hasItems = isTripDay && data.itinerary.some(item => item.dayIndex === tripDayIdx); 
                                    return ( 
                                        <div key={dStr} className="flex flex-col items-center"> 
                                            <button disabled={!isTripDay} onClick={() => { if (isTripDay) { setSelectedDayIdx(tripDayIdx); setItineraryViewMode('LIST'); } }} className={` w-10 h-10 rounded-[12px] flex flex-col items-center justify-center relative transition-all duration-300 ${isTripDay ? isSelected ? 'bg-morandi-500 text-white shadow-md scale-110' : 'bg-white text-morandi-800 shadow-sm border border-transparent hover:border-morandi-200' : 'text-gray-400' } `} > 
                                                <span className={`text-sm font-bold ${!isTripDay ? 'font-normal' : ''}`}>{d}</span> {hasItems && ( <div className={`w-1 h-1 rounded-full mt-0.5 ${isSelected ? 'bg-morandi-200' : 'bg-morandi-400'}`}></div> )} 
                                            </button> 
                                        </div> 
                                    ) 
                                })} 
                            </div> 
                        </div> 
                    ) 
                })} 
            </div> 
        )
    };

    return ( 
        <div className="pt-8 h-full flex flex-col"> 
            <div className="px-5 mb-4 flex justify-between items-center"> <h2 className="text-2xl font-bold text-morandi-900 tracking-wide"> {itineraryViewMode === 'LIST' ? '每日行程' : '行程日曆'} </h2> <button onClick={() => setItineraryViewMode(itineraryViewMode === 'LIST' ? 'CALENDAR' : 'LIST')} className="p-2.5 bg-white rounded-full shadow-sm text-morandi-600 hover:bg-morandi-50 transition border border-gray-100 active:scale-95" > {itineraryViewMode === 'LIST' ? <CalendarDays size={20} /> : <LayoutList size={20} />} </button> </div> 
            {itineraryViewMode === 'CALENDAR' ? renderCalendarView() : ( 
                <> 
                    <div className="px-5 mb-6 overflow-x-auto no-scrollbar pb-2"> <div className="flex gap-3 w-max"> {days.map((day, idx) => { const isSelected = idx === selectedDayIdx; const weekDay = day.toLocaleDateString('en-US', { weekday: 'short' }); const dateNum = day.getDate(); return ( <button key={idx} onClick={() => setSelectedDayIdx(idx)} className={`flex flex-col items-center justify-center min-w-[3.5rem] h-[4.5rem] rounded-[1.5rem] transition-all duration-300 border-b-2 ${ isSelected ? 'bg-morandi-500 border-morandi-coffee text-white shadow-lg scale-105' : 'bg-white border-transparent text-gray-700 shadow-sm hover:bg-gray-50' }`} > <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-morandi-100' : 'text-gray-600'}`}>{weekDay}</span> <span className="text-xl font-bold mt-1">{dateNum}</span> </button> ) })} </div> </div> 
                    <div className="flex-1 overflow-y-auto px-5 space-y-4 pb-24 no-scrollbar"> 
                        <div className={`rounded-[2.2rem] py-3 px-5 shadow-float transition-all duration-500 overflow-hidden relative ${weather?.isHistorical ? 'bg-gradient-to-br from-[#5D6D7E] to-[#2C3E50]' : 'bg-gradient-to-br from-[#324238] to-[#243029]'} text-white`}> 
                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
                            <div className="flex justify-between items-start mb-2 relative z-10"> 
                                <div className="flex items-center gap-2"> 
                                    <div className={`h-2 w-2 rounded-full ${weather?.isHistorical ? 'bg-stone-300' : 'bg-yellow-400 animate-pulse'}`}></div> 
                                    <p className="text-[10px] font-black uppercase tracking-widest text-white/70">
                                        {weather?.regionName || "九州區域"} · {weather?.isHistorical ? '3月歷史平均' : '當日氣象預報'}
                                    </p> 
                                </div> 
                                <button onClick={() => fetchWeather(dateStr, selectedDayIdx)} disabled={isWeatherLoading} className="text-white/40 hover:text-white transition p-1"> 
                                    <RefreshCw size={14} className={isWeatherLoading ? "animate-spin" : ""} /> 
                                </button> 
                            </div> 
                            <div className="flex items-center justify-between relative z-10"> 
                                <div className="flex-1 min-w-0"> 
                                    {isWeatherLoading ? ( 
                                        <div className="space-y-2 animate-pulse">
                                          <div className="h-10 bg-white/10 rounded-2xl w-32"></div>
                                          <div className="h-3 bg-white/10 rounded-lg w-24"></div>
                                        </div>
                                    ) : ( 
                                        <div className="flex flex-col">
                                          <p className="text-4xl font-black tracking-tighter text-white"> {weather?.maxTemp ?? '--'}° </p> 
                                          <div className="flex flex-wrap gap-4 mt-2">
                                             <div className="flex items-center gap-1.5">
                                                <ThermometerSun size={13} className="text-orange-400" />
                                                <span className="text-[11px] font-bold">{weather?.maxTemp ?? '--'}°C</span>
                                             </div>
                                             <div className="flex items-center gap-1.5">
                                                <ThermometerSnowflake size={13} className="text-blue-300" />
                                                <span className="text-[11px] font-bold">{weather?.minTemp ?? '--'}°C</span>
                                             </div>
                                             <div className="flex items-center gap-1.5">
                                                <Droplets size={13} className="text-blue-400" />
                                                <span className="text-[11px] font-bold">{weather?.rain ?? 0}mm</span>
                                             </div>
                                          </div>
                                        </div>
                                    )} 
                                </div> 
                                <div className={`w-16 h-16 bg-white/10 backdrop-blur-xl rounded-[1.5rem] flex items-center justify-center shadow-inner shrink-0 border border-white/20 transition-transform hover:scale-105`}> 
                                    {isWeatherLoading ? <Activity size={22} className="animate-pulse text-white/50" /> : getWeatherIconByCode(weather?.code, weather?.text || "", 44)} 
                                </div> 
                            </div>
                            {weather?.outfit && !isWeatherLoading && (
                                <div className="mt-2 pt-2 border-t border-white/10 relative z-10">
                                    <div className="flex items-start gap-3">
                                        <div className={`p-1.5 rounded-xl shrink-0 bg-white/10`}>
                                            <Shirt size={14} className="text-white"/>
                                        </div>
                                        <p className="text-[10px] font-bold text-white/80 leading-relaxed pt-0.5">{weather.outfit}</p>
                                    </div>
                                </div>
                            )}
                        </div> 
                        
                        <div className="flex justify-between items-center py-2"> <span className="text-sm font-bold text-gray-600 tracking-wider uppercase">行程時間軸</span> <button onClick={() => handleSmartPlan(selectedDayIdx)} disabled={aiLoading} className="flex items-center gap-1.5 bg-white text-morandi-600 border border-morandi-200 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm hover:bg-morandi-50 disabled:opacity-50 transition"> <Sparkles size={14} className={aiLoading ? "animate-spin" : ""} /> {aiLoading ? "思考中..." : "AI 建議"} </button> </div> 
                        <div className="space-y-4 relative"> 
                            <div className="absolute left-[3.5rem] top-4 bottom-4 w-0.5 bg-gray-100 -z-10"></div> 
                            {dayItems.length === 0 ? ( <div className="bg-white rounded-[2rem] p-8 text-center shadow-sm border border-dashed border-gray-200"> <p className="text-gray-700 font-medium">尚無行程</p> </div> ) : ( 
                                dayItems.map(item => {
                                  const hasBooking = !!item.bookingId;
                                  return ( 
                                    <div key={item.id} className="flex gap-6 group relative"> 
                                        <div className="w-14 shrink-0 text-right pr-3 pt-4"> <span className="text-base font-bold text-morandi-coffee whitespace-nowrap">{item.time}</span> </div> 
                                        <div className="w-3 h-3 bg-morandi-400 rounded-full mt-5 border-2 border-white ring-4 ring-gray-50 absolute left-[3.25rem] shrink-0 z-10"></div> 
                                        <div onClick={() => { setViewingItineraryItem(item); setIsItineraryDetailModalOpen(true); }} 
                                             className={`flex-1 min-w-0 p-4 rounded-[1.5rem] shadow-sm hover:shadow-md transition border-2 cursor-pointer active:scale-[0.98] ${
                                                hasBooking 
                                                ? 'bg-white border-morandi-500 border-l-[10px] ring-2 ring-morandi-50 shadow-float' 
                                                : 'bg-white border-transparent'
                                             }`}> 
                                            <div className="flex justify-between items-start"> 
                                                <div className="flex flex-col gap-2">
                                                  <h4 className={`font-bold text-[17px] leading-snug flex items-center gap-2 ${hasBooking ? 'text-morandi-900' : 'text-gray-800'}`}>
                                                    {item.title}
                                                    {hasBooking && <Ticket size={16} strokeWidth={2.5} className="text-morandi-500 shrink-0" />}
                                                  </h4> 
                                                </div>
                                                <div className="flex gap-1 shrink-0 ml-2"> 
                                                  <button onClick={(e) => { e.stopPropagation(); setEditingItineraryItem(item); setIsItineraryModalOpen(true); }} className="text-gray-400 hover:text-morandi-500 p-1"><Edit2 size={14}/></button> 
                                                  <button onClick={(e) => { e.stopPropagation(); if(confirm("確定刪除？")) setData(p => ({...p, itinerary: p.itinerary.filter(i => i.id !== item.id)})); }} className="text-gray-400 hover:text-red-400 p-1"><Trash2 size={14}/></button> 
                                                </div> 
                                            </div> 
                                            <div className={`flex items-center gap-1.5 text-xs mt-2.5 font-medium w-fit px-2 py-1 rounded-lg ${hasBooking ? 'bg-morandi-50 text-morandi-700' : 'bg-gray-50 text-gray-800'}`}> 
                                              <MapPin size={12} className={hasBooking ? 'text-morandi-500' : 'text-gray-400'}/> {item.location} 
                                            </div> 
                                            {item.notes && <p className="text-sm text-gray-600 mt-3 leading-relaxed break-words whitespace-pre-wrap line-clamp-2">{item.notes}</p>} 
                                            <div className="mt-3 flex justify-end gap-2 border-t border-gray-50 pt-3"> 
                                                <a onClick={(e) => e.stopPropagation()} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`} target="_blank" rel="noreferrer" className={`text-xs px-3 py-1.5 rounded-full font-bold transition ${hasBooking ? 'bg-morandi-500 text-white' : 'bg-morandi-50 text-morandi-600'}`}>導航</a> 
                                            </div> 
                                        </div> 
                                    </div> 
                                  )
                                }) 
                            )} 
                        </div> 
                        <button onClick={() => { setEditingItineraryItem({ time: '12:00', dayIndex: selectedDayIdx }); setIsItineraryModalOpen(true); }} className="w-full py-4 rounded-[1.5rem] border-2 border-dashed border-gray-200 text-gray-700 font-bold flex items-center justify-center gap-2 hover:bg-white hover:border-morandi-300 hover:text-morandi-500 transition mt-4 mb-20"> <Plus size={18} /> 新增行程 </button> 
                    </div> 
                </> 
            )} 
        </div> 
    );
  };

  const renderWallet = () => {
    return (
      <div className="pb-40 pt-8 h-full bg-paper flex flex-col">
        <div className="px-5 mb-4 flex justify-between items-center shrink-0">
           <h2 className="text-2xl font-bold text-morandi-900 tracking-wide">記帳本</h2>
           <button onClick={() => setSettingsModalOpen(true)} className="bg-white p-2.5 rounded-full shadow-sm text-gray-800 hover:bg-gray-50 transition border border-gray-100"> <Settings size={20} /> </button>
        </div>
        <div className="px-5 mb-4 shrink-0">
            <div className="bg-gray-100 p-1 rounded-2xl flex relative">
                <button onClick={() => setWalletTab('LOG')} className={`flex-1 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 relative z-10 ${walletTab === 'LOG' ? 'bg-white text-morandi-800 shadow-sm' : 'text-gray-700 hover:text-gray-800'}`}> <List size={16} /> 交易明細 </button>
                <button onClick={() => setWalletTab('STATS')} className={`flex-1 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 relative z-10 ${walletTab === 'STATS' ? 'bg-white text-morandi-800 shadow-sm' : 'text-gray-700 hover:text-gray-800'}`}> <ChartPie size={16} /> 消費統計 </button>
            </div>
        </div>

        {walletTab === 'LOG' && (
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-4">
            <div className="px-5 overflow-x-auto no-scrollbar flex gap-3 snap-x pb-4 shrink-0">
              {data.wallets.map(wallet => {
                const balance = calculateWalletBalance(wallet);
                const isSelected = selectedWalletId === wallet.id;
                return (
                  <div key={wallet.id} onClick={() => setSelectedWalletId(isSelected ? null : wallet.id)} className={`min-w-[165px] p-3 rounded-[1.4rem] shadow-soft snap-center relative overflow-hidden group cursor-pointer transition-all duration-300 border-2 ${isSelected ? 'bg-morandi-50 border-morandi-coffee' : 'bg-white border-transparent'}`}>
                      <div className={`absolute top-0 right-0 p-8 rounded-bl-[3rem] opacity-10 transition-colors group-hover:opacity-20 ${wallet.type === 'CASH' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                      <div className="flex justify-between items-center mb-3 relative z-10">
                        <div className={`p-2 rounded-xl ${wallet.type === 'CASH' ? 'bg-green-50 text-green-700' : wallet.type === 'CREDIT' ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'}`}> {wallet.type === 'CASH' ? <Banknote size={16} /> : wallet.type === 'CREDIT' ? <CreditCard size={16} /> : <Wallet size={16} />} </div>
                        <span className="text-[9px] font-bold bg-gray-100 px-2 py-0.5 rounded-full text-gray-700 tracking-wide">{wallet.currency}</span>
                      </div>
                      <p className="text-xs text-gray-700 font-bold tracking-tight mb-0.5 truncate">{wallet.name}</p>
                      <p className={`text-[19px] font-bold tracking-tight ${balance < 0 ? 'text-red-500' : 'text-morandi-900'} truncate`}> {formatMoney(balance, wallet.currency)} </p>
                      {isSelected && <div className="absolute top-3 right-3 text-morandi-coffee"><CheckSquare size={14} fill="currentColor" className="text-white"/></div>}
                  </div>
                );
              })}
              <button onClick={() => { setEditingWallet({ type: 'CASH', currency: data.settings.tripCurrency, initialBalance: 0 }); setIsWalletModalOpen(true); }} className="min-w-[50px] flex items-center justify-center bg-gray-100 rounded-[1.6rem] text-gray-600 hover:bg-gray-200 transition"> <Plus size={20} /> </button>
            </div>
            
            <div className="px-5 pb-24">
              <div className="flex justify-between items-end mb-4">
                  <div className="flex flex-col">
                      <h3 className="font-bold text-morandi-900 ml-1 text-lg">交易明細</h3>
                      {selectedCategoryId && (
                        <span className="text-[10px] font-bold bg-morandi-100 text-morandi-700 px-2 py-0.5 rounded-full mt-1 ml-1 w-fit"> 類別: {EXPENSE_CATEGORIES.find(c => c.id === selectedCategoryId)?.name} </span>
                      )}
                  </div>
                  <div className="flex gap-2">
                    {(selectedWalletId || selectedCategoryId) && (
                      <button onClick={() => { setSelectedWalletId(null); setSelectedCategoryId(null); }} className="text-xs text-morandi-500 font-bold flex items-center gap-1 mb-1"> <Filter size={12} /> 清除篩選 </button>
                    )}
                  </div>
              </div>

              {Object.keys(expensesGroupedByDate).length === 0 ? (<div className="text-center py-10 text-gray-700">沒有找到交易紀錄</div>) : (
                Object.keys(expensesGroupedByDate).map(date => (
                  <div key={date} className="mb-6 animate-fade-in">
                    <div className="flex items-center gap-2 mb-3"> <div className="h-4 w-1 bg-morandi-coffee rounded-full"></div> <h4 className="text-sm font-bold text-gray-800">{date}</h4> </div>
                    <div className="space-y-2.5">
                      {expensesGroupedByDate[date].map(expense => {
                        const cat = EXPENSE_CATEGORIES.find(c => c.id === expense.category); const wallet = data.wallets.find(w => w.id === expense.walletId); const toWallet = data.wallets.find(w => w.id === expense.toWalletId); const type = expense.type || 'EXPENSE';
                        return (
                          <div key={expense.id} onClick={() => { setTransactionType(type); setNewExpense(expense); setExpenseModalOpen(true); }} className={`bg-white py-3 px-4 rounded-[1.2rem] shadow-sm flex items-center gap-3 hover:shadow-md transition cursor-pointer active:scale-95 border-l-4 ${type === 'INCOME' ? 'border-l-green-400' : type === 'TRANSFER' ? 'border-l-blue-400' : 'border-l-transparent'}`}>
                              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm shadow-inner shrink-0 ${type === 'EXPENSE' ? 'bg-gray-50' : type === 'INCOME' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}> {type === 'EXPENSE' && cat && <cat.icon size={18} color={cat.color} />} {type === 'INCOME' && <TrendingUp size={18} />} {type === 'TRANSFER' && <ArrowLeftRight size={18} />} </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center">
                                   <p className="font-bold text-gray-800 text-[15px] truncate"> {type === 'EXPENSE' ? cat?.name : type === 'INCOME' ? '收入' : '轉帳'} {expense.note && <span className="text-gray-700 font-normal text-xs ml-1">- {expense.note}</span>} </p>
                                   <div className="text-right"> <p className={`font-bold text-[15px] ${type === 'INCOME' ? 'text-green-600' : type === 'TRANSFER' ? 'text-blue-600' : 'text-morandi-900'}`}> {type === 'INCOME' ? '+' : ''} {formatMoney(expense.amount, expense.currency)} </p> </div>
                                </div>
                                <div className="flex justify-between items-center mt-0.5">
                                   <p className="text-xs text-gray-600 font-medium flex items-center gap-1"> {type === 'TRANSFER' ? (<span className="flex items-center gap-1"> {wallet?.name} <ArrowRight size={10}/> {toWallet?.name} </span>) : (<span>{wallet?.name}</span>)} {expense.receiptImage && <ImageIcon size={10} className="text-morandi-500" />} </p>
                                   {type === 'EXPENSE' && expense.currency !== data.settings.homeCurrency && ( <p className="text-xs text-gray-600">≈ {formatMoney(convertToHome(expense.amount, expense.currency, expense.walletId), data.settings.homeCurrency)}</p> )}
                                </div>
                              </div>
                              <button onClick={(e) => { e.stopPropagation(); setExpenseToDelete(expense.id); }} className="text-gray-500 hover:text-red-400 ml-1"> <Trash2 size={14}/> </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {walletTab === 'STATS' && (
          <div className="flex-1 overflow-y-auto no-scrollbar px-5 pb-24 animate-fade-in space-y-6">
             <div className="bg-white rounded-[2rem] p-6 shadow-soft">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xs font-bold text-gray-700 tracking-widest uppercase text-center flex-1 ml-8"> {selectedWalletId ? `${data.wallets.find(w => w.id === selectedWalletId)?.name} 分類統計` : "總消費分類統計"} </h3>
                    <button onClick={() => setStatsCurrency(prev => prev === 'HOME' ? 'TRIP' : 'HOME')} className="bg-gray-100 px-2 py-1 rounded-lg text-[10px] font-bold text-morandi-600 border border-gray-200"> {statsCurrency === 'HOME' ? data.settings.homeCurrency : data.settings.tripCurrency} </button>
                </div>
                <div className="h-[200px] w-full">
                   {statsPieData.length > 0 ? (
                     <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                          <Pie 
                            data={statsPieData} 
                            cx="50%" cy="50%" 
                            innerRadius={60} 
                            outerRadius={80} 
                            paddingAngle={6} 
                            dataKey="value" 
                            stroke="none"
                            onClick={(clickData) => {
                                if (clickData && clickData.id) {
                                    setSelectedCategoryId(clickData.id);
                                    setWalletTab('LOG');
                                }
                            }}
                          >
                            {statsPieData.map((entry, index) => ( <Cell key={`cell-${index}`} fill={entry.color} className="cursor-pointer hover:opacity-80 transition" /> ))}
                          </Pie>
                          <RechartsTooltip formatter={(val: number) => formatMoney(val, statsCurrency === 'HOME' ? data.settings.homeCurrency : data.settings.tripCurrency)} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 20px rgba(0,0,0,0.1)' }} />
                       </PieChart>
                     </ResponsiveContainer>
                   ) : ( <div className="h-full flex items-center justify-center text-gray-500 font-medium">尚無消費資料</div> )}
                </div>
                {statsPieData.length > 0 && (
                  <div className="text-center -mt-32 mb-16 relative pointer-events-none">
                     <p className="text-xs text-gray-500 font-bold mb-1">總額</p>
                     <p className="text-xl font-bold text-morandi-900"> {formatMoney(totalExpenseInStats, statsCurrency === 'HOME' ? data.settings.homeCurrency : data.settings.tripCurrency)} </p>
                  </div>
                )}
                <div className="space-y-2 mt-4">
                  {[...statsPieData].sort((a,b) => b.value - a.value).map((item, idx) => (
                    <div key={idx} onClick={() => { setSelectedCategoryId(item.id); setWalletTab('LOG'); }} className="flex items-center justify-between text-xs py-1.5 px-2 hover:bg-morandi-50 rounded-xl transition cursor-pointer active:scale-95 group">
                       <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                          <span className="font-bold text-gray-700">{item.name}</span>
                       </div>
                       <div className="text-right flex items-center gap-3">
                          <p className="font-bold text-gray-800">{formatMoney(item.value, statsCurrency === 'HOME' ? data.settings.homeCurrency : data.settings.tripCurrency)}</p>
                          <p className="text-gray-500 font-medium w-8 text-right"> {((item.value / totalExpenseInStats) * 100).toFixed(0)}% </p>
                          <ChevronRight size={14} className="text-gray-300 group-hover:text-morandi-400 transition" />
                       </div>
                    </div>
                  ))}
                </div>
             </div>
             {!selectedWalletId && walletCurrencyStats.length > 0 && (
                <div className="bg-white rounded-[2rem] p-6 shadow-soft animate-slide-up">
                    <h3 className="text-xs font-bold text-gray-700 tracking-widest uppercase text-center mb-6">錢包消費統計 (原幣)</h3>
                    <div className="space-y-5">
                        {walletCurrencyStats.map((item, idx) => {
                            const maxAmount = Math.max(...walletCurrencyStats.map(s => s.amount));
                            const barWidth = (item.amount / maxAmount) * 100;
                            return (
                                <div key={idx}>
                                    <div className="flex justify-between items-end mb-1.5 px-1">
                                        <div className="flex items-center gap-2"> <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div> <span className="font-bold text-sm text-gray-800">{item.walletName} <span className="text-[10px] font-normal text-gray-500">({item.currency})</span></span> </div>
                                        <div className="text-right"> <span className="font-bold text-gray-900 text-sm">{formatMoney(item.amount, item.currency)}</span> </div>
                                    </div>
                                    <div className="w-full h-1.5 bg-gray-50 rounded-full overflow-hidden"> <div className="h-full transition-all duration-1000 ease-out" style={{ width: `${barWidth}%`, backgroundColor: item.color }}></div> </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
             )}
          </div>
        )}
        <button onClick={() => { setNewExpense({ currency: data.settings.tripCurrency, date: new Date().toISOString().split('T')[0], splitWith: [], category: 'food', id: undefined, receiptImage: undefined, type: 'EXPENSE', toCurrency: data.settings.tripCurrency }); setTransactionType('EXPENSE'); setExpenseModalOpen(true); }} className="fixed bottom-24 right-5 bg-morandi-500 text-white p-4 rounded-[1.5rem] shadow-float hover:bg-morandi-600 transition active:scale-95 z-30"> <Plus size={26} /> </button>
      </div>
    );
  };

  return (
    <div className="h-screen w-full flex flex-col bg-paper max-w-md mx-auto relative overflow-hidden shadow-2xl border-x border-white">
      <div className="flex-1 overflow-y-auto no-scrollbar bg-paper">
         {activeTab === 'HOME' && renderHome()} {activeTab === 'BOOKING' && renderBookings()} {activeTab === 'PREP' && renderChecklists()} {activeTab === 'ITINERARY' && renderItinerary()} {activeTab === 'WALLET' && renderWallet()}
      </div>
      <div className="bg-white/90 backdrop-blur-md px-6 py-2 flex justify-between items-center z-40 pb-4 rounded-t-[2rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] border-t border-white/50 absolute bottom-0 w-full">
         <TabButton active={activeTab === 'HOME'} onClick={() => setActiveTab('HOME')} icon={Home} label="首頁" />
         <TabButton active={activeTab === 'BOOKING'} onClick={() => setActiveTab('BOOKING')} icon={Plane} label="預訂" />
         <TabButton active={activeTab === 'PREP'} onClick={() => setActiveTab('PREP')} icon={CheckSquare} label="準備" />
         <TabButton active={activeTab === 'ITINERARY'} onClick={() => setActiveTab('ITINERARY')} icon={Calendar} label="行程" />
         <TabButton active={activeTab === 'WALLET'} onClick={() => setActiveTab('WALLET')} icon={Wallet} label="記帳" />
      </div>

      <Modal isOpen={isItineraryDetailModalOpen} onClose={() => setIsItineraryDetailModalOpen(false)} title="行程詳情">
        {viewingItineraryItem && (
          <div className="space-y-6">
            <div className="p-4 bg-morandi-50 rounded-2xl flex items-center gap-4 border-l-4 border-morandi-coffee">
              <div className="p-3 bg-white rounded-xl shadow-sm text-morandi-600">
                <Clock size={24} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-500 uppercase tracking-widest">{viewingItineraryItem.time}</h4>
                <h3 className="text-xl font-bold text-morandi-900">{viewingItineraryItem.title}</h3>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-3">
              <MapPin size={20} className="text-morandi-500 mt-1 shrink-0" />
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase mb-1">地點</p>
                <p className="font-bold text-gray-800 text-lg leading-snug">{viewingItineraryItem.location}</p>
              </div>
            </div>

            <div className="bg-morandi-50/30 p-5 rounded-2xl border border-morandi-100/50">
              <div className="flex items-center gap-2 mb-3 text-morandi-700 font-bold"><AlignLeft size={18} />備註說明</div>
              <p className="text-gray-800 text-lg leading-relaxed whitespace-pre-wrap">{viewingItineraryItem.notes || '尚無備註資訊。'}</p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              {viewingItineraryItem.bookingId && (
                <button onClick={() => jumpToBooking(viewingItineraryItem.bookingId!)} className="w-full bg-blue-500 text-white py-4 rounded-2xl font-bold shadow-float flex items-center justify-center gap-2 hover:bg-blue-600 transition">
                  <Link2 size={20} /> 查看預訂詳情
                </button>
              )}
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(viewingItineraryItem.location)}`} target="_blank" rel="noreferrer" className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float flex items-center justify-center gap-2 hover:bg-morandi-600 transition">
                <ExternalLink size={20} /> 在地圖中查看 (導航)
              </a>
              <div className="flex gap-3">
                <button onClick={() => { setIsItineraryDetailModalOpen(false); setEditingItineraryItem(viewingItineraryItem); setIsItineraryModalOpen(true); }} className="flex-1 py-3 bg-white border border-morandi-200 text-morandi-600 rounded-xl font-bold hover:bg-morandi-50 transition">編輯</button>
                <button onClick={() => setIsItineraryDetailModalOpen(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition">關閉</button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isBookingDetailModalOpen} onClose={() => setIsBookingDetailModalOpen(false)} title="預訂詳情">
        {viewingBooking && (
          <div className="space-y-6">
            <div className={`p-4 rounded-2xl flex items-center gap-4 ${viewingBooking.type === 'FLIGHT' ? 'bg-blue-50' : viewingBooking.type === 'HOTEL' ? 'bg-orange-50' : viewingBooking.type === 'CAR' ? 'bg-green-50' : 'bg-gray-50'} border-l-4 border-morandi-coffee`}>
              <div className="p-3 bg-white rounded-xl shadow-sm text-morandi-600">
                {viewingBooking.type === 'FLIGHT' && <Plane size={24} />}
                {viewingBooking.type === 'HOTEL' && <Bed size={24} />}
                {viewingBooking.type === 'CAR' && <Car size={24} />}
                {viewingBooking.type === 'OTHER' && <Ticket size={24} />}
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-500 uppercase tracking-widest">{viewingBooking.type}</h4>
                <h3 className="text-xl font-bold text-morandi-900">{viewingBooking.title || viewingBooking.rentalCompany}</h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">狀態</p>
                <p className={`font-bold ${viewingBooking.status === 'BOOKED' ? 'text-green-600' : 'text-yellow-600'}`}>{viewingBooking.status}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">價格</p>
                <p className="font-bold text-morandi-900">{viewingBooking.price ? formatMoney(viewingBooking.price, viewingBooking.currency || data.settings.tripCurrency) : '尚未記錄'}</p>
              </div>
            </div>

            {viewingBooking.type === 'FLIGHT' && (
              <div className="bg-white p-5 rounded-2xl border-2 border-morandi-100 space-y-4 shadow-sm">
                <div className="flex justify-between items-center text-center">
                  <div className="flex-1">
                    <p className="text-2xl font-bold text-gray-900">{viewingBooking.originAirport}</p>
                    <p className="text-sm font-bold text-morandi-600">{viewingBooking.departureTime}</p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase">{viewingBooking.departureDate}</p>
                  </div>
                  <div className="flex-1 flex flex-col items-center gap-1 opacity-40">
                    <span className="text-[9px] font-black">{viewingBooking.flightNumber}</span>
                    <div className="w-full border-t-2 border-dotted border-gray-300 relative"><Plane size={14} className="absolute -top-[7.5px] left-1/2 -translate-x-1/2 rotate-90" /></div>
                  </div>
                  <div className="flex-1">
                    <p className="text-2xl font-bold text-gray-900">{viewingBooking.destinationAirport}</p>
                    <p className="text-sm font-bold text-morandi-600">{viewingBooking.arrivalTime}</p>
                  </div>
                </div>
                {viewingBooking.luggageWeight && (
                  <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                    <Luggage size={16} className="text-morandi-400" />
                    <span className="text-sm font-bold text-gray-700">行李資訊：{viewingBooking.luggageWeight}</span>
                  </div>
                )}
              </div>
            )}

            {viewingBooking.type === 'HOTEL' && (
              <div className="bg-white p-5 rounded-2xl border border-gray-100 space-y-3 shadow-sm">
                 <div className="flex justify-between items-center text-sm font-bold">
                    <span className="text-gray-500 uppercase flex items-center gap-1"><ArrowRight size={12} className="text-morandi-coffee"/> 入住</span>
                    <span>{viewingBooking.checkInDate}</span>
                 </div>
                 <div className="flex justify-between items-center text-sm font-bold">
                    <span className="text-gray-500 uppercase flex items-center gap-1"><ArrowDown size={12} className="text-red-400 rotate-180"/> 退房</span>
                    <span>{viewingBooking.checkOutDate}</span>
                 </div>
              </div>
            )}

            {viewingBooking.type === 'CAR' && (
               <div className="bg-white p-5 rounded-2xl border border-gray-100 space-y-4 shadow-sm">
                  <div className="flex justify-between items-center border-b border-gray-50 pb-3">
                     <div className="flex flex-col">
                        <span className="text-[10px] font-black text-morandi-coffee uppercase tracking-widest mb-1">Pickup 取車</span>
                        <p className="text-lg font-black text-gray-800">{viewingBooking.pickupDate}</p>
                        <p className="text-sm font-bold text-morandi-600">{viewingBooking.pickupTime}</p>
                     </div>
                     <ArrowRight size={24} className="text-gray-200" />
                     <div className="flex flex-col text-right">
                        <span className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-1">Dropoff 還車</span>
                        <p className="text-lg font-black text-gray-800">{viewingBooking.dropoffDate}</p>
                        <p className="text-sm font-bold text-morandi-600">{viewingBooking.dropoffTime}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-2">
                     <Car size={16} className="text-morandi-400" />
                     <span className="text-sm font-bold text-gray-700">{viewingBooking.rentalCompany}</span>
                  </div>
               </div>
            )}

            <div className="bg-morandi-50/30 p-5 rounded-2xl border border-morandi-100/50">
              <div className="flex items-center gap-2 mb-3 text-morandi-700 font-bold"><AlignLeft size={18} />備註說明</div>
              <p className="text-gray-800 text-lg leading-relaxed whitespace-pre-wrap">{viewingBooking.notes || '尚無備註資訊。'}</p>
            </div>

            {viewingBooking.confirmationImage && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-morandi-700 font-bold px-1"><ImageIcon size={18}/> 訂單確認文件/照片</div>
                <div className="rounded-[1.5rem] overflow-hidden border border-gray-200 shadow-sm">
                   <img src={viewingBooking.confirmationImage} alt="Booking Confirmation" className="w-full h-auto object-cover max-h-[300px] cursor-pointer" onClick={() => window.open(viewingBooking.confirmationImage)} />
                </div>
              </div>
            )}

            {viewingBooking.bookingUrl && (
              <a href={viewingBooking.bookingUrl} target="_blank" rel="noreferrer" className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float flex items-center justify-center gap-2 hover:bg-morandi-600 transition">
                <ExternalLink size={20} /> 前往預訂網頁
              </a>
            )}
            
            <div className="flex gap-3 pt-2">
              <button onClick={() => { setIsBookingDetailModalOpen(false); setEditingBooking(viewingBooking); setIsBookingModalOpen(true); }} className="flex-1 py-3 bg-white border border-morandi-200 text-morandi-600 rounded-xl font-bold hover:bg-morandi-50 transition">編輯資訊</button>
              <button onClick={() => setIsBookingDetailModalOpen(false)} className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition">關閉</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isChecklistModalOpen} onClose={() => { setIsChecklistModalOpen(false); setEditingChecklistItem({}); }} title={editingChecklistItem.id ? "編輯項目" : "新增項目"}>
          <div className="space-y-4">
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">項目名稱</label> <input type="text" value={editingChecklistItem.text || ''} onChange={e => setEditingChecklistItem({...editingChecklistItem, text: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" placeholder="輸入名稱" /> </div>
              <div> <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">類別</label>
                  <div className="flex flex-wrap gap-2">
                     {activeChecklistId === 'cl_pretrip' && PRE_TRIP_CATEGORIES.map(cat => ( <button key={cat.id} onClick={() => setEditingChecklistItem({...editingChecklistItem, category: cat.label})} className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition ${editingChecklistItem.category === cat.label ? 'border-morandi-400 bg-morandi-50 text-morandi-800' : 'border-gray-100 bg-white text-gray-700'}`}><cat.icon size={14} /> {cat.label}</button> ))}
                     {activeChecklistId === 'cl_shopping' && SHOPPING_CATEGORIES.map(cat => ( <button key={cat.id} onClick={() => setEditingChecklistItem({...editingChecklistItem, category: cat.label})} className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition ${editingChecklistItem.category === cat.label ? 'border-morandi-400 bg-morandi-50 text-morandi-800' : 'border-gray-100 bg-white text-gray-700'}`}><cat.icon size={14} /> {cat.label}</button> ))}
                     {activeChecklistId === 'cl_luggage' && Object.keys(LUGGAGE_PRESETS).map(key => ( <button key={key} onClick={() => setEditingChecklistItem({...editingChecklistItem, category: key})} className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition ${editingChecklistItem.category === key ? 'border-morandi-400 bg-morandi-50 text-morandi-800' : 'border-gray-100 bg-white text-gray-700'}`}>{key}</button> ))}
                  </div>
              </div>
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">備註</label> <input type="text" value={editingChecklistItem.note || ''} onChange={e => setEditingChecklistItem({...editingChecklistItem, note: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" placeholder="數量、規格..." /> </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">參考照片 (拍攝/上傳)</label>
                <input type="file" accept="image/*" capture="environment" ref={checklistImageRef} className="hidden" onChange={handleChecklistImageUpload} />
                {editingChecklistItem.image ? (
                  <div className="relative rounded-2xl overflow-hidden border border-gray-200 group">
                    <img src={editingChecklistItem.image} alt="Ref" className="w-full h-40 object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-4">
                       <button onClick={() => checklistImageRef.current?.click()} className="p-2 bg-white rounded-full text-gray-800 shadow-sm"><RefreshCw size={18}/></button>
                       <button onClick={() => setEditingChecklistItem(prev => ({ ...prev, image: undefined }))} className="p-2 bg-red-500 rounded-full text-white shadow-sm"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => checklistImageRef.current?.click()} className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-700 font-bold flex items-center justify-center gap-2 hover:bg-gray-50 hover:border-morandi-300 hover:text-morandi-500 transition">
                    <Camera size={20} /> 拍攝商品或清單照片
                  </button>
                )}
              </div>

              <button onClick={handleSaveChecklistItem} className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float mt-2 hover:bg-morandi-600 transition">{editingChecklistItem.id ? "儲存更新" : "確認新增"}</button>
          </div>
      </Modal>

      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title="匯入行李清單" zIndex="z-[60]">
          <div className="flex flex-col h-[60vh]">
              <div className="flex overflow-x-auto no-scrollbar gap-2 mb-4 pb-2 border-b border-gray-100"> {Object.keys(LUGGAGE_PRESETS).map(key => ( <button key={key} onClick={() => setImportTab(key)} className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition ${importTab === key ? 'bg-morandi-500 text-white' : 'bg-gray-100 text-gray-700'}`}>{key}</button> ))} </div>
              <div className="flex-1 overflow-y-auto space-y-2">
                  {LUGGAGE_PRESETS[importTab].map(item => {
                      const isSelected = importSelection.includes(item);
                      return ( <div key={item} onClick={() => { if (isSelected) setImportSelection(prev => prev.filter(i => i !== item)); else setImportSelection(prev => [...prev, item]); }} className={`p-3 rounded-xl border flex justify-between items-center cursor-pointer transition ${isSelected ? 'border-morandi-coffee bg-morandi-50' : 'border-gray-100'}`}> <span className={`text-sm font-bold ${isSelected ? 'text-morandi-900' : 'text-gray-800'}`}>{item}</span> <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSelected ? 'bg-morandi-coffee border-morandi-coffee' : 'border-gray-500'}`}>{isSelected && <CheckSquare size={12} className="text-white" />}</div> </div> )
                  })}
              </div>
              <div className="pt-4 border-t border-gray-100 mt-2"> <button onClick={handleImportLuggage} className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float hover:bg-morandi-600 transition">匯入選取項目 ({importSelection.length})</button> </div>
          </div>
      </Modal>

      <Modal isOpen={isItineraryModalOpen} onClose={() => setIsItineraryModalOpen(false)} title={editingItineraryItem.id ? "編輯行程" : "新增行程"}>
          <div className="space-y-4">
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">時間</label> <div className="relative"> <Clock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700" size={16} /> <input type="time" value={editingItineraryItem.time || ''} onChange={e => setEditingItineraryItem({...editingItineraryItem, time: e.target.value})} className="w-full p-4 pl-12 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" /> </div> </div>
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">標題</label> <input type="text" placeholder="e.g. 參觀美術館" value={editingItineraryItem.title || ''} onChange={e => setEditingItineraryItem({...editingItineraryItem, title: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" /> </div>
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">地點</label> <div className="relative"> <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700" size={16} /> <input type="text" placeholder="e.g. 東京六本木" value={editingItineraryItem.location || ''} onChange={e => setEditingItineraryItem({...editingItineraryItem, location: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" /> </div> </div>
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">關聯預訂 (選填)</label> 
                <select value={editingItineraryItem.bookingId || ''} onChange={e => setEditingItineraryItem({...editingItineraryItem, bookingId: e.target.value || undefined})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200">
                  <option value="">-- 無關聯預訂 --</option>
                  {data.bookings.map(b => (
                    <option key={b.id} value={b.id}>
                      [{b.type}] {b.title || b.rentalCompany || '未具名預訂'}
                    </option>
                  ))}
                </select>
              </div>
              <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">筆記</label> <div className="relative"> <AlignLeft className="absolute left-4 top-4 text-gray-700" size={16} /> <textarea rows={3} placeholder="e.g. 門票已預訂" value={editingItineraryItem.notes || ''} onChange={e => setEditingItineraryItem({...editingItineraryItem, notes: e.target.value})} className="w-full p-4 pl-12 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200 resize-none" /> </div> </div>
              <button onClick={handleSaveItineraryItem} className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float mt-2 hover:bg-morandi-600 transition">{editingItineraryItem.id ? "更新行程" : "新增行程"}</button>
          </div>
      </Modal>

      <Modal isOpen={isTripManagerOpen} onClose={() => setTripManagerOpen(false)} title="我的旅程">
         <div className="space-y-4">
            {savedTrips.map(trip => (
               <div key={trip.id} onClick={() => switchTrip(trip.id)} className={`p-5 rounded-[1.5rem] border-2 transition-all cursor-pointer relative group ${trip.id === data.id ? 'border-morandi-coffee bg-morandi-50' : 'border-gray-100 bg-white hover:border-morandi-200'}`}>
                  <div className="flex justify-between items-start"> <div> <h4 className="font-bold text-morandi-900 text-lg">{trip.title}</h4> <p className="text-sm text-gray-700 flex items-center gap-1 mt-1 font-medium"><MapPin size={12} /> {trip.destination}</p> <p className="text-xs text-gray-700 mt-3 font-medium bg-white px-2 py-1 rounded-lg w-fit">{trip.startDate} - {trip.endDate}</p> </div> {trip.id === data.id && <span className="bg-morandi-coffee text-white text-[10px] px-2.5 py-1 rounded-full font-bold shadow-sm tracking-wide">當前</span>} </div>
                  <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-morandi-100/50"> <button onClick={(e) => { e.stopPropagation(); setEditingTrip(trip); setIsEditTripModalOpen(true); }} className="p-2 text-gray-500 hover:text-morandi-600 rounded-full transition"><Edit2 size={16} /></button> <button onClick={(e) => { e.stopPropagation(); deleteTrip(trip.id); }} className="p-2 text-gray-500 hover:text-red-400 rounded-full transition"><Trash2 size={16} /></button> </div>
               </div>
            ))}
            <button onClick={createNewTrip} className="w-full py-4 border-2 border-dashed border-gray-300 rounded-[1.5rem] text-gray-700 font-bold flex items-center justify-center gap-2 hover:border-morandi-400 hover:text-morandi-500 hover:bg-white transition"><Plus size={20} /> 新增旅程</button>
         </div>
      </Modal>

      <Modal isOpen={isEditTripModalOpen} onClose={() => setIsEditTripModalOpen(false)} title={editingTrip.id && savedTrips.find(t => t.id === editingTrip.id) ? "編輯旅程" : "新增旅程"}>
         <div className="space-y-4">
            <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">旅程名稱</label> <input type="text" value={editingTrip.title || ''} onFocus={(e) => e.target.value === '新旅程' && setEditingTrip({...editingTrip, title: ''})} onChange={e => setEditingTrip({...editingTrip, title: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" placeholder="e.g. 東京五日遊" /> </div>
            <div> <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">目的地</label> <input type="text" value={editingTrip.destination || ''} onFocus={(e) => e.target.value === '目的地' && setEditingTrip({...editingTrip, destination: ''})} onChange={e => setEditingTrip({...editingTrip, destination: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" placeholder="e.g. 日本東京" /> </div>
            <div className="grid grid-cols-2 gap-4"> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">開始日期</label><input type="date" value={editingTrip.startDate || ''} onChange={e => setEditingTrip({...editingTrip, startDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-sm text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" /></div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">結束日期</label><input type="date" value={editingTrip.endDate || ''} onChange={e => setEditingTrip({...editingTrip, endDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-sm text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" /></div> </div>
            <button onClick={saveTripInfo} className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float mt-2 hover:bg-morandi-600 transition">儲存</button>
         </div>
      </Modal>

      <Modal isOpen={isExpenseModalOpen} onClose={() => setExpenseModalOpen(false)} title={newExpense.id ? "編輯紀錄" : "新增紀錄"}>
         <div className="space-y-5">
            <div className="bg-gray-100 p-1 rounded-xl flex mb-2">
                <button onClick={() => setTransactionType('EXPENSE')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${transactionType === 'EXPENSE' ? 'bg-white shadow-sm text-morandi-800' : 'text-gray-700'}`}>支出</button>
                <button onClick={() => setTransactionType('INCOME')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${transactionType === 'INCOME' ? 'bg-white shadow-sm text-green-600' : 'text-gray-700'}`}>收入</button>
                <button onClick={() => setTransactionType('TRANSFER')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${transactionType === 'TRANSFER' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-700'}`}>轉帳</button>
            </div>
             <div> <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">日期</label> <div className="relative"> <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-700" size={16} /> <input type="date" value={newExpense.date || ''} onChange={e => setNewExpense({...newExpense, date: e.target.value})} className="w-full pl-12 p-4 bg-gray-50 rounded-2xl text-sm text-gray-800 font-medium focus:outline-none" /> </div> </div>
            {transactionType === 'TRANSFER' ? (
                <>
                 <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 space-y-3 relative"> <span className="absolute top-2 right-3 text-[10px] font-bold text-blue-400 uppercase">FROM</span> <div> <label className="block text-xs font-bold text-gray-700 mb-1">轉出錢包</label> <select value={newExpense.walletId || ''} onChange={(e) => { const w = data.wallets.find(w => w.id === e.target.value); setNewExpense({...newExpense, walletId: e.target.value, currency: w?.currency}); }} className="w-full p-3 bg-white rounded-xl text-sm text-gray-800 font-bold outline-none border border-transparent focus:border-blue-200"> <option value="" disabled>選擇錢包</option> {data.wallets.map(w => (<option key={w.id} value={w.id}>{w.name} ({w.currency})</option>))} </select> </div> <div> <label className="block text-xs font-bold text-gray-700 mb-1">金額 ({newExpense.currency})</label> <input type="number" inputMode="decimal" pattern="[0-9]*" value={newExpense.amount ?? ''} onChange={(e) => setNewExpense({...newExpense, amount: Number(e.target.value)})} placeholder="0.00" className="w-full bg-white rounded-xl p-3 text-xl font-bold outline-none text-gray-800 placeholder-gray-300" /> </div> </div>
                 <div className="flex justify-center -my-2 relative z-10"> <div className="bg-white p-2 rounded-full border border-gray-100 shadow-sm text-blue-400"><ArrowDown size={20} /></div> </div>
                 <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100 space-y-3 relative"> <span className="absolute top-2 right-3 text-[10px] font-bold text-green-400 uppercase">TO</span> <div> <label className="block text-xs font-bold text-gray-700 mb-1">轉入錢包</label> <select value={newExpense.toWalletId || ''} onChange={(e) => { const w = data.wallets.find(w => w.id === e.target.value); setNewExpense({...newExpense, toWalletId: e.target.value, toCurrency: w?.currency}); }} className="w-full p-3 bg-white rounded-xl text-sm text-gray-800 font-bold outline-none border border-transparent focus:border-green-200"> <option value="" disabled>選擇錢包</option> {data.wallets.map(w => (<option key={w.id} value={w.id}>{w.name} ({w.currency})</option>))} </select> </div> <div> <label className="block text-xs font-bold text-gray-700 mb-1">金額 ({newExpense.toCurrency || '?'})</label> <input type="number" inputMode="decimal" pattern="[0-9]*" value={newExpense.toAmount ?? (newExpense.currency === newExpense.toCurrency ? newExpense.amount : '')} onChange={(e) => setNewExpense({...newExpense, toAmount: Number(e.target.value)})} placeholder={newExpense.currency === newExpense.toCurrency ? "Same as above" : "0.00"} className="w-full bg-white rounded-xl p-3 text-xl font-bold outline-none text-gray-800 placeholder-gray-300" /> </div> </div>
                </>
            ) : (
                <>
                    <div> <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">金額</label> <div className="flex gap-3"> <select value={newExpense.currency} onChange={(e) => setNewExpense({...newExpense, currency: e.target.value as any})} className="bg-gray-100 rounded-xl px-3 text-sm font-bold border-none outline-none text-gray-800"> <option value={data.settings.tripCurrency}>{data.settings.tripCurrency}</option> <option value={data.settings.homeCurrency}>{data.settings.homeCurrency}</option> </select> <input type="number" inputMode="decimal" pattern="[0-9]*" value={newExpense.amount || ''} onChange={(e) => setNewExpense({...newExpense, amount: Number(e.target.value)})} placeholder="0.00" className="flex-1 bg-gray-50 rounded-2xl p-4 text-3xl font-bold outline-none text-morandi-900 placeholder-gray-300" /> </div> </div>
                    {transactionType === 'EXPENSE' && ( <div> <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">類別</label> <div className="grid grid-cols-3 gap-3"> {EXPENSE_CATEGORIES.map(cat => { const isSelected = newExpense.category === cat.id; return ( <button key={cat.id} onClick={() => setNewExpense({...newExpense, category: cat.id})} className={`p-2 rounded-2xl flex flex-col items-center gap-2 border transition-all ${isSelected ? 'shadow-sm' : 'border-transparent bg-gray-50 text-gray-500 hover:bg-gray-100'}`} style={isSelected ? { backgroundColor: `${cat.color}20`, borderColor: cat.color, color: cat.color } : {}}> <cat.icon size={20} strokeWidth={2} /> <span className="text-xs font-bold">{cat.name}</span> </button> ); })} </div> </div> )}
                    <div> <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">{transactionType === 'INCOME' ? '存入錢包 & 來源說明' : '錢包 & 備註'}</label> <select value={newExpense.walletId || ''} onChange={(e) => setNewExpense({...newExpense, walletId: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-sm text-gray-800 font-medium focus:outline-none mb-3"> <option value="" disabled>選擇錢包</option> {data.wallets.map(w => (<option key={w.id} value={w.id}>{w.name} ({w.currency})</option>))} </select> <input type="text" placeholder="備註 (選填)" value={newExpense.note || ''} onChange={(e) => setNewExpense({...newExpense, note: e.target.value})} className="w-full bg-gray-50 rounded-2xl p-4 text-sm text-gray-800 placeholder-gray-500 focus:outline-none" /> </div>
                    {transactionType === 'EXPENSE' && ( <div> <div className="flex justify-between items-end mb-2"> <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">分帳成員</label> {newExpense.amount && (newExpense.splitWith?.length || 0) > 0 ? ( <span className="text-[10px] font-bold text-morandi-600 bg-morandi-50 px-2 py-1 rounded-lg">每人: {formatMoney((newExpense.amount || 0) / (newExpense.splitWith?.length || 1), newExpense.currency || data.settings.tripCurrency)}</span> ) : ( <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded-lg">不分帳 (個人)</span> )} </div> <div className="flex flex-wrap gap-2"> {data.members.map(member => { const isSelected = newExpense.splitWith?.includes(member.id); return ( <button key={member.id} onClick={() => { const current = newExpense.splitWith || []; const updated = current.includes(member.id) ? current.filter(id => id !== member.id) : [...current, member.id]; setNewExpense({ ...newExpense, splitWith: updated }); }} className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all ${isSelected ? 'border-morandi-coffee bg-morandi-50 text-morandi-900' : 'border-transparent bg-gray-50 text-gray-700 hover:bg-gray-100'}`}> <div className={`w-5 h-5 rounded-full ${member.avatarColor}`}></div> <span className="text-xs font-bold">{member.name}</span> {isSelected && <CheckSquare size={12} className="text-morandi-coffee" />} </button> ); })} </div> </div> )}
                    <div> <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">{transactionType === 'INCOME' ? '相關照片' : '收據照片'}</label> <input type="file" accept="image/*" capture="environment" ref={fileInputRef} className="hidden" onChange={handleImageUpload} /> {newExpense.receiptImage ? ( <div className="relative rounded-2xl overflow-hidden border border-gray-200"> <img src={newExpense.receiptImage} alt="Receipt" className="w-full h-48 object-cover" /> <button onClick={() => setNewExpense(prev => ({ ...prev, receiptImage: undefined }))} className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition"><X size={16} /></button> </div> ) : ( <button onClick={() => fileInputRef.current?.click()} className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-700 font-bold flex items-center justify-center gap-2 hover:bg-gray-50 hover:border-morandi-300 hover:text-morandi-500 transition"><Camera size={20} /> 拍攝/上傳</button> )} </div>
                </>
            )}
            <button onClick={handleAddTransaction} className={`w-full text-white py-4 rounded-2xl font-bold shadow-float mt-2 transition ${transactionType === 'INCOME' ? 'bg-green-500 hover:bg-green-600' : transactionType === 'TRANSFER' ? 'bg-blue-500 hover:bg-blue-600' : 'bg-morandi-500 hover:bg-morandi-600'}`}>{newExpense.id ? "更新紀錄" : "確認新增"}</button>
         </div>
      </Modal>

      <Modal isOpen={isMemberModalOpen} onClose={() => setMemberModalOpen(false)} title="成員管理" zIndex="z-[60]">
         <div className="space-y-3">
            {data.members.map(m => ( <div key={m.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 shadow-sm"> <div className="flex items-center gap-3"> <div className={`w-12 h-12 rounded-full ${m.avatarColor} flex items-center justify-center text-white font-bold text-lg shadow-inner ring-4 ring-gray-50`}>{m.name.charAt(0).toUpperCase()}</div> <span className="font-bold text-gray-800">{m.name}</span> </div> <button onClick={() => { if (data.members.length <= 1) return; setData(p => ({...p, members: p.members.filter(x => x.id !== m.id)})); }} className="text-gray-700 hover:text-red-400"><Trash2 size={18}/></button> </div> ))}
            <form onSubmit={handleAddMember} className="flex gap-2 mt-4 pt-4 border-t border-gray-100"> <input type="text" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} placeholder="輸入新成員名字" className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-morandi-200" /> <button type="submit" className="bg-morandi-500 text-white px-4 py-3 rounded-xl font-bold shadow-sm hover:bg-morandi-600 transition">新增</button> </form>
         </div>
      </Modal>

      <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title={editingBooking.id ? "編輯預訂" : `新增預訂`}>
         <div className="space-y-4">
             <div className="grid grid-cols-4 gap-2 mb-2"> {['FLIGHT', 'HOTEL', 'CAR', 'OTHER'].map(t => ( <button key={t} onClick={() => setEditingBooking({...editingBooking, type: t as any})} className={`p-2 rounded-xl text-[10px] font-bold border transition ${editingBooking.type === t ? 'bg-morandi-50 border-morandi-coffee text-morandi-800' : 'border-gray-100 text-gray-700'}`}>{t}</button> ))} </div>
             {editingBooking.type === 'FLIGHT' && ( <> <div className="grid grid-cols-2 gap-4"> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">起飛機場</label><input type="text" placeholder="TPE" value={editingBooking.originAirport || ''} onChange={e => setEditingBooking({...editingBooking, originAirport: e.target.value.toUpperCase()})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none uppercase" /></div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">降落機場</label><input type="text" placeholder="FUK" value={editingBooking.destinationAirport || ''} onChange={e => setEditingBooking({...editingBooking, destinationAirport: e.target.value.toUpperCase()})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none uppercase" /></div> </div> <div className="grid grid-cols-2 gap-4"> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">起飛日期</label><input type="date" value={editingBooking.departureDate || ''} onChange={e => setEditingBooking({...editingBooking, departureDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">起飛時間</label><input type="time" value={editingBooking.departureTime || ''} onChange={e => setEditingBooking({...editingBooking, departureTime: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> </div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">航空公司 / 航班代號</label><div className="flex gap-2"><input type="text" placeholder="航空公司" value={editingBooking.title || ''} onChange={e => setEditingBooking({...editingBooking, title: e.target.value})} className="flex-1 p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /><input type="text" placeholder="班次" value={editingBooking.flightNumber || ''} onChange={e => setEditingBooking({...editingBooking, flightNumber: e.target.value.toUpperCase()})} className="w-32 p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none uppercase" /></div></div>
             <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">行李資訊 (重量/件數)</label><div className="relative"><Luggage className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} /><input type="text" placeholder="e.g. 23kg x 2" value={editingBooking.luggageWeight || ''} onChange={e => setEditingBooking({...editingBooking, luggageWeight: e.target.value})} className="w-full p-4 pl-12 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div></div>
             </> )}
             {editingBooking.type === 'HOTEL' && ( <> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">飯店名稱</label><input type="text" value={editingBooking.title || ''} onChange={e => setEditingBooking({...editingBooking, title: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" placeholder="e.g. 博多都酒店" /></div> <div className="grid grid-cols-2 gap-4"> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">入住日期</label><input type="date" value={editingBooking.checkInDate || ''} onChange={e => setEditingBooking({...editingBooking, checkInDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">退房日期</label><input type="date" value={editingBooking.checkOutDate || ''} onChange={e => setEditingBooking({...editingBooking, checkOutDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> </div> </> )}
             {editingBooking.type === 'CAR' && ( <> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">租車公司</label><input type="text" value={editingBooking.rentalCompany || ''} onChange={e => setEditingBooking({...editingBooking, rentalCompany: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" placeholder="e.g. Toyota Rent a Car" /></div> <div className="grid grid-cols-2 gap-4"> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">取車日期</label><input type="date" value={editingBooking.pickupDate || ''} onChange={e => setEditingBooking({...editingBooking, pickupDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">取車時間</label><input type="time" value={editingBooking.pickupTime || ''} onChange={e => setEditingBooking({...editingBooking, pickupTime: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> </div> <div className="grid grid-cols-2 gap-4"> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">還車日期</label><input type="date" value={editingBooking.dropoffDate || ''} onChange={e => setEditingBooking({...editingBooking, dropoffDate: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">還車時間</label><input type="time" value={editingBooking.dropoffTime || ''} onChange={e => setEditingBooking({...editingBooking, dropoffTime: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" /></div> </div> </> )}
             {(editingBooking.type === 'OTHER' || !editingBooking.type) && ( <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">名稱 / 標題</label><input type="text" value={editingBooking.title || ''} onChange={e => setEditingBooking({...editingBooking, title: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none" placeholder="e.g. 景點門票" /></div> )}
             
             <div className="grid grid-cols-3 gap-2"> {['BOOKED', 'PENDING', 'CANCELLED'].map(s => (<button key={s} onClick={() => setEditingBooking({...editingBooking, status: s as any})} className={`p-2 rounded-xl text-xs font-bold border transition ${editingBooking.status === s ? 'bg-morandi-50 border-morandi-coffee text-morandi-800' : 'border-gray-100 text-gray-700'}`}>{s}</button>))} </div>
             
             <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">訂單確認文件 / 照片</label>
                <input type="file" accept="image/*,application/pdf" ref={bookingFileInputRef} className="hidden" onChange={handleBookingImageUpload} />
                {editingBooking.confirmationImage ? (
                  <div className="relative rounded-2xl overflow-hidden border border-gray-200 group">
                    <img src={editingBooking.confirmationImage} alt="Booking Document" className="w-full h-32 object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-4">
                       <button onClick={() => bookingFileInputRef.current?.click()} className="p-2 bg-white rounded-full text-gray-800 shadow-sm"><RefreshCw size={18}/></button>
                       <button onClick={() => setEditingBooking(prev => ({ ...prev, confirmationImage: undefined }))} className="p-2 bg-red-500 rounded-full text-white shadow-sm"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => bookingFileInputRef.current?.click()} className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-700 font-bold flex items-center justify-center gap-2 hover:bg-gray-50 hover:border-morandi-300 hover:text-morandi-500 transition">
                    <File size={20} /> 點此上傳 (PDF/照片)
                  </button>
                )}
             </div>

             <div><label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">備註說明</label><textarea rows={4} value={editingBooking.notes || ''} onChange={e => setEditingBooking({...editingBooking, notes: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200 resize-none" placeholder="在此輸入詳細資訊、確認代碼過特別備註..." /></div>
             <button onClick={handleSaveBooking} className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float mt-2 hover:bg-morandi-600 transition">{editingBooking.id ? "儲存更新" : "新增預訂"}</button>
         </div>
      </Modal>

      <Modal isOpen={isSettingsModalOpen} onClose={() => setSettingsModalOpen(false)} title="設定">
        <div className="space-y-6">
            <div> <h4 className="font-bold text-morandi-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">匯率設定</h4> <div className="grid grid-cols-2 gap-4"> <div><label className="text-xs text-gray-700 font-bold mb-1 block">現金匯率</label><input type="number" step="0.001" inputMode="decimal" pattern="[0-9]*" value={data.settings.cashRate} onChange={(e) => setData(p => ({...p, settings: {...p.settings, cashRate: Number(e.target.value)}}))} className="w-full p-3 bg-gray-50 rounded-xl text-gray-800 font-bold" /></div> <div><label className="text-xs text-gray-700 font-bold mb-1 block">刷卡匯率</label><input type="number" step="0.001" inputMode="decimal" pattern="[0-9]*" value={data.settings.cardRate} onChange={(e) => setData(p => ({...p, settings: {...p.settings, cardRate: Number(e.target.value)}}))} className="w-full p-3 bg-gray-50 rounded-xl text-gray-800 font-bold" /></div> </div> </div>
            <div className="border-t border-gray-100 pt-4"> <h4 className="font-bold text-morandi-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">錢包管理</h4> <div className="space-y-3"> {data.wallets.map(w => { const bal = calculateWalletBalance(w); return ( <div key={w.id} className="flex justify-between items-center bg-white p-4 rounded-2xl border border-gray-100 shadow-sm"> <div><p className="text-sm font-bold text-gray-800">{w.name} <span className="text-xs font-normal text-gray-700 ml-1">({w.currency})</span></p><p className={`text-xs font-bold mt-0.5 ${bal < 0 ? 'text-red-500' : 'text-morandi-600'}`}>餘額: {formatMoney(bal, w.currency)}</p></div> <div className="flex gap-2"><button type="button" onClick={() => { setSettingsModalOpen(false); setEditingWallet(w); setIsWalletModalOpen(true); }} className="text-morandi-500 hover:text-morandi-700 text-xs font-bold px-2 py-1 bg-morandi-50 rounded-lg">編輯</button><button type="button" onClick={() => { if(confirm('確定刪除此錢包？')) setData(p => ({...p, wallets: p.wallets.filter(x => x.id !== w.id)})) }} className="text-red-600 hover:text-red-800 text-xs font-bold px-2 py-1 bg-red-50 rounded-lg">刪除</button></div> </div> ); })} <button type="button" onClick={() => { setSettingsModalOpen(false); setEditingWallet({ type: 'CASH', currency: data.settings.tripCurrency, initialBalance: 0 }); setIsWalletModalOpen(true); }} className="w-full py-3 border border-dashed border-gray-300 rounded-2xl text-xs text-gray-700 font-bold hover:border-morandi-400 hover:text-morandi-500">新增錢包</button> </div> </div>
         </div>
      </Modal>

      <Modal isOpen={isWalletModalOpen} onClose={() => setIsWalletModalOpen(false)} title={editingWallet.id ? "編輯錢包" : "新增錢包"} zIndex="z-[60]">
        <div className="space-y-5">
           <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">錢包名稱</label>
              <input type="text" value={editingWallet.name || ''} onChange={e => setEditingWallet({...editingWallet, name: e.target.value})} className="w-full p-4 bg-gray-50 rounded-2xl text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-morandi-200" placeholder="e.g. 我的現金袋" />
           </div>
           
           <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">錢包類型</label>
                <select value={editingWallet.type || 'CASH'} onChange={e => setEditingWallet({...editingWallet, type: e.target.value as any})} className="w-full p-4 bg-gray-50 rounded-2xl text-sm text-gray-800 font-bold outline-none border border-transparent focus:border-morandi-200">
                   <option value="CASH">現金</option>
                   <option value="CREDIT">信用卡</option>
                   <option value="IC_CARD">IC 卡 / 電子票證</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">使用幣別</label>
                <select value={editingWallet.currency || data.settings.tripCurrency} onChange={e => setEditingWallet({...editingWallet, currency: e.target.value as any})} className="w-full p-4 bg-gray-50 rounded-2xl text-sm text-gray-800 font-bold outline-none border border-transparent focus:border-morandi-200">
                   {['JPY', 'TWD', 'USD', 'EUR', 'KRW'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
           </div>

           <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">期初餘額 ({editingWallet.currency || data.settings.tripCurrency})</label>
              <input type="number" inputMode="decimal" pattern="[0-9]*" value={editingWallet.initialBalance ?? ''} onChange={e => setEditingWallet({...editingWallet, initialBalance: Number(e.target.value)})} className="w-full p-4 bg-gray-50 rounded-2xl text-2xl font-bold text-morandi-900 focus:outline-none focus:ring-2 focus:ring-morandi-200" placeholder="0" />
              <p className="text-[10px] text-gray-500 mt-1.5 px-1 font-medium">提示：設定該錢包開始記錄時的初始金額。</p>
           </div>

           <button onClick={handleSaveWallet} className="w-full bg-morandi-500 text-white py-4 rounded-2xl font-bold shadow-float mt-2 hover:bg-morandi-600 transition">儲存錢包設定</button>
        </div>
      </Modal>

      <Modal isOpen={!!expenseToDelete} onClose={() => setExpenseToDelete(null)} title="刪除確認" zIndex="z-[70]">
         <div className="space-y-6 text-center"> <Trash2 size={32} className="mx-auto text-red-500" /> <p className="font-bold text-gray-800">確定要刪除這筆紀錄嗎？</p> <div className="flex gap-3"><button onClick={() => setExpenseToDelete(null)} className="flex-1 py-4 bg-gray-100 rounded-2xl text-gray-800">取消</button><button onClick={() => { if(expenseToDelete) { setData(prev => ({...prev, expenses: prev.expenses.filter(e => e.id !== expenseToDelete)})); setExpenseToDelete(null); } }} className="flex-1 py-4 bg-red-500 text-white rounded-2xl">刪除</button></div> </div>
      </Modal>
    </div>
  );
}