export type FeatureVerificationStatus = 'verified_portal' | 'pending_owner_confirmation';

export type FeatureIconKey = 'shield-check' | 'megaphone' | 'help-circle' | 'smartphone';

export interface FeatureItem {
  id: string;
  title: string;
  summary: string;
  description: string;
  icon: FeatureIconKey;
  verificationStatus: FeatureVerificationStatus;
  href?: string;
}

export interface GettingStartedStep {
  number: string;
  title: string;
  description: string;
}

/**
 * Conservative capability pillars grounded strictly in the verified portal architecture.
 * Unverified mobile app features (quizzes, certificates, offline video, etc.) are intentionally
 * NOT claimed as live facts here.
 */
export const HOME_FEATURES: readonly FeatureItem[] = [
  {
    id: 'dogrulanabilir-indirme',
    title: 'Doğrulanabilir indirme merkezi',
    summary:
      'Onaylı sürüm paketleri yalnızca HTTPS bağlantısı, kanal kontrolü ve SHA-256 bütünlük doğrulamasıyla yayımlanır.',
    description:
      'İndirme merkezi, yalnızca proje sahibi tarafından onaylanmış ve gerçek dosyadan hesaplanmış doğrulama bilgilerine sahip sürümleri etkinleştirir. Test veya beta paketleri varsayılan kararlı sürüm olarak sunulmaz.',
    icon: 'shield-check',
    verificationStatus: 'verified_portal',
    href: '/indir/',
  },
  {
    id: 'duyuru-surum-takibi',
    title: 'Düzenli duyuru ve sürüm takibi',
    summary:
      'Uygulama güncellemeleri, bakım bildirimleri ve önemli duyurular tarih sıralı ve sade bir akışta paylaşılır.',
    description:
      'Yayımlanan her duyuru kategori ve tarih bilgisiyle arşivlenir; taslak metinler yalnızca onay tamamlandığında ziyaretçilere açılır. Böylece güncel sürüm bilgilerine tek yerden erişebilirsiniz.',
    icon: 'megaphone',
    verificationStatus: 'verified_portal',
    href: '/duyurular/',
  },
  {
    id: 'destek-sss-erisimi',
    title: 'Sade destek ve SSS erişimi',
    summary:
      'Kurulum, güncelleme ve dosya doğrulama adımlarına yönelik açık yanıtlar ve destek yönlendirmeleri tek bölümde toplanır.',
    description:
      'Ziyaretçiler indirme süreci, platform desteği ve SHA-256 kontrolü hakkında sık sorulan sorulara ulaşabilir. Doğrulanmış destek kanalları tanımlandığında aynı sayfada paylaşılır.',
    icon: 'help-circle',
    verificationStatus: 'verified_portal',
    href: '/sss/',
  },
  {
    id: 'mobil-uygulama-kapisi',
    title: 'Mobil öğrenme deneyimine kapı',
    summary:
      'Eğitim deneyimi BEÜN Academy mobil uygulamasında sunulur; bu site doğrulanmış tanıtım ve indirme noktasıdır.',
    description:
      'Bu web sitesi ayrı bir öğrenme yönetim sistemi değildir. Mobil uygulamanın doğrulanmış modül ayrıntıları, uyumluluk bilgileri ve gerçek ekran görüntüleri proje sahibi onayladığında bu alanda yayımlanacaktır.',
    icon: 'smartphone',
    verificationStatus: 'pending_owner_confirmation',
    href: '/ozellikler/',
  },
];

export const FEATURE_SECTIONS: readonly FeatureItem[] = HOME_FEATURES;

export const GETTING_STARTED_STEPS: readonly GettingStartedStep[] = [
  {
    number: '01',
    title: 'İndirme merkezini ziyaret et',
    description:
      'Onaylı sürüm yayımlandığında sürüm numarası, dosya boyutu ve SHA-256 doğrulama bilgilerini kontrol ederek paketi indir.',
  },
  {
    number: '02',
    title: 'Kurulum akışını takip et',
    description:
      'Android cihazının kendi kurulum ve güvenlik adımlarını takip ederek doğrulanmış uygulama paketini yükle.',
  },
  {
    number: '03',
    title: 'Uygulamayı aç ve devam et',
    description:
      'Kurulum tamamlandığında BEÜN Academy mobil uygulamasını aç. Hesap ve kullanım yönergeleri onaylı uygulama bilgilerine göre güncellenecektir.',
  },
];
