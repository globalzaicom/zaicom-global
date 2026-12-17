import {
  FileText,
  Briefcase,
  FileSpreadsheet,
  IndianRupee,
  Calculator,
  Users,
  FolderCheck,
  ShieldCheck,
  Scale,
  TrendingUp,
  CalendarClock,
  Handshake,
  type LucideIcon,
} from "lucide-react";

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badgeText?: string;
}

export const SERVICES: ServiceItem[] = [
  {
    id: "gst",
    title: "GST SERVICES",
    description:
      "Registration, returns, reconciliation, refunds, notices and compliance review.",
    icon: FileText,
    badgeText: "GST",
  },
  {
    id: "itr",
    title: "Income Tax & ITR",
    description:
      "Individual, business and NRI return assistance, tax computation and notices.",
    icon: Briefcase,
  },
  {
    id: "tds",
    title: "TDS & TCS",
    description:
      "Quarterly statements, corrections, reconciliation and certificate support.",
    icon: FileSpreadsheet,
    badgeText: "TDS",
  },
  {
    id: "accounting",
    title: "Accounting & Bookkeeping",
    description:
      "Monthly books, bank reconciliation, MIS and financial statement preparation.",
    icon: IndianRupee,
  },
  {
    id: "audit",
    title: "Audit & Assurance",
    description:
      "Audit support, internal reviews, due diligence and documentation coordination.",
    icon: Calculator,
  },
  {
    id: "registration",
    title: "Business Registration",
    description:
      "Company, LLP, partnership, MSME, startup and other registration assistance.",
    icon: Users,
  },
  {
    id: "licences",
    title: "Licences & Compliance",
    description:
      "Central and state-specific licence applications, renewals and coordination.",
    icon: FolderCheck,
  },
  {
    id: "ca-consultancy",
    title: "CA & Business Consultancy",
    description:
      "Tax, GST, structuring, startup, accounting and financial advisory consultations.",
    icon: ShieldCheck,
  },
  {
    id: "legal",
    title: "Legal Consultancy",
    description:
      "Consultation and coordination for contracts, notices, business and legal matters.",
    icon: Scale,
  },
  {
    id: "digital",
    title: "Digital & Website Services",
    description:
      "Business websites, e-commerce, domain, hosting, maintenance and digital setup.",
    icon: TrendingUp,
  },
  {
    id: "project-financing",
    title: "Project Financing & Loan Support",
    description:
      "Project finance readiness, business plans, DPR/CMA preparation coordination and lender documentation support. Loan sanction remains solely with the lender.",
    icon: CalendarClock,
  },
  {
    id: "business-support",
    title: "Business Support",
    description:
      "Project reports, tender documents, payroll, loan documentation and business plans.",
    icon: Handshake,
  },
];

export const STATS = [
  { value: "12+", label: "Service categories" },
  { value: "Pan-India", label: "Digital service reach" },
  { value: "One portal", label: "Customer & partner journey" },
  { value: "Clear scope", label: "Quote before processing" },
];

export interface PackagePlan {
  name: string;
  tag?: string;
  price: string;
  unit: string;
  description: string;
  features: string[];
  showBuyNow?: boolean;
}

export const PACKAGES: PackagePlan[] = [
  {
    name: "Individual",
    price: "499",
    unit: "/Starting*",
    description: "For salaried individuals and personal tax needs.",
    features: [
      "ITR filing assistance",
      "Basic tax document checklist",
      "Return status support",
      "Optional tax consultation",
    ],
    showBuyNow: true,
  },
  {
    name: "Business Essentials",
    tag: "POPULAR FOR SMEs",
    price: "Custom",
    unit: "/ monthly",
    description: "Recurring compliance support for small businesses.",
    features: [
      "GST/TDS scope assessment",
      "Bookkeeping options",
      "Compliance calendar setup",
      "Monthly service coordination",
    ],
  },
  {
    name: "Professional & Corporate",
    price: "Custom",
    unit: "/ engagement",
    description: "For complex businesses and specialist requirements.",
    features: [
      "Accounting outsourcing",
      "Audit coordination",
      "Business advisory",
      "Dedicated engagement scope",
    ],
  },
];

export const PARTNER_PERKS = [
  "Unique partner dashboard & ID",
  "Lead and customer management",
  "Service-wise commission visibility",
  "Document checklist & workflow",
  "Training, marketing and support",
  "Territory and renewal tracking",
];

export const FAQS = [
  {
    q: "Are government fees included in displayed prices?",
    a: "Displayed starting prices cover professional coordination charges unless explicitly stated otherwise. Applicable statutory or government fees are communicated transparently before processing.",
  },
  {
    q: "Can I use the portal as a franchise partner?",
    a: "Yes. Approved franchise partners receive a dedicated partner ID and dashboard to manage leads, submit client documents, and track service-wise commissions.",
  },
  {
    q: "Can I upload PAN, Aadhaar or financial records here?",
    a: "Yes, once logged in to your customer or partner portal, you can securely upload required KYC and financial documents directly against each service request.",
  },
  {
    q: "Who performs regulated professional work?",
    a: "Regulated statutory attestations, audits, and filings are executed by qualified practicing professionals and empaneled domain specialists.",
  },
  {
    q: "How do I get a callback?",
    a: "Click 'Request a Call' or 'Talk to an Expert' anywhere on the page, or call our support desk directly at 9903584253.",
  },
];