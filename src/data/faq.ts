export type FaqCategory = 'Genel' | 'İndirme ve Kurulum' | 'Güvenlik ve Doğrulama' | 'Destek';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: FaqCategory;
  featuredOnHome?: boolean;
}

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  'Genel',
  'İndirme ve Kurulum',
  'Güvenlik ve Doğrulama',
  'Destek',
];

/**
 * Honest Turkish FAQ entries aligned with verified project scope.
 * Avoids fabricated emails, URLs, OS versions, or unverified app behaviors.
 */
export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'beun-academy-nedir',
    question: 'BEÜN Academy nedir?',
    answer:
      'BEÜN Academy mobil uygulamasının doğrulanmış tanıtım, duyuru ve indirme merkezidir. Eğitim deneyiminin kendisi mobil uygulamada sunulur; bu web sitesi ayrı bir öğrenci paneli veya ders oynatıcısı değildir.',
    category: 'Genel',
    featuredOnHome: true,
  },
  {
    id: 'hangi-cihazlarda-calisir',
    question: 'Hangi cihazlarda çalışır?',
    answer:
      'İlk dağıtım hedefi Android mobil cihazlar için doğrulanmış APK paketidir. Kesin minimum Android sürümü ve uyumluluk bilgileri, onaylı uygulama paketi ve derleme bilgileri paylaşıldığında indirme merkezinde yayımlanacaktır.',
    category: 'Genel',
    featuredOnHome: true,
  },
  {
    id: 'apk-nasil-indirilir-ve-kurulur',
    question: 'APK nasıl indirilir ve kurulur?',
    answer:
      'Onaylı sürüm yayımlandığında İndirme Merkezi sayfasından güncel kararlı Android APK paketini indirebilir ve Android cihazınızın kendi kurulum akışını takip edebilirsiniz. Paket henüz yayımlanmadan indirme bağlantısı etkinleştirilmez.',
    category: 'İndirme ve Kurulum',
    featuredOnHome: true,
  },
  {
    id: 'guncelleme-nasil-yapilir',
    question: 'Güncelleme nasıl yapılır?',
    answer:
      'Yeni bir kararlı sürüm duyurulduğunda Duyurular ve İndirme Merkezi sayfalarında sürüm bilgileri güncellenir. Onaylı yeni paket yayımlandığında aynı merkezden güncel dosyaya ulaşabilirsiniz.',
    category: 'İndirme ve Kurulum',
  },
  {
    id: 'indirme-baglantisi-calismiyorsa',
    question: 'İndirme bağlantısı çalışmıyorsa ne yapılır?',
    answer:
      'Sayfayı yenileyerek indirme durumunu kontrol edin. Bakım veya geçici erişim sorunu varsa paket durumu İndirme Merkezi üzerinde açıkça belirtilir. Bozuk veya doğrulanmamış bağlantılar üzerinden dosya indirmeye çalışmayın.',
    category: 'İndirme ve Kurulum',
  },
  {
    id: 'giris-hesap-sorunlari',
    question: 'Giriş ve hesap sorunları için nereye başvurulur?',
    answer:
      'Hesap ve giriş işlemleri doğrudan mobil uygulama veya yetkili kurumsal sistemler üzerinden yürütülür. Doğrulanmış doğrulanmış destek e-postası veya destek portalı adresi proje sahibi tarafından onaylandığında Destek sayfasında paylaşılacaktır.',
    category: 'Destek',
  },
  {
    id: 'windows-surumu-mevcut-mu',
    question: 'Windows sürümü mevcut mu?',
    answer:
      'Hayır, henüz yayımlanmış bir Windows (EXE/Installer) sürümü bulunmamaktadır. İleride gerçek ve test edilmiş bir Windows kurulum paketi oluşturulursa İndirme Merkezi üzerinde aynı doğrulama kurallarıyla sunulacaktır. Android APK dosyası Windows paketi olarak sunulmaz.',
    category: 'İndirme ve Kurulum',
  },
  {
    id: 'sha256-dogrulama-nasil-yapilir',
    question: 'SHA-256 doğrulama nasıl yapılır?',
    answer:
      'SHA-256 özeti, indirdiğiniz dosyanın yayımlanan doğrulanmış paketle birebir aynı olduğunu kontrol etmenizi sağlar. Onaylı sürüm yayımlandığında İndirme Merkezi sayfasında listelenen SHA-256 değerini kopyalayıp cihazınızda veya bilgisayarınızda (örneğin Windows’ta certutil -hashfile dosya.apk SHA256, Linux/macOS’ta sha256sum dosya.apk) hesapladığınız değerle karşılaştırabilirsiniz.',
    category: 'Güvenlik ve Doğrulama',
    featuredOnHome: true,
  },
];

export const HOME_FAQ_ITEMS: readonly FaqItem[] = FAQ_ITEMS.filter((item) => item.featuredOnHome);
