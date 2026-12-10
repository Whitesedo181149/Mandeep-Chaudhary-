export interface EducationItem {
  id: string;
  period: string;
  title: string;
  subtitle: string;
  bullets: string[];
}

export interface ProcessStep {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  icon: 'discuss' | 'plan' | 'design' | 'test' | 'deliver';
}

export interface SkillItem {
  id: string;
  name: string;
  percentage: number;
  iconKey: string;
  category: string;
}

export interface ServiceOption {
  id: string;
  label: string;
  enabled: boolean;
}

export interface SectionVisibility {
  about: boolean;
  education: boolean;
  process: boolean;
  skills: boolean;
  marketplace: boolean;
  feedback: boolean;
  contact: boolean;
}

export interface SiteConfig {
  heroName: string;
  heroSubtitle: string;
  heroBio: string;
  heroImageUrl: string;
  cvPdfUrl: string;
  aboutTag: string;
  aboutHeading: string;
  aboutBio: string;
  aboutImageUrl: string;
  statProjectsValue: string;
  statProjectsLabel: string;
  statYearsValue: string;
  statYearsLabel: string;
  statSatisfactionValue: string;
  statSatisfactionLabel: string;
  educationItems: EducationItem[];
  processSteps: ProcessStep[];
  skills: SkillItem[];
  moreSkillsTitle: string;
  moreSkillsSubtitle: string;
  serviceOptions: ServiceOption[];
  sectionVisibility: SectionVisibility;
  upiId: string;
  qrCodeUrl: string;
  advanceAmountText: string;
  showUpiApps: boolean;
  screenshotRequired: boolean;
  contactEmail: string;
  contactWhatsapp: string;
  locationText: string;
  socialGithub: string;
  socialLinkedin: string;
  socialInstagram: string;
  socialYoutube: string;
  copyrightText: string;
  updatedAt?: string;
}

export interface MarketplaceProduct {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  price: number;
  priceDisplay: string;
  category: string;
  imageUrl: string;
  demoUrl: string;
  features: string[];
  enabled: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export interface ClientReview {
  id: string;
  clientName: string;
  clientRole: string;
  avatarUrl: string;
  rating: number;
  message: string;
  approved: boolean;
  verified: boolean;
  createdAt?: string;
}

export type PaymentStatus = 'pending' | 'verified' | 'rejected';

export interface ClientLead {
  id: string;
  fullName: string;
  whatsapp: string;
  email: string;
  serviceType: string;
  budget: string;
  description: string;
  selectedProduct: string;
  paymentScreenshotUrl: string;
  paymentStatus: PaymentStatus;
  advanceAmount: number;
  adminNotes: string;
  createdAt?: string;
}

export interface AdminSession {
  authenticated: boolean;
  email: string;
  method: 'password' | 'firebase' | 'both';
}
