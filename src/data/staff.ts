import type { Staff } from "@/types";

// Invented remote staff, all based in Pakistan and working UK hours.
export const staff: Staff[] = [
  // Software developers (5)
  { id: "st-01", name: "Bilal Siddiqui", role: "Software Developer", clientId: "cl-04", startDate: "2024-11-04", contractedHoursPerWeek: 40, payRatePerHour: 18, status: "Active", timezone: "Asia/Karachi", skills: ["React", "TypeScript", "Node.js", "PostgreSQL"], email: "bilal.siddiqui@staffops-demo.com" },
  { id: "st-02", name: "Hamza Qureshi", role: "Software Developer", clientId: "cl-04", startDate: "2025-02-10", contractedHoursPerWeek: 40, payRatePerHour: 17, status: "Active", timezone: "Asia/Karachi", skills: ["Next.js", "Tailwind CSS", "Playwright"], email: "hamza.qureshi@staffops-demo.com" },
  { id: "st-03", name: "Zainab Malik", role: "Software Developer", clientId: "cl-04", startDate: "2025-07-07", contractedHoursPerWeek: 40, payRatePerHour: 16, status: "Active", timezone: "Asia/Karachi", skills: ["Python", "Django", "AWS"], email: "zainab.malik@staffops-demo.com" },
  { id: "st-04", name: "Usman Tariq", role: "Software Developer", clientId: "cl-04", startDate: "2026-11-16", contractedHoursPerWeek: 40, payRatePerHour: 15, status: "Onboarding", timezone: "Asia/Karachi", skills: ["Laravel", "PHP", "MySQL"], email: "usman.tariq@staffops-demo.com" },
  { id: "st-05", name: "Faisal Raza", role: "Software Developer", clientId: "cl-05", startDate: "2026-02-02", contractedHoursPerWeek: 40, payRatePerHour: 17, status: "Active", timezone: "Asia/Karachi", skills: ["C#", ".NET", "Azure", "SQL Server"], email: "faisal.raza@staffops-demo.com" },

  // Bookkeepers (4)
  { id: "st-06", name: "Sana Iqbal", role: "Bookkeeper", clientId: "cl-01", startDate: "2025-03-03", contractedHoursPerWeek: 40, payRatePerHour: 10, status: "Active", timezone: "Asia/Karachi", skills: ["Xero", "Bank reconciliation", "VAT returns"], email: "sana.iqbal@staffops-demo.com" },
  { id: "st-07", name: "Imran Chaudhry", role: "Bookkeeper", clientId: "cl-03", startDate: "2025-09-01", contractedHoursPerWeek: 40, payRatePerHour: 10, status: "Active", timezone: "Asia/Karachi", skills: ["QuickBooks", "Payroll", "Accounts payable"], email: "imran.chaudhry@staffops-demo.com" },
  { id: "st-08", name: "Mariam Aslam", role: "Bookkeeper", clientId: "cl-06", startDate: "2025-10-06", contractedHoursPerWeek: 40, payRatePerHour: 10, status: "Active", timezone: "Asia/Karachi", skills: ["Xero", "Dext", "Stock accounting"], email: "mariam.aslam@staffops-demo.com" },
  { id: "st-09", name: "Kashif Mirza", role: "Bookkeeper", clientId: "cl-07", startDate: "2026-04-06", contractedHoursPerWeek: 30, payRatePerHour: 10, status: "Active", timezone: "Asia/Karachi", skills: ["Sage", "Invoicing", "Credit control"], email: "kashif.mirza@staffops-demo.com" },

  // Accountants (3)
  { id: "st-10", name: "Nadia Hussain", role: "Accountant", clientId: "cl-01", startDate: "2025-03-03", contractedHoursPerWeek: 40, payRatePerHour: 14, status: "Active", timezone: "Asia/Karachi", skills: ["ACCA", "Year-end accounts", "Corporation tax", "Xero"], email: "nadia.hussain@staffops-demo.com" },
  { id: "st-11", name: "Omar Farooq", role: "Accountant", clientId: "cl-01", startDate: "2025-08-04", contractedHoursPerWeek: 40, payRatePerHour: 13, status: "Active", timezone: "Asia/Karachi", skills: ["ACA", "Management accounts", "Self assessment"], email: "omar.farooq@staffops-demo.com" },
  { id: "st-12", name: "Hira Sheikh", role: "Accountant", clientId: "cl-03", startDate: "2025-09-01", contractedHoursPerWeek: 30, payRatePerHour: 13, status: "Active", timezone: "Asia/Karachi", skills: ["ACCA", "Group reporting", "Budgeting"], email: "hira.sheikh@staffops-demo.com" },

  // Virtual assistants (6)
  { id: "st-13", name: "Ayesha Khan", role: "Virtual Assistant", clientId: "cl-02", startDate: "2025-06-02", contractedHoursPerWeek: 40, payRatePerHour: 7, status: "Active", timezone: "Asia/Karachi", skills: ["Tenant enquiries", "Arthur Online", "Diary management"], email: "ayesha.khan@staffops-demo.com" },
  { id: "st-14", name: "Fatima Noor", role: "Virtual Assistant", clientId: "cl-02", startDate: "2025-11-03", contractedHoursPerWeek: 20, payRatePerHour: 7, status: "Active", timezone: "Asia/Karachi", skills: ["Viewings", "Inbox management"], email: "fatima.noor@staffops-demo.com" },
  { id: "st-15", name: "Rabia Anwar", role: "Virtual Assistant", clientId: "cl-06", startDate: "2025-10-06", contractedHoursPerWeek: 40, payRatePerHour: 7, status: "Active", timezone: "Asia/Karachi", skills: ["Order processing", "Shopify", "Customer email"], email: "rabia.anwar@staffops-demo.com" },
  { id: "st-16", name: "Sadia Rehman", role: "Virtual Assistant", clientId: "cl-07", startDate: "2026-11-30", contractedHoursPerWeek: 40, payRatePerHour: 7, status: "Onboarding", timezone: "Asia/Karachi", skills: ["Patient bookings", "Cliniko", "Phone cover"], email: "sadia.rehman@staffops-demo.com" },
  { id: "st-17", name: "Zara Javed", role: "Virtual Assistant", clientId: "cl-08", startDate: "2026-01-12", contractedHoursPerWeek: 40, payRatePerHour: 7, status: "On leave", timezone: "Asia/Karachi", skills: ["Quotes", "Supplier orders", "Scheduling"], email: "zara.javed@staffops-demo.com" },
  { id: "st-18", name: "Mehwish Akhtar", role: "Virtual Assistant", clientId: null, startDate: "2026-05-11", contractedHoursPerWeek: 40, payRatePerHour: 7, status: "Bench", timezone: "Asia/Karachi", skills: ["Social media", "Canva", "Data entry", "HubSpot"], email: "mehwish.akhtar@staffops-demo.com" },
];
