// Zaicom Global | Place in prisma/seed.ts and run node --import tsx prisma/seed.ts.
// Reads DATABASE_URL. Review draft fees before running against a populated catalogue.
// Matches by slug and document name. Leaves unrelated records and service visibility intact.
// Price changes retire the previous active price, preserving order history.
import "dotenv/config";
import slugify from "slugify";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";

const formats = {
  pdf: "application/pdf",
  images: "image/jpeg,image/jpg,image/png",
  pdfImages: "application/pdf,image/jpeg,image/jpg,image/png",
};

type Requirement = {
  name: string;
  description: string;
  formats: keyof typeof formats;
  maxMB: number;
  isRequired: boolean;
};
type Offering = {
  slugSource?: string;
  name: string;
  description: string;
  documents: Requirement[];
} & ({ type: "QUOTATION"; rate?: never } | { type: "FLAT" | "QUANTITY"; rate: number });
type CategorySeed = { name: string; description: string; services: Offering[] };

function uniqueSlug(name: string, seen: Set<string>) {
  const slug = slugify(name, { lower: true, strict: true, trim: true });
  if (!slug || seen.has(slug)) throw new Error(`Invalid or repeated slug for ${name}`);
  seen.add(slug);
  return slug;
}

// The listed rate is finalPrice before GST. Apply GST once at checkout.
// A ₹600 rate gives ₹300 base + ₹300 fixed commission, plus ₹108 GST.
function priceFor(rate: number) {
  const finalPrice = new Prisma.Decimal(rate).toDecimalPlaces(2);
  const amount = finalPrice.div(2).toDecimalPlaces(2);
  const commValue = finalPrice.minus(amount);
  const gstRate = new Prisma.Decimal(18);
  return { amount, commType: "FIXED" as const, commValue, gstRate, finalPrice };
}

async function syncPrice(tx: Prisma.TransactionClient, serviceId: string, item: Offering) {
  const where = { serviceId, isActive: true };
  if (item.type === "QUOTATION") {
    await tx.price.updateMany({ where, data: { isActive: false } });
    return;
  }
  const data = priceFor(item.rate);
  const active = await tx.price.findMany({ where });
  const same = active.find(p => p.amount.eq(data.amount) && p.commType === data.commType &&
    p.commValue.eq(data.commValue) && p.gstRate.eq(data.gstRate) && p.finalPrice.eq(data.finalPrice));
  const retire = active.filter(p => p.id !== same?.id).map(p => p.id);
  if (retire.length) {
    await tx.price.updateMany({ where: { id: { in: retire } }, data: { isActive: false } });
  }
  if (!same) await tx.price.create({ data: { serviceId, ...data } });
}

async function syncDocuments(tx: Prisma.TransactionClient, serviceId: string, docs: Requirement[]) {
  const current = await tx.documentRequirement.findMany({ where: { serviceId } });
  const byName = new Map(current.map(d => [d.name, d]));
  const additions: Prisma.DocumentRequirementCreateManyInput[] = [];
  for (const doc of docs) {
    const data = {
      serviceId, name: doc.name, description: doc.description, isRequired: doc.isRequired,
      mimeType: formats[doc.formats], maxSizeBytes: doc.maxMB * 1024 * 1024,
    };
    const old = byName.get(doc.name);
    if (!old) additions.push(data);
    else if (old.description !== data.description || old.isRequired !== data.isRequired ||
             old.mimeType !== data.mimeType || old.maxSizeBytes !== data.maxSizeBytes) {
      await tx.documentRequirement.update({ where: { id: old.id }, data });
    }
  }
  if (additions.length) await tx.documentRequirement.createMany({ data: additions });
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL before seeding.");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const categories = new Set<string>();
  const services = new Set<string>();
  try {
    await db.$transaction(async tx => {
      for (const group of catalogue) {
        const slug = uniqueSlug(group.name, categories);
        const fields = { name: group.name, description: group.description };
        const category = await tx.category.upsert({
          where: { slug }, create: { slug, ...fields }, update: fields,
        });
        for (const item of group.services) {
          const serviceSlug = uniqueSlug(item.slugSource ?? item.name, services);
          const data = {
            name: item.name, description: item.description, categoryId: category.id, type: item.type,
          };
          const service = await tx.service.upsert({
            where: { slug: serviceSlug }, create: { slug: serviceSlug, ...data }, update: data,
          });
          await syncPrice(tx, service.id, item);
          await syncDocuments(tx, service.id, item.documents);
        }
      }
    }, { timeout: 180_000, isolationLevel: "Serializable" });
    console.log(`Seeded ${categories.size} categories and ${services.size} services.`);
  } finally {
    await db.$disconnect();
  }
}

