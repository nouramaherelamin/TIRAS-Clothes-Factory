import p1 from '../assets/images/P1.jpg';
import p2 from '../assets/images/P2.jpg';
import p3 from '../assets/images/P3.webp';
import p4 from '../assets/images/P4.jpg';
import p5 from '../assets/images/P5.jpg';
import p6 from '../assets/images/P6.jpg';
import p14 from '../assets/images/P14.webp';
import p15 from '../assets/images/P15.webp';
import p16 from '../assets/images/P16.webp';
import p17 from '../assets/images/P17.webp';
import p18 from '../assets/images/P18.webp';
import p19 from '../assets/images/P19.webp';
import p20 from '../assets/images/P20.webp';
import p21 from '../assets/images/P21.webp';
import p22 from '../assets/images/P22.webp';
import p23 from '../assets/images/P23.webp';
import p24 from '../assets/images/P24.webp';
import p25 from '../assets/images/P25.webp';
import p26 from '../assets/images/P26.webp';
import p27 from '../assets/images/P27.webp';
import p28 from '../assets/images/P28.webp';
import p29 from '../assets/images/P29.webp';
import p30 from '../assets/images/P30.webp';
import p31 from '../assets/images/P31.jpg';
import p32 from '../assets/images/P32.jpg';
import p33 from '../assets/images/P33.jpg';
import p34 from '../assets/images/P34.jpg';
import p35 from '../assets/images/P35.jpg';
import p36 from '../assets/images/P36.avif';
import p37 from '../assets/images/P37.webp';
import p38 from '../assets/images/P38.webp';
import p39 from '../assets/images/P39.webp';
import p40 from '../assets/images/P40.webp';
import jeans from '../assets/images/jeans.jpeg';
import shirt from '../assets/images/shirt.jpeg';

const ASSET_MAP = {
  'P1.jpg': p1,
  'P2.jpg': p2,
  'P3.webp': p3,
  'P4.jpg': p4,
  'P5.jpg': p5,
  'P6.jpg': p6,
  'P14.webp': p14,
  'P15.webp': p15,
  'P16.webp': p16,
  'P17.webp': p17,
  'P18.webp': p18,
  'P19.webp': p19,
  'P20.webp': p20,
  'P21.webp': p21,
  'P22.webp': p22,
  'P23.webp': p23,
  'P24.webp': p24,
  'P25.webp': p25,
  'P26.webp': p26,
  'P27.webp': p27,
  'P28.webp': p28,
  'P29.webp': p29,
  'P30.webp': p30,
  'P31.jpg': p31,
  'P32.jpg': p32,
  'P33.jpg': p33,
  'P34.jpg': p34,
  'P35.jpg': p35,
  'P36.avif': p36,
  'P37.webp': p37,
  'P38.webp': p38,
  'P39.webp': p39,
  'P40.webp': p40,
  'jeans.jpeg': jeans,
  'shirt.jpeg': shirt,
};

export function resolveMediaUrl(url) {
  if (!url) return p14;
  if (url.startsWith('asset:')) {
    const key = url.slice(6);
    return ASSET_MAP[key] || p14;
  }
  return url;
}
