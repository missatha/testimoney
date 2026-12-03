import { getLang } from './lang';
import type { IncomeTier } from './types';

/** English labels for data that is stored in Indonesian. */
const REGION_EN: Record<string, string> = {
  jawa: 'Java',
  bali_nt: 'Bali–Nusa Tenggara',
};
const FLAVOR_EN: Record<string, string> = {
  sumatra: 'likes spicy, coconut-milk dishes; price-sensitive; mixes Malay/Batak/Minang',
  jawa: 'most active online shoppers; quick to follow trends; loves promos and free shipping',
  bali_nt: 'Bali follows tourism trends; NTB/NTT are more frugal and focus on basic needs',
  kalimantan: 'fairly high purchasing power; expensive shipping is the main concern',
  sulawesi: 'likes bold, spicy flavors (rica-rica, sambal roa); loyal to familiar products',
  maluku: 'limited access to online stores; shipping cost and time matter',
  papua: 'shipped goods cost much more; very mindful of shipping and product durability',
};
const TIER_EN: Record<IncomeTier, string> = { rendah: 'low', menengah: 'middle', atas: 'upper' };
const OCC_EN: Record<string, string> = {
  mahasiswa: 'student',
  pensiunan: 'retiree',
  'karyawan swasta': 'private employee',
  pedagang: 'trader',
  'wirausaha kecil': 'small business owner',
  ojol: 'ride-hailing driver',
  'ibu rumah tangga': 'homemaker',
  'buruh pabrik': 'factory worker',
  PNS: 'civil servant',
  'pegawai kantoran': 'office worker',
  petani: 'farmer',
  nelayan: 'fisher',
  guru: 'teacher',
};

const en = () => getLang() === 'en';
export const regionName = (r: { id: string; name: string }) => (en() ? REGION_EN[r.id] ?? r.name : r.name);
export const flavorOf = (r: { id: string; flavor: string }) => (en() ? FLAVOR_EN[r.id] ?? r.flavor : r.flavor);
export const tierLabel = (t: IncomeTier) => (en() ? TIER_EN[t] : t);
export const occLabel = (o: string) => (en() ? OCC_EN[o] ?? o : o);
