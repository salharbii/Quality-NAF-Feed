// بيانات الشركة (تظهر في شاشة الدخول وأعلى الصفحات)
export const BRAND = {
  ar: 'شركة ناف للعلف للصناعة',
  en: 'Naf Company for Feed for Industry',
  sloganAr: 'جودة تُغذّي المستقبل',
  sloganEn: 'Quality that feeds the future',
};
export const slogan = (lang: 'ar' | 'en') => (lang === 'ar' ? BRAND.sloganAr : BRAND.sloganEn);