// Per-unit fees use QUANTITY. "From" amounts are starting fees.
// Non-upload instructions appear in descriptions. Text-or-file entries retain the
// catalogue's required flag. The application must accept a typed response in lieu of a file.
const catalogue: CategorySeed[] =
[
  {
    "name": "GST Services",
    "description": "Register a business for GST, maintain its details, file returns and resolve differences in tax records.",
    "services": [
      {
        "name": "GST Registration",
        "description": "Prepare a new GST application covering the business, its locations and authorised signatory.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill. Who must submit — Applicants using a utility bill to establish the business address or supplement a lease or consent letter.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one. Who must submit — Applicants whose registration form asks for a photograph of the owner, signatory or another named person.", "formats": "images", "maxMB": 2, "isRequired": false}
        ]
      },
      {
        "name": "GST Registration Amendment",
        "description": "Update registered business details and document the reason for each change.",
        "type": "FLAT",
        "rate": 600,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Change request", "description": "List existing and proposed details, effective date and reason. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Evidence of change", "description": "Attach the updated record or approval supporting each requested change.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof. Who must submit — GST registrants adding a business location or changing a registered address.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "GST Registration Cancellation",
        "description": "Prepare a cancellation request and review outstanding filings and stock details.",
        "type": "FLAT",
        "rate": 800,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Cancellation details", "description": "Explain the reason and date of closure or transfer and list remaining stock and liabilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation. Who must submit — Businesses holding goods, raw materials or finished products during the review period or at closure.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Evidence of change", "description": "Attach the updated record or approval supporting each requested change. Who must submit — Businesses closing, transferring or selling their operations that have records supporting the cancellation date or reason.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "GSTR-1 Filing",
        "description": "Report outward supplies and invoice adjustments for the selected period.",
        "type": "FLAT",
        "rate": 500,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Credit and debit notes", "description": "Link each adjustment to the original invoice and tax period. Who must submit — Businesses that issued or received credit or debit notes affecting the figures being reviewed.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "E-invoice and transport records", "description": "Provide relevant e-invoice or e-way bill exports for the period. Who must submit — Businesses that generated e-invoices or e-way bills for transactions in the reporting period.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GSTR-3B Filing",
        "description": "Summarise tax liability, eligible credits and payments for the period.",
        "type": "FLAT",
        "rate": 500,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Input tax credit calculation", "description": "Show credit claimed, exclusions, reversals and adjustments by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-2B statement", "description": "Provide the inward supply statement for comparison with purchase records. Who must submit — GST registrants checking purchase credits, reversals or missing supplier invoices against GSTR-2B.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-1 records", "description": "Provide outward supply statements for the periods under review. Who must submit — Businesses that filed GSTR-1 for the period and need to verify sales or tax liability.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Credit and debit notes", "description": "Link each adjustment to the original invoice and tax period. Who must submit — Businesses that issued or received credit or debit notes affecting the figures being reviewed.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GSTR-1 and GSTR-3B Combined Filing",
        "description": "Prepare both returns and check that outward sales match the summary liability.",
        "type": "FLAT",
        "rate": 800,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Input tax credit calculation", "description": "Show credit claimed, exclusions, reversals and adjustments by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-2B statement", "description": "Provide the inward supply statement for comparison with purchase records. Who must submit — GST registrants checking purchase credits, reversals or missing supplier invoices against GSTR-2B.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Credit and debit notes", "description": "Link each adjustment to the original invoice and tax period. Who must submit — Businesses that issued or received credit or debit notes affecting the figures being reviewed.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "E-invoice and transport records", "description": "Provide relevant e-invoice or e-way bill exports for the period. Who must submit — Businesses that generated e-invoices or e-way bills for transactions in the reporting period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Nil GST Return",
        "description": "Review the period for nil activity and prepare the selected return.",
        "type": "FLAT",
        "rate": 300,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Nil activity confirmation", "description": "Confirm the relevant period and explain why a nil filing is requested. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses with ledger entries that need checking before they can confirm nil activity.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GSTR-9 Annual Return Filing",
        "description": "Compile annual GST figures and check them against periodic returns and accounts.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "GSTR-1 records", "description": "Provide outward supply statements for the periods under review.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Input tax credit calculation", "description": "Show credit claimed, exclusions, reversals and adjustments by period. Who must submit — Businesses claiming, reversing or reconciling input tax credit for the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-2B statement", "description": "Provide the inward supply statement for comparison with purchase records. Who must submit — GST registrants checking purchase credits, reversals or missing supplier invoices against GSTR-2B.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Credit and debit notes", "description": "Link each adjustment to the original invoice and tax period. Who must submit — Businesses that issued or received credit or debit notes affecting the figures being reviewed.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GST Reconciliation",
        "description": "Identify differences between purchase records, sales records and filed GST figures.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-1 records", "description": "Provide outward supply statements for the periods under review.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-2B statement", "description": "Provide the inward supply statement for comparison with purchase records.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Credit and debit notes", "description": "Link each adjustment to the original invoice and tax period. Who must submit — Businesses that issued or received credit or debit notes affecting the figures being reviewed.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Input tax credit calculation", "description": "Show credit claimed, exclusions, reversals and adjustments by period. Who must submit — Businesses claiming, reversing or reconciling input tax credit for the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GST Refund Assistance",
        "description": "Organise the refund calculation and evidence for the selected claim category.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Refund claim summary", "description": "Identify the refund category, period, amount and calculation. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Export evidence", "description": "Include relevant shipping bills and bank realisation or remittance certificates. Who must submit — Applicants seeking a refund linked to exports of goods or services.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Refund applicants whose payout account is new, has changed or needs verification.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Input tax credit calculation", "description": "Show credit claimed, exclusions, reversals and adjustments by period. Who must submit — Businesses claiming, reversing or reconciling input tax credit for the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "GST Notice Assistance",
        "description": "Review the issues raised and organise a response with supporting records.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "GSTR-1 records", "description": "Provide outward supply statements for the periods under review. Who must submit — Businesses that filed GSTR-1 for the period and need to verify sales or tax liability.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GST Compliance Review",
        "description": "Check filing history, credit claims and payment records for unresolved differences.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "GSTR-1 records", "description": "Provide outward supply statements for the periods under review.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "GSTR-2B statement", "description": "Provide the inward supply statement for comparison with purchase records.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Input tax credit calculation", "description": "Show credit claimed, exclusions, reversals and adjustments by period. Who must submit — Businesses claiming, reversing or reconciling input tax credit for the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline. Who must submit — Applicants who received a notice or order relevant to the review or consultation.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period. Who must submit — Businesses with sales or professional receipts included in the requested calculation or report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed. Who must submit — Businesses with purchase transactions included in the accounts or tax review.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Income Tax & ITR",
    "description": "Prepare income tax returns, estimate tax and review supporting income and deduction records.",
    "services": [
      {
        "name": "ITR-1 Sahaj Filing",
        "description": "Prepare an ITR-1 return after reviewing income sources and eligibility.",
        "type": "FLAT",
        "rate": 800,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Taxpayer Information Summary (TIS)", "description": "Provide the summary for the same year as the AIS. Who must submit — Taxpayers whose income tax account provides a TIS for the relevant year.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Salary certificate (Form 16 or 130) or pension statement", "description": "Show salary or pension income and any tax deducted for the year. Who must submit — Employees and pensioners who received salary or pension during the year. Include records from each relevant employer or pension provider.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Interest certificates", "description": "Show annual interest from deposits or other relevant accounts. Who must submit — Taxpayers who earned interest from savings accounts, deposits, loans or other investments.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Rental and housing records", "description": "Include rent received or paid, property details and relevant home loan certificates. Who must submit — Taxpayers with rental income, housing loan interest or a house property claim to report.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Non-salary TDS certificate (Form 16A or 131)", "description": "Provide certificates for tax deducted on eligible non-salary payments. Who must submit — Taxpayers who received a TDS certificate for non-salary income such as interest, rent or professional fees.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "ITR-2 Filing for Individuals and HUFs",
        "description": "Prepare ITR-2 with relevant investment, property and other income schedules.",
        "type": "FLAT",
        "rate": 1200,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Taxpayer Information Summary (TIS)", "description": "Provide the summary for the same year as the AIS. Who must submit — Taxpayers whose income tax account provides a TIS for the relevant year.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Capital gains statement", "description": "Show purchase and sale dates, costs and proceeds using broker or demat records. Who must submit — Taxpayers who sold or transferred investments, property or other capital assets, including transactions resulting in a loss.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Property transaction records", "description": "Include purchase and sale deeds and relevant improvement costs. Who must submit — Taxpayers who bought, sold or transferred property relevant to the return.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Salary certificate (Form 16 or 130) or pension statement", "description": "Show salary or pension income and any tax deducted for the year. Who must submit — Employees and pensioners who received salary or pension during the year. Include records from each relevant employer or pension provider.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Rental and housing records", "description": "Include rent received or paid, property details and relevant home loan certificates. Who must submit — Taxpayers with rental income, housing loan interest or a house property claim to report.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Interest certificates", "description": "Show annual interest from deposits or other relevant accounts. Who must submit — Taxpayers who earned interest from savings accounts, deposits, loans or other investments.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Overseas income and tax records", "description": "Show foreign income and any foreign tax paid or credit requested. Who must submit — Taxpayers with foreign income, overseas assets or foreign tax payments that need review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Loss schedule", "description": "Identify losses by year and amounts used or carried forward. Who must submit — Taxpayers reporting losses, using earlier losses or carrying losses forward.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "ITR-3 Filing for Business and Professional Income",
        "description": "Prepare ITR-3 using business or professional accounts and personal income details.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Taxpayer Information Summary (TIS)", "description": "Provide the summary for the same year as the AIS. Who must submit — Taxpayers whose income tax account provides a TIS for the relevant year.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end. Who must submit — Businesses maintaining double-entry books with a trial balance for the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses. Who must submit — Applicants with an earlier audit report covering the entity or period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Capital gains statement", "description": "Show purchase and sale dates, costs and proceeds using broker or demat records. Who must submit — Taxpayers who sold or transferred investments, property or other capital assets, including transactions resulting in a loss.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loss schedule", "description": "Identify losses by year and amounts used or carried forward. Who must submit — Taxpayers reporting losses, using earlier losses or carrying losses forward.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "ITR-4 Sugam Filing",
        "description": "Review presumptive income figures and prepare ITR-4 where suitable.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Taxpayer Information Summary (TIS)", "description": "Provide the summary for the same year as the AIS. Who must submit — Taxpayers whose income tax account provides a TIS for the relevant year.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period. Who must submit — Businesses with sales or professional receipts included in the requested calculation or report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Salary certificate (Form 16 or 130) or pension statement", "description": "Show salary or pension income and any tax deducted for the year. Who must submit — Employees and pensioners who received salary or pension during the year. Include records from each relevant employer or pension provider.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Interest certificates", "description": "Show annual interest from deposits or other relevant accounts. Who must submit — Taxpayers who earned interest from savings accounts, deposits, loans or other investments.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Business Income Tax Return Filing",
        "description": "Prepare a business return from financial statements and tax adjustments.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period. Who must submit — Businesses with sales or professional receipts included in the requested calculation or report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed. Who must submit — Businesses with purchase transactions included in the accounts or tax review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payment and expense register", "description": "List payees, expense categories, dates and amounts. Who must submit — Businesses with payments or expenses relevant to the tax calculation, deduction review or management report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses. Who must submit — Applicants with an earlier audit report covering the entity or period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Loss schedule", "description": "Identify losses by year and amounts used or carried forward. Who must submit — Taxpayers reporting losses, using earlier losses or carrying losses forward.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "NRI Income Tax Return Filing in India",
        "description": "Review residency and India-related income for a non-resident return.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Taxpayer Information Summary (TIS)", "description": "Provide the summary for the same year as the AIS. Who must submit — Taxpayers whose income tax account provides a TIS for the relevant year.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Residency and travel records", "description": "Provide relevant passport pages, travel dates, overseas address and residency information.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Overseas income and tax records", "description": "Show foreign income and any foreign tax paid or credit requested. Who must submit — Taxpayers with foreign income, overseas assets or foreign tax payments that need review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Capital gains statement", "description": "Show purchase and sale dates, costs and proceeds using broker or demat records. Who must submit — Taxpayers who sold or transferred investments, property or other capital assets, including transactions resulting in a loss.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Rental and housing records", "description": "Include rent received or paid, property details and relevant home loan certificates. Who must submit — Taxpayers with rental income, housing loan interest or a house property claim to report.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Non-salary TDS certificate (Form 16A or 131)", "description": "Provide certificates for tax deducted on eligible non-salary payments. Who must submit — Taxpayers who received a TDS certificate for non-salary income such as interest, rent or professional fees.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Revised Income Tax Return Filing",
        "description": "Correct an earlier return using the original filing and updated figures.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Correction details", "description": "Identify the original filing, errors and corrected values. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Taxpayers revising business income, expenses or balances based on corrected accounts.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Belated Income Tax Return Filing",
        "description": "Prepare an overdue return for the relevant year and review payment records.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Taxpayer Information Summary (TIS)", "description": "Provide the summary for the same year as the AIS. Who must submit — Taxpayers whose income tax account provides a TIS for the relevant year.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Salary certificate (Form 16 or 130) or pension statement", "description": "Show salary or pension income and any tax deducted for the year. Who must submit — Employees and pensioners who received salary or pension during the year. Include records from each relevant employer or pension provider.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Taxpayers with business or professional income calculated from accounts for the overdue year.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Tax Computation",
        "description": "Estimate tax payable or refundable from income, deductions and available credits.",
        "type": "FLAT",
        "rate": 800,
        "documents": [
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Salary certificate (Form 16 or 130) or pension statement", "description": "Show salary or pension income and any tax deducted for the year. Who must submit — Employees and pensioners who received salary or pension during the year. Include records from each relevant employer or pension provider.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Capital gains statement", "description": "Show purchase and sale dates, costs and proceeds using broker or demat records. Who must submit — Taxpayers who sold or transferred investments, property or other capital assets, including transactions resulting in a loss.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Taxpayers whose tax estimate includes business profits calculated from financial statements.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Income Tax Notice Assistance",
        "description": "Review an income tax notice and assemble records for a response.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax credit statement for the year (Form 26AS where applicable)", "description": "Provide the annual statement of tax credits for the relevant year. Who must submit — Taxpayers with tax deducted, collected or paid for the year who have a tax credit statement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Annual information statement for the year (AIS where available)", "description": "Provide the downloaded statement for the relevant financial year. Who must submit — Taxpayers whose income tax account provides an AIS for the year being reviewed.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Personal Tax Planning Consultation",
        "description": "Discuss how expected income and planned investments affect personal tax estimates.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "TDS Returns and Certificates",
    "description": "Prepare quarterly tax deduction statements, reconcile deposits, correct earlier filings and check salary and non-salary certificates.",
    "services": [
      {
        "name": "Salary TDS Filing – Form 138 or 24Q",
        "description": "Prepare the quarterly salary deduction statement from payroll and deposit records.",
        "type": "FLAT",
        "rate": 1200,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Deductee details", "description": "List relevant employee or payee names, PANs and identifiers.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "TDS payment challans for the period", "description": "Include deposit references, dates, amounts and bank confirmation. Who must submit — Deductors who deposited TDS through a challan for the period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Lower or nil deduction certificate", "description": "Show the approved rate, payee and validity period. Who must submit — Deductors who applied a lower or nil rate based on a payee’s certificate.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Resident Non-Salary TDS Filing – Form 140 or 26Q",
        "description": "Prepare the quarterly statement for relevant non-salary payments to residents.",
        "type": "FLAT",
        "rate": 1200,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Deductee details", "description": "List relevant employee or payee names, PANs and identifiers.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Payment and expense register", "description": "List payees, expense categories, dates and amounts.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "TDS payment challans for the period", "description": "Include deposit references, dates, amounts and bank confirmation. Who must submit — Deductors who deposited TDS through a challan for the period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Lower or nil deduction certificate", "description": "Show the approved rate, payee and validity period. Who must submit — Deductors who applied a lower or nil rate based on a payee’s certificate.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Non-Resident TDS Filing – Form 144 or 27Q",
        "description": "Compile quarterly payment and tax deduction details for non-resident payees.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Deductee details", "description": "List relevant employee or payee names, PANs and identifiers.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Payment and expense register", "description": "List payees, expense categories, dates and amounts.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Overseas remittance records", "description": "Include payee residency, overseas payment details and relevant treaty records.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "TDS payment challans for the period", "description": "Include deposit references, dates, amounts and bank confirmation. Who must submit — Deductors who deposited TDS through a challan for the period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Lower or nil deduction certificate", "description": "Show the approved rate, payee and validity period. Who must submit — Deductors who applied a lower or nil rate based on a payee’s certificate.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Nil TDS Declaration Review",
        "description": "Review a quarter with no reported deductions and prepare the applicable declaration.",
        "type": "FLAT",
        "rate": 500,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Nil activity confirmation", "description": "Confirm the relevant period and explain why a nil filing is requested. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Payment and expense register", "description": "List payees, expense categories, dates and amounts. Who must submit — Businesses with payments or expenses relevant to the tax calculation, deduction review or management report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "TDS Correction Statement",
        "description": "Trace errors in a previous statement and prepare corrected entries.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Filed statement receipt", "description": "Provide the filing token and acknowledgement for the quarter.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Correction details", "description": "Identify the original filing, errors and corrected values. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "TRACES records", "description": "Provide the relevant default report, certificate or processing summary. Who must submit — Deductors with a relevant TRACES report, default, correction request or certificate record.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "TDS payment challans for the period", "description": "Include deposit references, dates, amounts and bank confirmation. Who must submit — Deductors who deposited TDS through a challan for the period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deductee details", "description": "List relevant employee or payee names, PANs and identifiers. Who must submit — Deductors correcting a payee’s PAN, name or other identification details.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee. Who must submit — Deductors verifying or correcting individual deductions against their records.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "TDS Reconciliation",
        "description": "Match deductions to deposits and identify differences in filed statements.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "TDS payment challans for the period", "description": "Include deposit references, dates, amounts and bank confirmation.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filed statement receipt", "description": "Provide the filing token and acknowledgement for the quarter. Who must submit — Deductors who previously filed a statement for the quarter being reconciled.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "TRACES records", "description": "Provide the relevant default report, certificate or processing summary. Who must submit — Deductors with a relevant TRACES report, default, correction request or certificate record.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payment and expense register", "description": "List payees, expense categories, dates and amounts. Who must submit — Businesses with payments or expenses relevant to the tax calculation, deduction review or management report.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "TDS Certificates – Forms 130, 131, 16 and 16A",
        "description": "Organise salary or non-salary deduction certificates for the relevant recipients.",
        "type": "FLAT",
        "rate": 500,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Deductee details", "description": "List relevant employee or payee names, PANs and identifiers.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Filed statement receipt", "description": "Provide the filing token and acknowledgement for the quarter.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "TRACES records", "description": "Provide the relevant default report, certificate or processing summary. Who must submit — Deductors with a relevant TRACES report, default, correction request or certificate record.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee. Who must submit — Deductors verifying or correcting individual deductions against their records.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "TDS Compliance Review",
        "description": "Review statements, deposits and outstanding defaults across the selected periods.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Deductor registration", "description": "Show the TAN and registered deductor details.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Filing details", "description": "Identify the form, financial year and quarter or tax period. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Deductee details", "description": "List relevant employee or payee names, PANs and identifiers.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Tax deduction register", "description": "Show payment, deduction date, section, rate and amount per payee.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Filed statement receipt", "description": "Provide the filing token and acknowledgement for the quarter.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "TDS payment challans for the period", "description": "Include deposit references, dates, amounts and bank confirmation. Who must submit — Deductors who deposited TDS through a challan for the period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "TRACES records", "description": "Provide the relevant default report, certificate or processing summary. Who must submit — Deductors with a relevant TRACES report, default, correction request or certificate record.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Lower or nil deduction certificate", "description": "Show the approved rate, payee and validity period. Who must submit — Deductors who applied a lower or nil rate based on a payee’s certificate.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Overseas remittance records", "description": "Include payee residency, overseas payment details and relevant treaty records. Who must submit — Deductors reviewing payments or remittances to overseas recipients.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Accounting & Bookkeeping",
    "description": "Maintain transaction records, reconcile balances and turn monthly accounts into financial and management reports.",
    "services": [
      {
        "name": "Basic Bookkeeping (monthly)",
        "description": "Record routine monthly sales, purchases and expenses from source records. ₹2,500 per month.",
        "type": "QUANTITY",
        "rate": 2500,
        "documents": [
          {"name": "Monthly workload", "description": "Estimate transactions, bank accounts, employees and branches per month. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Cash book", "description": "List cash receipts, payments and petty cash balances. Who must submit — Businesses that received or spent cash during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Expense vouchers", "description": "Include bills and receipts for purchases, rent and recurring expenses. Who must submit — Businesses that recorded expenses supported by vouchers or have voucher entries selected for review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Standard Accounting (monthly)",
        "description": "Maintain monthly books and reconcile bank and customer balances. ₹4,000 per month.",
        "type": "QUANTITY",
        "rate": 4000,
        "documents": [
          {"name": "Monthly workload", "description": "Estimate transactions, bank accounts, employees and branches per month. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments. Who must submit — Businesses with customer or supplier balances, advances or unpaid invoices.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Cash book", "description": "List cash receipts, payments and petty cash balances. Who must submit — Businesses that received or spent cash during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Expense vouchers", "description": "Include bills and receipts for purchases, rent and recurring expenses. Who must submit — Businesses that recorded expenses supported by vouchers or have voucher entries selected for review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Credit card statements", "description": "Include business card transactions for the reporting period. Who must submit — Businesses that used a credit card for business transactions during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Advanced Accounting (monthly)",
        "description": "Prepare monthly accounts with additional schedules for assets, inventory and financing. ₹6,000 per month.",
        "type": "QUANTITY",
        "rate": 6000,
        "documents": [
          {"name": "Monthly workload", "description": "Estimate transactions, bank accounts, employees and branches per month. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Fixed asset register", "description": "List acquisition costs, dates, disposals and depreciation. Who must submit — Businesses that held, purchased, sold or depreciated fixed assets during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation. Who must submit — Businesses holding goods, raw materials or finished products during the review period or at closure.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Credit card statements", "description": "Include business card transactions for the reporting period. Who must submit — Businesses that used a credit card for business transactions during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments. Who must submit — Businesses with customer or supplier balances, advances or unpaid invoices.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Expense vouchers", "description": "Include bills and receipts for purchases, rent and recurring expenses. Who must submit — Businesses that recorded expenses supported by vouchers or have voucher entries selected for review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Bank Reconciliation",
        "description": "Compare bank transactions with ledger entries and list outstanding differences.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank reconciliation", "description": "Match balances to statements and explain outstanding items. Who must submit — Businesses with a prior bank reconciliation or unresolved bank differences carried forward.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Ledger Maintenance",
        "description": "Post account movements and update opening and closing balances.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period. Who must submit — Businesses with sales or professional receipts included in the requested calculation or report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Purchase register", "description": "List suppliers, invoice numbers, amounts, tax and credit claimed. Who must submit — Businesses with purchase transactions included in the accounts or tax review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Expense vouchers", "description": "Include bills and receipts for purchases, rent and recurring expenses. Who must submit — Businesses that recorded expenses supported by vouchers or have voucher entries selected for review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Cash book", "description": "List cash receipts, payments and petty cash balances. Who must submit — Businesses that received or spent cash during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments. Who must submit — Businesses with customer or supplier balances, advances or unpaid invoices.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Financial Statements",
        "description": "Prepare a profit and loss account and balance sheet from the books.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with prior-year statements needed for opening balances or comparative figures.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Fixed asset register", "description": "List acquisition costs, dates, disposals and depreciation. Who must submit — Businesses that held, purchased, sold or depreciated fixed assets during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation. Who must submit — Businesses holding goods, raw materials or finished products during the review period or at closure.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments. Who must submit — Businesses with customer or supplier balances, advances or unpaid invoices.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "MIS Report Preparation",
        "description": "Summarise selected operating and financial measures in a management report.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Source data", "description": "Provide the records to process for the agreed period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Report template", "description": "Supply an approved layout, sample report or required columns. Who must submit — Clients who need a specific layout or have an existing template the output must follow.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period. Who must submit — Businesses with sales or professional receipts included in the requested calculation or report.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payment and expense register", "description": "List payees, expense categories, dates and amounts. Who must submit — Businesses with payments or expenses relevant to the tax calculation, deduction review or management report.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Payroll Processing (up to 10 employees)",
        "description": "Calculate pay and deductions for a team of up to ten employees.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Employee master", "description": "List employee IDs, joining dates, applicable statutory IDs and wage details.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Attendance and leave", "description": "Show days worked, leave, unpaid days and overtime for the pay period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Salary structure", "description": "Specify fixed pay, allowances, deductions and changes effective this period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Employee payment details", "description": "Provide bank details only for employees included in the authorised payout file. Who must submit — Employers requesting an authorised bank payment file. Include only employees covered by that payment run.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Debtor Ageing and Outstanding Invoice Reports",
        "description": "Group outstanding customer balances by invoice age and due date.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Sales register", "description": "List invoice dates, customers, taxable values, tax and outward supplies by period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Credit and debit notes", "description": "Link each adjustment to the original invoice and tax period. Who must submit — Businesses that issued or received credit or debit notes affecting the figures being reviewed.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Audit & Assurance",
    "description": "Prepare audit schedules, organise evidence and coordinate reviews with the appointed professional.",
    "services": [
      {
        "name": "Internal Audit Support",
        "description": "Organise transaction samples and control records for an internal review.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Expense vouchers", "description": "Include bills and receipts for purchases, rent and recurring expenses. Who must submit — Businesses that recorded expenses supported by vouchers or have voucher entries selected for review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank reconciliation", "description": "Match balances to statements and explain outstanding items. Who must submit — Businesses with a prior bank reconciliation or unresolved bank differences carried forward.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Statutory records", "description": "Supply relevant filings, registers and compliance acknowledgements. Who must submit — Organisations with statutory filings or registers covering the review period or the compliance issue.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses. Who must submit — Applicants with an earlier audit report covering the entity or period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Audit Documentation",
        "description": "Index requested audit evidence and identify missing supporting schedules.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end. Who must submit — Businesses maintaining double-entry books with a trial balance for the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Balance confirmations", "description": "Include dated confirmations from banks, customers or suppliers. Who must submit — Businesses that received written balance confirmations or whose auditor requested them.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses. Who must submit — Applicants with an earlier audit report covering the entity or period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Year-End Account Finalisation",
        "description": "Review closing balances and prepare year-end adjustment schedules.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank reconciliation", "description": "Match balances to statements and explain outstanding items. Who must submit — Businesses with a prior bank reconciliation or unresolved bank differences carried forward.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Fixed asset register", "description": "List acquisition costs, dates, disposals and depreciation. Who must submit — Businesses that held, purchased, sold or depreciated fixed assets during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation. Who must submit — Businesses holding goods, raw materials or finished products during the review period or at closure.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments. Who must submit — Businesses with customer or supplier balances, advances or unpaid invoices.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Stock Audit Coordination",
        "description": "Coordinate physical stock counts and compare results with inventory valuations.",
        "type": "FLAT",
        "rate": 4000,
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Stock count sheets", "description": "Record physical counts by date, item, location and any differences.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances. Who must submit — Businesses whose account entries are needed to explain a balance, discrepancy or reported transaction.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Due Diligence Support",
        "description": "Organise company, financial and contractual records for a proposed transaction.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Statutory records", "description": "Supply relevant filings, registers and compliance acknowledgements. Who must submit — Organisations with statutory filings or registers covering the review period or the compliance issue.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses. Who must submit — Applicants with an earlier audit report covering the entity or period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Tax payment receipts", "description": "Include the payment reference, date, amount and tax period for each challan. Who must submit — Applicants who paid tax directly for the period or need to prove a payment under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation. Who must submit — Businesses holding goods, raw materials or finished products during the review period or at closure.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. Who must submit — Applicants who received a specific document checklist from the auditor, buyer or lender. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Audit Compliance Review",
        "description": "Track prior observations and assemble evidence of corrective action.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Statutory records", "description": "Supply relevant filings, registers and compliance acknowledgements. Who must submit — Organisations with statutory filings or registers covering the review period or the compliance issue.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Organisations reporting that they have corrected an audit finding.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Statutory Audit",
        "description": "Arrange an audit by a qualified, authorised professional after scope and fee approval.",
        "type": "QUOTATION",
        "documents": [
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Trial balance", "description": "Provide debit and credit balances for all accounts at period end.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "General ledger", "description": "Provide account activity, opening balances and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. Who must submit — Applicants who received a specific document checklist from the auditor, buyer or lender. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Previous audit report", "description": "Include findings, pending observations and management responses. Who must submit — Applicants with an earlier audit report covering the entity or period under review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Statutory records", "description": "Supply relevant filings, registers and compliance acknowledgements. Who must submit — Organisations with statutory filings or registers covering the review period or the compliance issue.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Bank reconciliation", "description": "Match balances to statements and explain outstanding items. Who must submit — Businesses with a prior bank reconciliation or unresolved bank differences carried forward.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Balance confirmations", "description": "Include dated confirmations from banks, customers or suppliers. Who must submit — Businesses that received written balance confirmations or whose auditor requested them.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Businesses with invoices needed to verify individual transactions, claims or selected samples.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Expense vouchers", "description": "Include bills and receipts for purchases, rent and recurring expenses. Who must submit — Businesses that recorded expenses supported by vouchers or have voucher entries selected for review.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Fixed asset register", "description": "List acquisition costs, dates, disposals and depreciation. Who must submit — Businesses that held, purchased, sold or depreciated fixed assets during the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Inventory register", "description": "Show item quantities, locations, movement and valuation. Who must submit — Businesses holding goods, raw materials or finished products during the review period or at closure.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Customer and supplier balances", "description": "List opening balances, invoices, due dates and receipts or payments. Who must submit — Businesses with customer or supplier balances, advances or unpaid invoices.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Business Registration",
    "description": "Set up a business, record ownership, prepare formation documents and update existing registrations.",
    "services": [
      {
        "name": "Proprietorship Registration Assistance",
        "description": "Organise the owner and premises records for a sole proprietorship.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Proposed business names", "description": "List preferred names in order and describe the intended activity. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Residential address proof", "description": "Show the current address of each relevant individual.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Partnership Firm Registration Assistance",
        "description": "Prepare partnership registration details from the deed and partner records.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Proposed business names", "description": "List preferred names in order and describe the intended activity. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Residential address proof", "description": "Show the current address of each relevant individual.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Partnership deed", "description": "Provide the agreed partnership terms, contributions and profit shares.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Limited Liability Partnership (LLP) Registration",
        "description": "Prepare LLP formation details, partner contributions and agreement instructions.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "Proposed business names", "description": "List preferred names in order and describe the intended activity. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Residential address proof", "description": "Show the current address of each relevant individual.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Ownership and capital", "description": "Show member contributions, share allocations and ownership percentages.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Formation terms", "description": "Describe objectives, governance and clauses for the LLP agreement or company charter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Member and director consents", "description": "Include applicable consents, declarations and appointment approvals.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Private Limited Company Registration",
        "description": "Prepare incorporation details for directors, subscribers, share capital and company rules.",
        "type": "FLAT",
        "rate": 7000,
        "documents": [
          {"name": "Proposed business names", "description": "List preferred names in order and describe the intended activity. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Residential address proof", "description": "Show the current address of each relevant individual.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Ownership and capital", "description": "Show member contributions, share allocations and ownership percentages.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Formation terms", "description": "Describe objectives, governance and clauses for the LLP agreement or company charter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Member and director consents", "description": "Include applicable consents, declarations and appointment approvals.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "One Person Company (OPC) Registration",
        "description": "Prepare a one-person company application with member and nominee records.",
        "type": "FLAT",
        "rate": 6000,
        "documents": [
          {"name": "Proposed business names", "description": "List preferred names in order and describe the intended activity. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Residential address proof", "description": "Show the current address of each relevant individual.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Ownership and capital", "description": "Show member contributions, share allocations and ownership percentages.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Formation terms", "description": "Describe objectives, governance and clauses for the LLP agreement or company charter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Member and director consents", "description": "Include applicable consents, declarations and appointment approvals.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Nominee details and consent", "description": "Identify the proposed nominee and include consent and requested identity records.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false}
        ]
      },
      {
        "name": "Free MSME Udyam Self-Registration",
        "description": "Register your enterprise directly on the official Udyam portal for free using self-declaration.\n\nSelf-declaration details (required, official portal only) — Enter Aadhaar and applicable PAN and GSTIN details directly on the official portal. Do not send these to Zaicom.",
        "type": "FLAT",
        "rate": 0,
        "documents": []
      },
      {
        "name": "Startup India DPIIT Recognition Profile Preparation",
        "description": "Prepare an innovation and business summary for your startup’s own DPIIT recognition application.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Enterprise details", "description": "State NIC codes, turnover, investment and employee count for the relevant period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Startups citing product results, customer traction, patents or other achievements in their profile.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Digital Signature Certificate (DSC) Assistance",
        "description": "Coordinate certificate enrolment for an authorised signer through the chosen provider.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Residential address proof", "description": "Show the current address of each relevant individual.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. Who must submit — Signers renewing or replacing an existing digital signature certificate. Share validity details only. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Company Amendment Assistance",
        "description": "Organise amendments to company records and supporting approvals.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Change request", "description": "List existing and proposed details, effective date and reason. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Evidence of change", "description": "Attach the updated record or approval supporting each requested change.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Formation terms", "description": "Describe objectives, governance and clauses for the LLP agreement or company charter. Who must submit — Companies changing their constitutional documents or business objects. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Ownership and capital", "description": "Show member contributions, share allocations and ownership percentages. Who must submit — Companies changing share capital, share allocation or ownership details.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Member and director consents", "description": "Include applicable consents, declarations and appointment approvals. Who must submit — Companies whose proposed change involves an appointment or decision requiring written consent.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. Who must submit — Applicants using an existing digital signature or whose filing requires digital signing. Provide signer and validity details only. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Licences & Compliance",
    "description": "Prepare local, trade, food, import-export and employment registrations and track renewal requirements.",
    "services": [
      {
        "name": "Shops and Establishments Registration",
        "description": "Compile establishment details for registration at the relevant location.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Employee master", "description": "List employee IDs, joining dates, applicable statutory IDs and wage details. Who must submit — Employers with workers covered by the registration or workforce assessment.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Trade Licence Assistance",
        "description": "Prepare a local trade licence application describing the activity and premises.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "FSSAI Basic Registration",
        "description": "Prepare basic food business registration details and product categories.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Food product list", "description": "List products, food categories, handling activities and capacity. Who must submit — Food businesses that manufacture, process, store, distribute or sell products that must be listed in the application.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Applicant photograph", "description": "Provide a recent, clear portrait of each applicant who needs one. Who must submit — Applicants whose registration form asks for a photograph of the owner, signatory or another named person.", "formats": "images", "maxMB": 2, "isRequired": false}
        ]
      },
      {
        "name": "FSSAI State Licence Assistance",
        "description": "Compile state food licence records for the proposed activity and facility.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Food product list", "description": "List products, food categories, handling activities and capacity. Who must submit — Food businesses that manufacture, process, store, distribute or sell products that must be listed in the application.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Layout and equipment", "description": "Show premises layout, processing areas and equipment used. Who must submit — Food businesses whose facility review requires a floor plan or equipment details, such as processing units.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Food safety records", "description": "Provide requested food safety plans, water test results or technical staff credentials. Who must submit — Food businesses asked to provide hygiene, safety procedures or test records for their activity.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Professional Tax Registration",
        "description": "Organise business and payroll details for professional tax registration.",
        "type": "FLAT",
        "rate": 800,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Employee master", "description": "List employee IDs, joining dates, applicable statutory IDs and wage details. Who must submit — Employers with workers covered by the registration or workforce assessment.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Salary structure", "description": "Specify fixed pay, allowances, deductions and changes effective this period. Who must submit — Employers whose registration assessment depends on employee wages or pay bands.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof. Who must submit — Applicants registering, changing or verifying a business location or project site.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Import Export Code (IEC) Application",
        "description": "Prepare importer or exporter details and bank records for an IEC application.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. Who must submit — Applicants using an existing digital signature or whose filing requires digital signing. Provide signer and validity details only. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "EPF Employer Registration",
        "description": "Prepare provident fund registration records for the establishment and workforce.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Employee master", "description": "List employee IDs, joining dates, applicable statutory IDs and wage details. Who must submit — Employers with workers covered by the registration or workforce assessment.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Salary structure", "description": "Specify fixed pay, allowances, deductions and changes effective this period. Who must submit — Employers whose registration assessment depends on employee wages or pay bands.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "ESI Employer Registration",
        "description": "Organise establishment and wage details for employee insurance registration.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Utility bill", "description": "Show the business address and date on a recent bill.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Employee master", "description": "List employee IDs, joining dates, applicable statutory IDs and wage details. Who must submit — Employers with workers covered by the registration or workforce assessment.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Salary structure", "description": "Specify fixed pay, allowances, deductions and changes effective this period. Who must submit — Employers whose registration assessment depends on employee wages or pay bands.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank account proof", "description": "Use a cancelled cheque or bank letter showing the account holder, number and IFSC. Who must submit — Applicants with an existing account that must be verified for the application or refund.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Licence Renewal Assistance",
        "description": "Check an existing licence and prepare renewal information and changes.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Previous renewal receipt", "description": "Provide the latest renewal acknowledgement and payment record. Who must submit — Licence holders who previously renewed the same licence and have a renewal receipt.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Change request", "description": "List existing and proposed details, effective date and reason. Who must submit — Licence holders whose business name, ownership, address or activities changed since the last issue. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Evidence of change", "description": "Attach the updated record or approval supporting each requested change. Who must submit — Applicants relying on a documented change, closure, transfer or relocation.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof. Who must submit — Applicants registering, changing or verifying a business location or project site.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Annual Compliance Assistance",
        "description": "Review annual obligations and gather evidence for applicable filings.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Statutory records", "description": "Supply relevant filings, registers and compliance acknowledgements. Who must submit — Organisations with statutory filings or registers covering the review period or the compliance issue.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Business and Tax Advisory",
    "description": "Discuss business formation, GST, tax planning and funding decisions with an adviser.",
    "services": [
      {
        "name": "15-Minute Business Consultation",
        "description": "Use a short session to clarify one focused business or accounting question. ₹500 per session.",
        "type": "QUANTITY",
        "rate": 500,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous advice", "description": "Summarise earlier guidance and steps already taken. Who must submit — Clients who received earlier advice or acted on a recommendation about the same matter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "30-Minute Business Consultation",
        "description": "Review a business issue and discuss options using selected records. ₹1,000 per session.",
        "type": "QUANTITY",
        "rate": 1000,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. Who must submit — Clients whose question or agreement depends on the business structure, activities or operating location. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous advice", "description": "Summarise earlier guidance and steps already taken. Who must submit — Clients who received earlier advice or acted on a recommendation about the same matter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "60-Minute Business Consultation",
        "description": "Explore a complex business decision and agree on practical follow-up actions. ₹1,800 per session.",
        "type": "QUANTITY",
        "rate": 1800,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. Who must submit — Clients whose question or agreement depends on the business structure, activities or operating location. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous advice", "description": "Summarise earlier guidance and steps already taken. Who must submit — Clients who received earlier advice or acted on a recommendation about the same matter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Business Setup Consultation",
        "description": "Compare business structures using founder plans, location and expected activity.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds. Who must submit — Applicants planning to use founder contributions, outside investment or borrowing to finance the proposal.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "GST Consultancy",
        "description": "Discuss GST registration, filing or credit issues using relevant records.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state. Who must submit — GST-registered applicants whose registration details are relevant to the question or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "GSTR-1 records", "description": "Provide outward supply statements for the periods under review. Who must submit — Businesses that filed GSTR-1 for the period and need to verify sales or tax liability.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-3B records", "description": "Provide summary returns showing liability, credits and tax paid. Who must submit — GST-registered businesses whose filed GSTR-3B figures affect the period or issue under review.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "GSTR-2B statement", "description": "Provide the inward supply statement for comparison with purchase records. Who must submit — GST registrants checking purchase credits, reversals or missing supplier invoices against GSTR-2B.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline. Who must submit — Applicants who received a notice or order relevant to the review or consultation.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Business Tax Planning Consultation",
        "description": "Review tax planning options in light of business goals and projected income.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Income summary", "description": "List each income source, amount and financial year, including business receipts where relevant.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Deduction proofs", "description": "Supply receipts for investments, donations or expenses being claimed. Who must submit — Taxpayers claiming or evaluating deductions for eligible expenses, investments or contributions.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Financial Consultancy",
        "description": "Discuss cash flow, investment needs and available funding options.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds. Who must submit — Applicants planning to use founder contributions, outside investment or borrowing to finance the proposal.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Startup Advisory",
        "description": "Assess a startup concept, founder roles and early funding requirements.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Founder and member details", "description": "List names, roles, contact details and proposed responsibilities. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds. Who must submit — Applicants planning to use founder contributions, outside investment or borrowing to finance the proposal.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Legal Consultations and Drafting",
    "description": "Organise legal questions, agreements, notices and supporting evidence for review by an eligible advocate.",
    "services": [
      {
        "name": "15-minute Legal Consultation",
        "description": "Clarify a focused legal question and identify immediate deadlines. ₹500 per session.",
        "type": "QUANTITY",
        "rate": 500,
        "documents": [
          {"name": "Case chronology", "description": "List events in date order, key deadlines, location and the desired outcome. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline. Who must submit — Applicants who received a notice or order relevant to the review or consultation.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous advice", "description": "Summarise earlier guidance and steps already taken. Who must submit — Clients who received earlier advice or acted on a recommendation about the same matter. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "30-minute Legal Consultation",
        "description": "Review the main facts and discuss options with an advocate. ₹1,000 per session.",
        "type": "QUANTITY",
        "rate": 1000,
        "documents": [
          {"name": "Case chronology", "description": "List events in date order, key deadlines, location and the desired outcome. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Parties and addresses", "description": "Identify the people or entities involved, their roles and contact addresses. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline. Who must submit — Applicants who received a notice or order relevant to the review or consultation.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Case filings", "description": "Provide existing complaints, case references and relevant filings or orders. Who must submit — Clients whose matter has already been filed before a court, tribunal or other authority.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "60-minute Legal Consultation",
        "description": "Discuss a detailed chronology, evidence and possible next steps with an advocate. ₹1,800 per session.",
        "type": "QUANTITY",
        "rate": 1800,
        "documents": [
          {"name": "Case chronology", "description": "List events in date order, key deadlines, location and the desired outcome. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Parties and addresses", "description": "Identify the people or entities involved, their roles and contact addresses. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Notice or order", "description": "Include every page, annexure, reference number, date received and response deadline. Who must submit — Applicants who received a notice or order relevant to the review or consultation.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Case filings", "description": "Provide existing complaints, case references and relevant filings or orders. Who must submit — Clients whose matter has already been filed before a court, tribunal or other authority.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Payment evidence", "description": "Link receipts, transfers or unpaid amounts to relevant invoices. Who must submit — Clients whose claim or dispute involves a payment, refund, unpaid balance or transfer.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Agreement Drafting",
        "description": "Draft an agreement reflecting the parties’ commitments and agreed terms.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Parties and addresses", "description": "Identify the people or entities involved, their roles and contact addresses. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Drafting instructions", "description": "Set out scope, payment, delivery, duration, termination, confidentiality and dispute terms. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Business Contract Drafting",
        "description": "Prepare a commercial contract covering delivery, payment and risk allocation.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Parties and addresses", "description": "Identify the people or entities involved, their roles and contact addresses. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Drafting instructions", "description": "Set out scope, payment, delivery, duration, termination, confidentiality and dispute terms. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. Who must submit — Clients whose question or agreement depends on the business structure, activities or operating location. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Legal Notice Drafting",
        "description": "Prepare a formal notice setting out the facts, supporting evidence and requested remedy.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "Case chronology", "description": "List events in date order, key deadlines, location and the desired outcome. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Parties and addresses", "description": "Identify the people or entities involved, their roles and contact addresses. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments. Who must submit — Applicants whose question or transaction involves an existing contract, earlier draft or disputed agreement.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Invoices", "description": "Provide readable sales or purchase invoices for the requested transactions. Who must submit — Clients seeking payment for goods or services billed through invoices.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Payment evidence", "description": "Link receipts, transfers or unpaid amounts to relevant invoices. Who must submit — Clients whose claim or dispute involves a payment, refund, unpaid balance or transfer.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Clients relying on delivery records, work completion proof or other evidence to support a notice.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Legal Document Review",
        "description": "Review an existing legal document and flag clauses requiring clarification.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Consultation brief", "description": "Explain the question, desired outcome, state, relevant year and any deadlines. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Existing agreements", "description": "Include signed terms, schedules and relevant amendments.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Case chronology", "description": "List events in date order, key deadlines, location and the desired outcome. Who must submit — Clients whose document review depends on earlier events, a dispute or a specific sequence of dates. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Digital & Website Services",
    "description": "Plan and maintain websites, online shops, domains, business email and digital profiles.",
    "services": [
      {
        "name": "Basic Business Website",
        "description": "Build a business website presenting key services and contact information.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Page and feature list", "description": "Describe navigation, page goals, forms and required integrations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Logo and images", "description": "Provide approved brand artwork or product photographs, one image per file. Who must submit — Clients who want existing logos, photographs or brand assets used in the design or listing.", "formats": "images", "maxMB": 2, "isRequired": false},
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. Who must submit — Clients who already own a domain or hosting account, or have selected a preferred web address. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. Who must submit — Clients who need work on an existing website, hosting account or domain. Identify the administrator without sharing credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Customer policies", "description": "Provide approved privacy, terms, cancellation, shipping and returns content as applicable. Who must submit — Businesses publishing customer terms, privacy information, cancellation rules or refund policies. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Professional Business Website",
        "description": "Develop a multi-page business site with agreed features and branded content.",
        "type": "FLAT",
        "rate": 10000,
        "documents": [
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Page and feature list", "description": "Describe navigation, page goals, forms and required integrations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Logo and images", "description": "Provide approved brand artwork or product photographs, one image per file.", "formats": "images", "maxMB": 2, "isRequired": true},
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. Who must submit — Clients who already own a domain or hosting account, or have selected a preferred web address. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. Who must submit — Clients who need work on an existing website, hosting account or domain. Identify the administrator without sharing credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Customer policies", "description": "Provide approved privacy, terms, cancellation, shipping and returns content as applicable. Who must submit — Businesses publishing customer terms, privacy information, cancellation rules or refund policies. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Product catalogue", "description": "List SKUs, descriptions, prices, stock, taxes and image references. Who must submit — Businesses displaying a product catalogue or individual product pages.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "E-commerce Website",
        "description": "Build an online shop with a product catalogue, checkout and fulfilment information.",
        "type": "FLAT",
        "rate": 20000,
        "documents": [
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Page and feature list", "description": "Describe navigation, page goals, forms and required integrations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Product catalogue", "description": "List SKUs, descriptions, prices, stock, taxes and image references.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Customer policies", "description": "Provide approved privacy, terms, cancellation, shipping and returns content as applicable. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Payment setup status", "description": "Name the gateway and confirm verification status. Submit KYC directly to the provider. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Logo and images", "description": "Provide approved brand artwork or product photographs, one image per file. Who must submit — Clients who want existing logos, photographs or brand assets used in the design or listing.", "formats": "images", "maxMB": 2, "isRequired": false},
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. Who must submit — Clients who already own a domain or hosting account, or have selected a preferred web address. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. Who must submit — Clients who need work on an existing website, hosting account or domain. Identify the administrator without sharing credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Landing Page Design",
        "description": "Design a focused page around one offer and a clear visitor action.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Logo and images", "description": "Provide approved brand artwork or product photographs, one image per file. Who must submit — Clients who want existing logos, photographs or brand assets used in the design or listing.", "formats": "images", "maxMB": 2, "isRequired": false},
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. Who must submit — Clients who already own a domain or hosting account, or have selected a preferred web address. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. Who must submit — Clients who need work on an existing website, hosting account or domain. Identify the administrator without sharing credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Domain Registration Assistance",
        "description": "Check preferred domain names and coordinate registration for the approved owner.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Applicants whose representative signs, files or manages the account on their behalf.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Website Maintenance (monthly)",
        "description": "Review reported website issues and coordinate agreed monthly updates. ₹1,000 per month.",
        "type": "QUANTITY",
        "rate": 1000,
        "documents": [
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Website review notes", "description": "Specify platform, problems, requested changes and backup status. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. Who must submit — Clients with a defined task list, reporting rules, deliverables or support limits. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. Who must submit — Clients requesting updates to website text, images or announcements. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Website Redesign",
        "description": "Restructure an existing site around revised navigation, content and visual goals.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Website review notes", "description": "Specify platform, problems, requested changes and backup status. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Page and feature list", "description": "Describe navigation, page goals, forms and required integrations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Logo and images", "description": "Provide approved brand artwork or product photographs, one image per file. Who must submit — Clients who want existing logos, photographs or brand assets used in the design or listing.", "formats": "images", "maxMB": 2, "isRequired": false},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. Who must submit — Clients who need work on an existing website, hosting account or domain. Identify the administrator without sharing credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Customer policies", "description": "Provide approved privacy, terms, cancellation, shipping and returns content as applicable. Who must submit — Businesses publishing customer terms, privacy information, cancellation rules or refund policies. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Business Email Setup",
        "description": "Configure addresses and aliases for an authorised business domain.",
        "type": "FLAT",
        "rate": 1000,
        "documents": [
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Mailbox list", "description": "List required addresses, display names, aliases and authorised users.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Access arrangements", "description": "Name the administrator who can grant delegated access separately. Exclude credentials. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution. Who must submit — Businesses asking someone other than the domain owner to authorise mailbox setup.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Digital Business Profile Setup",
        "description": "Prepare a digital business listing with approved services and contact information.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Website content", "description": "Supply approved text, brand colours, contact details, offerings and calls to action. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Logo and images", "description": "Provide approved brand artwork or product photographs, one image per file. Who must submit — Clients who want existing logos, photographs or brand assets used in the design or listing.", "formats": "images", "maxMB": 2, "isRequired": false},
          {"name": "Domain and hosting details", "description": "List preferred domains or existing URLs, provider and authorised account contact. Who must submit — Clients who already own a domain or hosting account, or have selected a preferred web address. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Project Financing & Loan Support",
    "description": "Prepare project budgets, financial projections and lender submissions. The lender decides whether to approve financing.",
    "services": [
      {
        "name": "Project Report for a Business Loan",
        "description": "Summarise project objectives, costs and funding requirements for financing discussions.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Vendor quotations", "description": "Include dated prices and specifications for equipment or services. Who must submit — Applicants using supplier quotations to support equipment, construction or other project costs.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Detailed Project Report (DPR)",
        "description": "Develop a detailed assessment of project operations, investment and financial feasibility.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Vendor quotations", "description": "Include dated prices and specifications for equipment or services. Who must submit — Applicants using supplier quotations to support equipment, construction or other project costs.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Projected financial statements", "description": "Provide available profit and loss, balance sheet and cash flow forecasts. Who must submit — Applicants who already have projections or whose lender requests financial forecasts in a prescribed format.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof. Who must submit — Project owners whose feasibility assessment depends on a specific owned, leased or proposed site.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "CMA Data Preparation",
        "description": "Prepare credit monitoring arrangement schedules using historical and estimated figures.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Projected financial statements", "description": "Provide available profit and loss, balance sheet and cash flow forecasts. Who must submit — Applicants who already have projections or whose lender requests financial forecasts in a prescribed format.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. Who must submit — Applicants who received a specific document checklist from the auditor, buyer or lender. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Loan Documentation Assistance",
        "description": "Organise applicant and financial records against a lender’s document list.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Collateral documents", "description": "Supply property or security records only when the lender expressly requests them. Who must submit — Applicants offering collateral or whose lender requests proof of a specific asset as security.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Financial Projections for Business Loans",
        "description": "Model future profit, cash flows and balance sheet figures from operating assumptions.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs. Who must submit — Applicants whose projections or plans include purchases, setup costs or expansion expenses.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds. Who must submit — Applicants planning to use founder contributions, outside investment or borrowing to finance the proposal.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Business Plan for Bank Financing",
        "description": "Develop a lender-facing plan explaining the market, operations and repayment assumptions.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs. Who must submit — Applicants whose projections or plans include purchases, setup costs or expansion expenses.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Projected financial statements", "description": "Provide available profit and loss, balance sheet and cash flow forecasts. Who must submit — Applicants who already have projections or whose lender requests financial forecasts in a prescribed format.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Project Finance Documentation",
        "description": "Assemble project finance records covering costs, contributions and proposed borrowing.",
        "type": "FLAT",
        "rate": 5000,
        "documents": [
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Identity proof", "description": "Identify each relevant owner, director, partner or representative with an accepted ID.", "formats": "pdfImages", "maxMB": 2, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Vendor quotations", "description": "Include dated prices and specifications for equipment or services. Who must submit — Applicants using supplier quotations to support equipment, construction or other project costs.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Premises proof", "description": "For each location, provide ownership proof, a lease with owner proof, or consent or NOC with owner proof. Who must submit — Borrowers whose lender requests proof of ownership or occupancy of the project site.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Projected financial statements", "description": "Provide available profit and loss, balance sheet and cash flow forecasts. Who must submit — Applicants who already have projections or whose lender requests financial forecasts in a prescribed format.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Prior income tax return", "description": "Provide the filed return and acknowledgement for the requested year. Who must submit — Applicants with a previously filed return relevant to the review or requested by the lender.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Collateral documents", "description": "Supply property or security records only when the lender expressly requests them. Who must submit — Applicants offering collateral or whose lender requests proof of a specific asset as security.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Loan Application Coordination",
        "description": "Track a loan application and coordinate responses to lender requests.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Requested document list", "description": "Provide the auditor’s, authority’s or lender’s checklist and specific instructions. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Previous correspondence", "description": "Include earlier replies, acknowledgements and relevant communications. Who must submit — Applicants who previously exchanged messages, filed replies or received follow-up requests about this matter.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN. Who must submit — Applicants whose lender or tender authority specifically asks for PAN verification.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "Constitution proof", "description": "Use the deed, incorporation certificate or registration record for the entity type. Who must submit — Companies, LLPs, partnerships, trusts and other applicants operating under a formation document.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bank statements", "description": "Cover the requested period for all relevant accounts, including opening and closing balances. Who must submit — Applicants whose receipts, payments or balances need verification against bank transactions.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Financial statements", "description": "Provide relevant profit and loss accounts, balance sheets and cash flows with prior figures. Who must submit — Businesses with financial statements for the years being reviewed or used as a reporting baseline.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Loan records", "description": "Provide sanction letters, repayment schedules and recent account statements. Who must submit — Applicants with existing loans, credit facilities, repayments or outstanding borrowing relevant to the work.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Collateral documents", "description": "Supply property or security records only when the lender expressly requests them. Who must submit — Applicants offering collateral or whose lender requests proof of a specific asset as security.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Business Operations and Tender Support",
    "description": "Prepare tenders and business plans, manage payroll and organise operational data and reports.",
    "services": [
      {
        "name": "Business Plan for Operations and Growth",
        "description": "Describe the business model, target market, operating costs and revenue goals.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds. Who must submit — Applicants planning to use founder contributions, outside investment or borrowing to finance the proposal.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs. Who must submit — Applicants whose projections or plans include purchases, setup costs or expansion expenses.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Tender Document Preparation",
        "description": "Organise bid forms, eligibility proofs and supporting financial records.",
        "type": "FLAT",
        "rate": 2500,
        "documents": [
          {"name": "Tender notice and bid pack", "description": "Include the invitation, eligibility criteria, submission instructions and amendments.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN. Who must submit — Applicants whose lender or tender authority specifically asks for PAN verification.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state. Who must submit — GST-registered applicants whose registration details are relevant to the question or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Experience certificates", "description": "Provide qualifying work orders, completion certificates and references. Who must submit — Bidders claiming past project experience or responding to a tender with experience criteria.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Turnover proof", "description": "Show financial turnover for the years specified in the tender. Who must submit — Bidders who must demonstrate turnover or financial capacity under the tender terms.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bid deposit and fee records", "description": "Include payment receipts or evidence of an applicable exemption. Who must submit — Bidders required to pay a bid deposit or fee, or claiming an exemption that needs proof.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Tender Application Assistance",
        "description": "Coordinate bid submission steps and track required approvals and acknowledgements.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Tender notice and bid pack", "description": "Include the invitation, eligibility criteria, submission instructions and amendments.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Signatory authorisation", "description": "Show who may act for the entity using a letter or resolution.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Digital signature status", "description": "Identify signers and certificate validity. Never submit keys, PINs or token files. Who must submit — Bidders whose tender portal requires a digital signature. Identify the authorised signer and certificate validity only. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Experience certificates", "description": "Provide qualifying work orders, completion certificates and references. Who must submit — Bidders claiming past project experience or responding to a tender with experience criteria.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Turnover proof", "description": "Show financial turnover for the years specified in the tender. Who must submit — Bidders who must demonstrate turnover or financial capacity under the tender terms.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Bid deposit and fee records", "description": "Include payment receipts or evidence of an applicable exemption. Who must submit — Bidders required to pay a bid deposit or fee, or claiming an exemption that needs proof.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Application and declarations", "description": "Provide relevant signed forms and supporting declarations requested for this activity. Who must submit — Applicants who received prescribed forms or declarations, or already started the relevant application.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "PAN card", "description": "Provide a clear copy showing the applicant’s or entity’s name and PAN. Who must submit — Applicants whose lender or tender authority specifically asks for PAN verification.", "formats": "pdfImages", "maxMB": 2, "isRequired": false},
          {"name": "GST registration certificate", "description": "Show the GSTIN, registered name and relevant state. Who must submit — GST-registered applicants whose registration details are relevant to the question or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Existing licence", "description": "Show registration number, activity covered, issuing authority and expiry. Who must submit — Applicants with an existing licence relevant to their activity, site, financing or bid.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Payroll Management",
        "description": "Manage payroll inputs, employee changes and monthly pay calculations.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Employee master", "description": "List employee IDs, joining dates, applicable statutory IDs and wage details.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Attendance and leave", "description": "Show days worked, leave, unpaid days and overtime for the pay period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Salary structure", "description": "Specify fixed pay, allowances, deductions and changes effective this period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Payroll register", "description": "Show earnings, deductions, benefits and net pay for each employee. Who must submit — Employers with payroll transactions or earlier salary balances relevant to the period.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Employee payment details", "description": "Provide bank details only for employees included in the authorised payout file. Who must submit — Employers requesting an authorised bank payment file. Include only employees covered by that payment run.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Internal Business Project Report",
        "description": "Summarise the proposed work, milestones, budget and expected revenue.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Project overview", "description": "Explain the objective, location, market, promoter experience and planned operations. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Project cost estimate", "description": "Break down site, equipment, setup and working capital costs.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Operating assumptions", "description": "Estimate sales, capacity, costs, staffing and investment over the planning period. Who must submit — Applicants basing a plan or decision on estimated revenue, costs, hiring or growth.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Funding plan", "description": "Show promoter contribution, financing requested and intended use of funds. Who must submit — Applicants planning to use founder contributions, outside investment or borrowing to finance the proposal.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Report template", "description": "Supply an approved layout, sample report or required columns. Who must submit — Clients who need a specific layout or have an existing template the output must follow.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      },
      {
        "name": "Business Documentation",
        "description": "Prepare business documents from supplied records in the agreed format.",
        "type": "FLAT",
        "rate": 2000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Source data", "description": "Provide the records to process for the agreed period. Who must submit — Clients asking for work based on existing files, records or data exports.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Report template", "description": "Supply an approved layout, sample report or required columns. Who must submit — Clients who need a specific layout or have an existing template the output must follow.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Supporting evidence", "description": "Attach records that substantiate each issue or claim under review. Who must submit — Applicants relying on records to support a claim, disputed fact or reported action.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Data Entry & MIS",
        "description": "Clean and map source data into a structured management report.",
        "type": "FLAT",
        "rate": 1500,
        "documents": [
          {"name": "Source data", "description": "Provide the records to process for the agreed period.", "formats": "pdf", "maxMB": 15, "isRequired": true},
          {"name": "Field mapping and checks", "description": "Explain source columns, destination fields, validation rules and exceptions. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Report template", "description": "Supply an approved layout, sample report or required columns. Who must submit — Clients who need a specific layout or have an existing template the output must follow.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. Who must submit — Clients with a defined task list, reporting rules, deliverables or support limits. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Business Process Support",
        "description": "Document a recurring business process and assist with the agreed operational tasks.",
        "type": "FLAT",
        "rate": 3000,
        "documents": [
          {"name": "Business profile", "description": "Give the name, activities, location, start date, contact person and relevant industry codes. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Work brief", "description": "Describe the work, period, deadline and expected output. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Source data", "description": "Provide the records to process for the agreed period. Who must submit — Clients asking for work based on existing files, records or data exports.", "formats": "pdf", "maxMB": 15, "isRequired": false},
          {"name": "Field mapping and checks", "description": "Explain source columns, destination fields, validation rules and exceptions. Who must submit — Clients who need fields matched across systems or have specific validation rules. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Report template", "description": "Supply an approved layout, sample report or required columns. Who must submit — Clients who need a specific layout or have an existing template the output must follow.", "formats": "pdf", "maxMB": 15, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Recruitment",
    "description": "Find candidates for permanent or open-ended roles and coordinate interviews and joining dates.",
    "services": [
      {
        "name": "Manpower / Staff Recruitment",
        "description": "Source and shortlist staff for your business across roles and locations. From ₹1,500 per candidate.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUANTITY",
        "rate": 1500,
        "documents": [
          {"name": "Vacancy details", "description": "List the job title, number of openings, location, duties and target joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Pay and working hours", "description": "Specify the salary range, working days, hours and shifts. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Candidate requirements", "description": "State the minimum qualifications and experience. Describe the work and any essential skills or licences. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Screening instructions", "description": "Provide the test format, scoring criteria and interview stages. Who must submit — Employers who want a specific assessment or interview process. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Accountant Recruitment",
        "description": "Find accountants with the software and bookkeeping experience your team needs. From ₹2,000 per candidate.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUANTITY",
        "rate": 2000,
        "documents": [
          {"name": "Vacancy details", "description": "List the job title, number of openings, location, duties and target joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Pay and working hours", "description": "Specify the salary range, working days, hours and shifts. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Candidate requirements", "description": "State the minimum qualifications and experience. List accounting software and duties such as bookkeeping, reconciliation or payroll. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Screening instructions", "description": "Provide the test format, scoring criteria and interview stages. Who must submit — Employers who want a specific assessment or interview process. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Office Assistant Recruitment",
        "description": "Find office assistants for front desk, filing and administrative work. From ₹1,500 per candidate.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUANTITY",
        "rate": 1500,
        "documents": [
          {"name": "Vacancy details", "description": "List the job title, number of openings, location, duties and target joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Pay and working hours", "description": "Specify the salary range, working days, hours and shifts. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Candidate requirements", "description": "State the minimum qualifications and experience. Specify filing, reception, scheduling, language and computer skills. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Screening instructions", "description": "Provide the test format, scoring criteria and interview stages. Who must submit — Employers who want a specific assessment or interview process. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Data Entry Operator Recruitment",
        "description": "Find operators who meet your typing, accuracy and data processing targets. From ₹1,500 per candidate.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUANTITY",
        "rate": 1500,
        "documents": [
          {"name": "Vacancy details", "description": "List the job title, number of openings, location, duties and target joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Pay and working hours", "description": "Specify the salary range, working days, hours and shifts. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Candidate requirements", "description": "State the minimum qualifications and experience. Give the expected daily volume, accuracy target, typing speed and software. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Screening instructions", "description": "Provide the test format, scoring criteria and interview stages. Who must submit — Employers who want a specific assessment or interview process. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Manpower Supply",
    "description": "Plan staffing for a site, shift or project and request a quotation.",
    "services": [
      {
        "name": "Manpower Supply",
        "description": "Coordinate staffing for offices, shops, warehouses and field operations.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUOTATION",
        "documents": [
          {"name": "Vacancy details", "description": "List the job title, number of openings, location, duties and target joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Pay and working hours", "description": "Specify the salary range, working days, hours and shifts. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Deployment plan", "description": "Give the duration, headcount per shift, qualifications, experience and site supervisor. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Site requirements", "description": "List entry rules, safety induction, protective equipment and access restrictions. Who must submit — Employers whose sites have special access or safety requirements. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Payroll & Salary Processing",
    "description": "Prepare monthly payroll records or get help with a single salary cycle.",
    "services": [
      {
        "name": "Payroll Management",
        "slugSource": "Payroll Management Per Employee",
        "description": "Maintain monthly payroll records and prepare salary calculations for review. From ₹50 per employee/month.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUANTITY",
        "rate": 50,
        "documents": [
          {"name": "Pay period", "description": "State the month, cut-off date, payday and approving contact. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Salary structure", "description": "List employee IDs, approved pay components and regular deductions. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Attendance and leave", "description": "Give payable days, unpaid leave and approved overtime by employee ID. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Salary adjustments", "description": "List approved incentives, arrears, recoveries or corrections. Who must submit — Employers with changes beyond regular pay for this period. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": false},
          {"name": "Opening balances", "description": "Provide prior totals and outstanding balances by employee ID. Who must submit — Employers moving an existing payroll with balances to carry forward. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Salary Processing Support",
        "description": "Calculate gross pay, deductions and net pay for an agreed salary cycle. From ₹500 per month.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "QUANTITY",
        "rate": 500,
        "documents": [
          {"name": "Pay period", "description": "State the month, cut-off date, payday and approving contact. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Salary structure", "description": "List employee IDs, approved pay components and regular deductions. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Attendance and leave", "description": "Give payable days, unpaid leave and approved overtime by employee ID. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": true},
          {"name": "Salary adjustments", "description": "List approved incentives, arrears, recoveries or corrections. Who must submit — Employers with changes beyond regular pay for this period. Export the spreadsheet as a PDF before uploading.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "Employee Documentation & Verification",
    "description": "Prepare appointment letters, organise employee records and coordinate agreed checks.",
    "services": [
      {
        "name": "Appointment Letter Preparation",
        "description": "Draft an appointment letter using the employment terms you approve. From ₹499.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "FLAT",
        "rate": 499,
        "documents": [
          {"name": "Employee details", "description": "Provide the employee’s name, designation, work location and joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Employment terms", "description": "Give the employer address, reporting manager, salary, hours, probation, notice period and signatory. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Company template", "description": "Share the approved letterhead or wording. Who must submit — Employers who require their own format or standard clauses. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      },
      {
        "name": "Employee Documentation",
        "description": "Organise employee files and identify missing onboarding records. From ₹499.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "FLAT",
        "rate": 499,
        "documents": [
          {"name": "Employee details", "description": "Provide the employee’s name, designation, work location and joining date. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Document checklist", "description": "List the records to organise and the expected folder structure. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Existing records", "description": "Provide only the relevant authorised copies. Who must submit — Employers requesting a review of existing files.", "formats": "pdf", "maxMB": 10, "isRequired": false}
        ]
      },
      {
        "name": "Background Verification Coordination",
        "description": "Coordinate consent-based checks of employment, education or references. From ₹499.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "FLAT",
        "rate": 499,
        "documents": [
          {"name": "Candidate and scope", "description": "Give the candidate’s name, contact details and the checks requested. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Candidate consent", "description": "Provide signed permission covering the agreed checks.", "formats": "pdf", "maxMB": 2, "isRequired": true},
          {"name": "Employment history", "description": "List employers, job titles, dates and authorised reference contacts. Who must submit — Employers requesting employment or reference checks. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false},
          {"name": "Education records", "description": "Share the relevant certificate or marksheet with consent. Who must submit — Employers requesting qualification checks.", "formats": "pdfImages", "maxMB": 5, "isRequired": false}
        ]
      }
    ]
  },
  {
    "name": "HR Consultancy",
    "description": "Get help with hiring, onboarding and day-to-day HR processes.",
    "services": [
      {
        "name": "HR Consultancy",
        "description": "Discuss a workforce issue and agree on practical steps for your HR team. From ₹999.\n\nEmployer details (required, text) — Give the organisation name, contact person and mobile number.",
        "type": "FLAT",
        "rate": 999,
        "documents": [
          {"name": "Consultation brief", "description": "Describe the issue, team size, locations, timeline and desired outcome. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": true},
          {"name": "Current policy", "description": "Provide a redacted copy of the relevant policy or procedure. Who must submit — Employers seeking review of an existing policy. You may provide a typed answer instead of uploading a file.", "formats": "pdf", "maxMB": 5, "isRequired": false}
        ]
      }
    ]
  }
];

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
