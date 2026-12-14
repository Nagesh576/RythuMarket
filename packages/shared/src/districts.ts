export interface TelanganaDistrictSeed {
  code: string;
  name: string;
  name_te: string;
  slug: string;
  headquarters: string;
  latitude: number;
  longitude: number;
  region: 'North' | 'Central' | 'South' | 'East' | 'West';
}

export const DEFAULT_COUNTRY = 'India';
export const DEFAULT_STATE = 'Telangana';
export const DEFAULT_STATE_CODE = 'TS';

export const TELANGANA_DISTRICTS: TelanganaDistrictSeed[] = [
  { code: 'TS-ADB', name: 'Adilabad', name_te: 'ఆదిలాబాద్', slug: 'adilabad', headquarters: 'Adilabad', latitude: 19.6641, longitude: 78.5320, region: 'North' },
  { code: 'TS-BDK', name: 'Bhadradri Kothagudem', name_te: 'భద్రాద్రి కొత్తగూడెం', slug: 'bhadradri-kothagudem', headquarters: 'Kothagudem', latitude: 17.5544, longitude: 80.6197, region: 'East' },
  { code: 'TS-HNK', name: 'Hanumakonda', name_te: 'హనుమకొండ', slug: 'hanumakonda', headquarters: 'Hanumakonda', latitude: 18.0001, longitude: 79.5581, region: 'East' },
  { code: 'TS-HYD', name: 'Hyderabad', name_te: 'హైదరాబాద్', slug: 'hyderabad', headquarters: 'Hyderabad', latitude: 17.3850, longitude: 78.4867, region: 'Central' },
  { code: 'TS-JGT', name: 'Jagtial', name_te: 'జగిత్యాల', slug: 'jagtial', headquarters: 'Jagtial', latitude: 18.7895, longitude: 78.9120, region: 'North' },
  { code: 'TS-JGN', name: 'Jangaon', name_te: 'జనగామ', slug: 'jangaon', headquarters: 'Jangaon', latitude: 17.7265, longitude: 79.1520, region: 'Central' },
  { code: 'TS-JSB', name: 'Jayashankar Bhupalpally', name_te: 'జయశంకర్ భూపాలపల్లి', slug: 'jayashankar-bhupalpally', headquarters: 'Bhupalpally', latitude: 18.4357, longitude: 79.8606, region: 'East' },
  { code: 'TS-JGD', name: 'Jogulamba Gadwal', name_te: 'జోగులాంబ గద్వాల', slug: 'jogulamba-gadwal', headquarters: 'Gadwal', latitude: 16.2336, longitude: 77.8081, region: 'South' },
  { code: 'TS-KMR', name: 'Kamareddy', name_te: 'కామారెడ్డి', slug: 'kamareddy', headquarters: 'Kamareddy', latitude: 18.3204, longitude: 78.3420, region: 'North' },
  { code: 'TS-KRM', name: 'Karimnagar', name_te: 'కరీంనగర్', slug: 'karimnagar', headquarters: 'Karimnagar', latitude: 18.4386, longitude: 79.1288, region: 'North' },
  { code: 'TS-KHM', name: 'Khammam', name_te: 'ఖమ్మం', slug: 'khammam', headquarters: 'Khammam', latitude: 17.2473, longitude: 80.1514, region: 'East' },
  { code: 'TS-KBA', name: 'Kumuram Bheem Asifabad', name_te: 'కుమురం భీమ్ ఆసిఫాబాద్', slug: 'kumuram-bheem-asifabad', headquarters: 'Asifabad', latitude: 19.3586, longitude: 79.2882, region: 'North' },
  { code: 'TS-MBD', name: 'Mahabubabad', name_te: 'మహబూబాబాద్', slug: 'mahabubabad', headquarters: 'Mahabubabad', latitude: 17.5978, longitude: 80.0020, region: 'East' },
  { code: 'TS-MBN', name: 'Mahabubnagar', name_te: 'మహబూబ్‌నగర్', slug: 'mahabubnagar', headquarters: 'Mahabubnagar', latitude: 16.7488, longitude: 78.0035, region: 'South' },
  { code: 'TS-MCL', name: 'Mancherial', name_te: 'మంచిర్యాల', slug: 'mancherial', headquarters: 'Mancherial', latitude: 18.8756, longitude: 79.4591, region: 'North' },
  { code: 'TS-MDK', name: 'Medak', name_te: 'మెదక్', slug: 'medak', headquarters: 'Medak', latitude: 18.0453, longitude: 78.2608, region: 'West' },
  { code: 'TS-MDL', name: 'Medchal–Malkajgiri', name_te: 'మేడ్చల్–మల్కాజ్‌గిరి', slug: 'medchal-malkajgiri', headquarters: 'Shamirpet', latitude: 17.5378, longitude: 78.5736, region: 'Central' },
  { code: 'TS-MLG', name: 'Mulugu', name_te: 'ములుగు', slug: 'mulugu', headquarters: 'Mulugu', latitude: 18.1924, longitude: 79.9434, region: 'East' },
  { code: 'TS-NGK', name: 'Nagarkurnool', name_te: 'నాగర్‌కర్నూల్', slug: 'nagarkurnool', headquarters: 'Nagarkurnool', latitude: 16.4843, longitude: 78.3238, region: 'South' },
  { code: 'TS-NLG', name: 'Nalgonda', name_te: 'నల్గొండ', slug: 'nalgonda', headquarters: 'Nalgonda', latitude: 17.0575, longitude: 79.2684, region: 'South' },
  { code: 'TS-NRP', name: 'Narayanpet', name_te: 'నారాయణపేట', slug: 'narayanpet', headquarters: 'Narayanpet', latitude: 16.7441, longitude: 77.4962, region: 'South' },
  { code: 'TS-NRM', name: 'Nirmal', name_te: 'నిర్మల్', slug: 'nirmal', headquarters: 'Nirmal', latitude: 19.0964, longitude: 78.3430, region: 'North' },
  { code: 'TS-NZB', name: 'Nizamabad', name_te: 'నిజామాబాద్', slug: 'nizamabad', headquarters: 'Nizamabad', latitude: 18.6725, longitude: 78.0941, region: 'North' },
  { code: 'TS-PDP', name: 'Peddapalli', name_te: 'పెద్దపల్లి', slug: 'peddapalli', headquarters: 'Peddapalli', latitude: 18.6156, longitude: 79.3812, region: 'North' },
  { code: 'TS-RJS', name: 'Rajanna Sircilla', name_te: 'రాజన్న సిరిసిల్ల', slug: 'rajanna-sircilla', headquarters: 'Sircilla', latitude: 18.3892, longitude: 78.8091, region: 'North' },
  { code: 'TS-RRD', name: 'Rangareddy', name_te: 'రంగారెడ్డి', slug: 'rangareddy', headquarters: 'Kongara Kalan', latitude: 17.2403, longitude: 78.5750, region: 'Central' },
  { code: 'TS-SRD', name: 'Sangareddy', name_te: 'సంగారెడ్డి', slug: 'sangareddy', headquarters: 'Sangareddy', latitude: 17.6140, longitude: 78.0816, region: 'West' },
  { code: 'TS-SDP', name: 'Siddipet', name_te: 'సిద్దిపేట', slug: 'siddipet', headquarters: 'Siddipet', latitude: 18.1019, longitude: 78.8520, region: 'Central' },
  { code: 'TS-SRP', name: 'Suryapet', name_te: 'సూర్యాపేట', slug: 'suryapet', headquarters: 'Suryapet', latitude: 17.1353, longitude: 79.6236, region: 'South' },
  { code: 'TS-VKB', name: 'Vikarabad', name_te: 'వికారాబాద్', slug: 'vikarabad', headquarters: 'Vikarabad', latitude: 17.3382, longitude: 77.9048, region: 'West' },
  { code: 'TS-WNP', name: 'Wanaparthy', name_te: 'వనపర్తి', slug: 'wanaparthy', headquarters: 'Wanaparthy', latitude: 16.3610, longitude: 78.0628, region: 'South' },
  { code: 'TS-WGL', name: 'Warangal', name_te: 'వరంగల్', slug: 'warangal', headquarters: 'Warangal', latitude: 17.9689, longitude: 79.5941, region: 'East' },
  { code: 'TS-YBG', name: 'Yadadri Bhuvanagiri', name_te: 'యాదాద్రి భువనగిరి', slug: 'yadadri-bhuvanagiri', headquarters: 'Bhongir', latitude: 17.5150, longitude: 78.8882, region: 'Central' },
];

export function findDistrictBySlug(slug: string): TelanganaDistrictSeed | undefined {
  return TELANGANA_DISTRICTS.find((d) => d.slug === slug);
}

export function findNearestDistrict(latitude: number, longitude: number): TelanganaDistrictSeed {
  let closest = TELANGANA_DISTRICTS[3]; // Hyderabad fallback
  let minDist = Number.POSITIVE_INFINITY;
  for (const district of TELANGANA_DISTRICTS) {
    const dist = haversineDistanceKm(latitude, longitude, district.latitude, district.longitude);
    if (dist < minDist) {
      minDist = dist;
      closest = district;
    }
  }
  return closest;
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
