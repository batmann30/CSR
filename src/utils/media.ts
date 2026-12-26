import bg3dSculpture from '../assets/images/csr_3d_bg_sculpture_1798293745753.jpg';
import projNutritionKitchen from '../assets/images/proj_nutrition_kitchen_1798293745352.jpg';
import projDigitalClassroom from '../assets/images/proj_digital_classroom_1798293746040.jpg';
import projSolarWater from '../assets/images/proj_solar_water_1798293746123.jpg';
import projWomenLivelihood from '../assets/images/proj_women_livelihood_1798293748759.jpg';
import projMobileHealthcare from '../assets/images/proj_mobile_healthcare_1798293745654.jpg';

export const BG_3D_SCULPTURE = bg3dSculpture;

const ASSET_MAP: Record<string, string> = {
  '/src/assets/images/csr_3d_bg_sculpture_1798293745753.jpg': bg3dSculpture,
  '/src/assets/images/proj_nutrition_kitchen_1798293745352.jpg': projNutritionKitchen,
  '/src/assets/images/proj_digital_classroom_1798293746040.jpg': projDigitalClassroom,
  '/src/assets/images/proj_solar_water_1798293746123.jpg': projSolarWater,
  '/src/assets/images/proj_women_livelihood_1798293748759.jpg': projWomenLivelihood,
  '/src/assets/images/proj_mobile_healthcare_1798293745654.jpg': projMobileHealthcare
};

export function resolveMediaUrl(url?: string, fallbackCategory?: string): string {
  if (url && ASSET_MAP[url]) {
    return ASSET_MAP[url];
  }
  if (url && !url.includes('unsplash.com') && !url.includes('picsum.photos')) {
    return url;
  }
  // Safe local editorial fallbacks by Schedule VII category
  switch (fallbackCategory) {
    case 'education-skills':
      return projDigitalClassroom;
    case 'environmental-sustainability':
      return projSolarWater;
    case 'rural-development':
    case 'gender-equality':
      return projWomenLivelihood;
    case 'hunger-health':
      return projNutritionKitchen;
    default:
      return projMobileHealthcare;
  }
}

export const PROJECT_COVER_PRESETS = [
  { label: 'Community Kitchen & Nutrition', url: '/src/assets/images/proj_nutrition_kitchen_1798293745352.jpg', src: projNutritionKitchen },
  { label: 'Digital Smart Classroom', url: '/src/assets/images/proj_digital_classroom_1798293746040.jpg', src: projDigitalClassroom },
  { label: 'Solar Water & Ecology', url: '/src/assets/images/proj_solar_water_1798293746123.jpg', src: projSolarWater },
  { label: 'Women Craft & Livelihood', url: '/src/assets/images/proj_women_livelihood_1798293748759.jpg', src: projWomenLivelihood },
  { label: 'Mobile Healthcare Clinic', url: '/src/assets/images/proj_mobile_healthcare_1798293745654.jpg', src: projMobileHealthcare }
];
