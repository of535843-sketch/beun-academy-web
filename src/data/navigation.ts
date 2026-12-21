import { isVerifiedHttpsUrl, siteConfig, type SiteConfig } from './site';

export interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}

export interface FooterGroup {
  id: string;
  title: string;
  links: NavItem[];
  note?: string;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Ana Sayfa', href: '/' },
  { label: 'Özellikler', href: '/ozellikler/' },
  { label: 'Hakkında', href: '/hakkinda/' },
  { label: 'Duyurular', href: '/duyurular/' },
  { label: 'Destek', href: '/destek/' },
];

export const PRIMARY_CTA: NavItem = {
  label: 'Uygulamayı indir',
  href: '/indir/',
};

/**
 * Returns the external Yönetim Paneli link only when a verified HTTPS URL is configured.
 */
export function getOptionalAdminNavItem(
  adminPanelUrl: string | null = siteConfig.adminPanelUrl,
): NavItem | null {
  if (!isVerifiedHttpsUrl(adminPanelUrl)) {
    return null;
  }

  return {
    label: 'Yönetim Paneli',
    href: adminPanelUrl.trim(),
    external: true,
  };
}

/**
 * Returns primary header navigation links (does not include the separate primary CTA button).
 */
export function getHeaderNavItems(): NavItem[] {
  return [...PRIMARY_NAV_ITEMS];
}

type FooterConfigSlice = Pick<
  SiteConfig,
  'adminPanelUrl' | 'legalApproval' | 'institutionUrl' | 'supportEmail' | 'supportUrl'
>;

/**
 * Builds the 3 minimal footer groups, omitting unapproved legal pages
 * and unconfigured external links so production never exposes dead or fake destinations.
 */
export function getFooterGroups(config: FooterConfigSlice = siteConfig): FooterGroup[] {
  const corporateLinks: NavItem[] = [];

  if (config.legalApproval.privacy) {
    corporateLinks.push({ label: 'Gizlilik Politikası', href: '/gizlilik/' });
  }

  if (config.legalApproval.terms) {
    corporateLinks.push({ label: 'Kullanım Koşulları', href: '/kullanim/' });
  }

  const adminItem = getOptionalAdminNavItem(config.adminPanelUrl);
  if (adminItem) {
    corporateLinks.push(adminItem);
  }

  if (isVerifiedHttpsUrl(config.institutionUrl)) {
    corporateLinks.push({
      label: 'Kurum Web Sitesi',
      href: config.institutionUrl.trim(),
      external: true,
    });
  }

  if (isVerifiedHttpsUrl(config.supportUrl)) {
    corporateLinks.push({
      label: 'Destek Portalı',
      href: config.supportUrl.trim(),
      external: true,
    });
  }

  const corporateNote =
    corporateLinks.length === 0
      ? 'Yasal metinler ve harici kurumsal bağlantılar sahip onayı tamamlandığında bu alanda yayımlanacaktır.'
      : undefined;

  return [
    {
      id: 'kesfet',
      title: 'Keşfet',
      links: [
        { label: 'Ana Sayfa', href: '/' },
        { label: 'Özellikler', href: '/ozellikler/' },
        { label: 'İndirme Merkezi', href: '/indir/' },
        { label: 'Duyurular', href: '/duyurular/' },
      ],
    },
    {
      id: 'bilgi-destek',
      title: 'Bilgi ve Destek',
      links: [
        { label: 'Hakkında', href: '/hakkinda/' },
        { label: 'Sıkça Sorulan Sorular', href: '/sss/' },
        { label: 'Destek', href: '/destek/' },
      ],
    },
    {
      id: 'kurumsal-yasal',
      title: 'Kurumsal ve Yasal',
      links: corporateLinks,
      note: corporateNote,
    },
  ];
}

export const FOOTER_GROUPS: readonly FooterGroup[] = getFooterGroups();
