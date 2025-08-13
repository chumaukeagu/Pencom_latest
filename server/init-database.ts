import { db } from "./db";
import { policies, externalSources } from "@shared/schema";
import { count } from "drizzle-orm";

export async function initializeDatabase() {
  try {
    // Check if policies already exist
    const [{ count: policyCount }] = await db.select({ count: count() }).from(policies);
    
    if (policyCount > 0) {
      console.log(`Database already initialized with ${policyCount} policies`);
      return;
    }

    // Initialize with sample PenCom multi-departmental policies
    const samplePolicies = [
      {
        title: "Pension Fund Administration Policy",
        content: "PenCom oversees the administration of pension funds in Nigeria. All Pension Fund Administrators (PFAs) must comply with investment guidelines, maintain minimum capital requirements, and submit monthly reports. Employees contribute 8% of monthly emoluments while employers contribute 10%. Retirement benefits are accessible at age 50 with 10 years of service or upon retirement.",
        category: "Pension Administration",
        fileName: "pension-fund-admin.pdf"
      },
      {
        title: "Employee Leave and Time Off Policy",
        content: "PenCom employees are entitled to 21 working days of annual leave. Maternity leave is 16 weeks for female employees. Paternity leave is 2 weeks for male employees. Sick leave is up to 60 days annually with medical certification. Study leave may be granted for approved professional development programs.",
        category: "Human Resources",
        fileName: "leave-policy.pdf"
      },
      {
        title: "Financial Reporting and Budget Management",
        content: "All departments must submit quarterly budget reports and financial projections. Capital expenditure over ₦1 million requires approval from the Finance Committee. Monthly reconciliation reports are mandatory for all cost centers. Annual budget planning sessions involve department heads and senior management to align financial resources with strategic objectives.",
        category: "Finance & Accounting",
        fileName: "financial-reporting.pdf"
      },
      {
        title: "IT Security and Data Protection Policy",
        content: "All PenCom systems must comply with cybersecurity frameworks and data protection regulations. Multi-factor authentication is required for all system access. Regular security audits and penetration testing ensure system integrity. Personal data handling follows strict confidentiality protocols, with breach notification procedures clearly defined.",
        category: "Information Technology",
        fileName: "it-security-policy.pdf"
      },
      {
        title: "Regulatory Compliance and Ethics",
        content: "All PenCom staff must adhere to the highest ethical standards and regulatory compliance requirements. Conflicts of interest must be disclosed and managed appropriately. Confidentiality of pension industry information is mandatory. Regular training on regulatory updates and compliance procedures is required for all employees.",
        category: "Legal & Compliance",
        fileName: "compliance-ethics.pdf"
      },
      {
        title: "Operational Risk Management Framework",
        content: "PenCom maintains a comprehensive risk management framework covering operational, regulatory, and strategic risks. Risk assessments are conducted quarterly with mitigation strategies reviewed annually. Business continuity planning ensures uninterrupted service delivery. Emergency response procedures are tested regularly across all departments.",
        category: "Governance & Risk",
        fileName: "risk-management.pdf"
      },
      {
        title: "Professional Training and Development",
        content: "PenCom invests in continuous professional development for all staff. Annual training budgets support certification programs, conferences, and skill enhancement courses. Career progression pathways are clearly defined with competency requirements. Mentorship programs pair senior staff with junior colleagues to facilitate knowledge transfer.",
        category: "Training & Development",
        fileName: "training-development.pdf"
      },
      {
        title: "Internal Audit Standards and Procedures",
        content: "Internal audit function operates independently to ensure regulatory compliance and operational effectiveness. Annual audit plans cover all departments and key processes. Audit findings require management responses within 30 days. Follow-up audits verify implementation of corrective actions and continuous improvement measures.",
        category: "Audit & Quality",
        fileName: "audit-procedures.pdf"
      }
    ];

    await db.insert(policies).values(samplePolicies);
    console.log(`Initialized database with ${samplePolicies.length} sample policies`);

    // Initialize sample external sources
    await initializeSampleExternalSources();

    console.log("Database initialized successfully");
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
}

async function initializeSampleExternalSources() {
  try {
    // Check if external sources already exist
    const [{ count: sourceCount }] = await db.select({ count: count() }).from(externalSources);
    
    if (sourceCount > 0) {
      console.log(`External sources already initialized with ${sourceCount} sources`);
      return;
    }

    // Initialize with comprehensive external data sources
    const sampleExternalSources = [
      {
        id: 'pencom-official',
        name: 'PenCom Official Website',
        url: 'https://www.pencom.gov.ng',
        description: 'National Pension Commission official website with regulatory information and guidelines',
        category: 'Regulatory',
        isActive: true,
        searchKeywords: ['pension', 'regulation', 'compliance', 'retirement', 'RSA', 'PFA', 'contributions']
      },
      {
        id: 'cbn-guidelines',
        name: 'Central Bank of Nigeria',
        url: 'https://www.cbn.gov.ng',
        description: 'CBN monetary policy, banking regulations, and pension fund investment guidelines',
        category: 'Financial',
        isActive: true,
        searchKeywords: ['monetary', 'banking', 'financial', 'policy', 'investment', 'pension funds']
      },
      {
        id: 'firs-tax',
        name: 'Federal Inland Revenue Service',
        url: 'https://www.firs.gov.ng',
        description: 'Tax regulations, pension contribution tax relief, and compliance information',
        category: 'Tax',
        isActive: true,
        searchKeywords: ['tax', 'revenue', 'compliance', 'vat', 'pension tax', 'deductions', 'reliefs']
      },
      {
        id: 'naicom-insurance',
        name: 'National Insurance Commission',
        url: 'https://www.naicom.gov.ng',
        description: 'Insurance regulations, pension insurance guidelines, and annuity products information',
        category: 'Insurance',
        isActive: true,
        searchKeywords: ['insurance', 'pension', 'life', 'annuity', 'coverage', 'group life', 'retirement']
      },
      {
        id: 'ministry-labour',
        name: 'Ministry of Labour and Employment',
        url: 'https://www.labour.gov.ng',
        description: 'Labour laws, employment regulations, and workers pension rights information',
        category: 'Government',
        isActive: true,
        searchKeywords: ['labour', 'employment', 'workers', 'pension rights', 'social security']
      },
      {
        id: 'budget-planning',
        name: 'Budget Office of the Federation',
        url: 'https://www.budgetoffice.gov.ng',
        description: 'Federal budget information, pension allocation, and public sector financial data',
        category: 'Government',
        isActive: true,
        searchKeywords: ['budget', 'allocation', 'pension', 'public sector', 'government spending']
      },
      {
        id: 'sec-nigeria',
        name: 'Securities and Exchange Commission',
        url: 'https://www.sec.gov.ng',
        description: 'Capital market regulations, pension fund investment rules, and securities guidelines',
        category: 'Financial',
        isActive: true,
        searchKeywords: ['securities', 'capital market', 'investment', 'pension funds', 'portfolio management']
      },
      {
        id: 'ipa-nigeria',
        name: 'Investment and Pension Act Portal',
        url: 'https://www.ipa.gov.ng',
        description: 'Comprehensive pension legislation, investment guidelines, and regulatory updates',
        category: 'Legal',
        isActive: true,
        searchKeywords: ['pension act', 'investment', 'legislation', 'regulatory', 'legal framework']
      },
      {
        id: 'efcc-pension',
        name: 'EFCC Pension Fraud Unit',
        url: 'https://www.efccnigeria.org',
        description: 'Economic and Financial Crimes Commission pension fraud prevention and recovery information',
        category: 'Regulatory',
        isActive: true,
        searchKeywords: ['fraud', 'corruption', 'pension crime', 'recovery', 'financial crimes', 'EFCC']
      },
      {
        id: 'world-bank-pensions',
        name: 'World Bank Pension Database',
        url: 'https://www.worldbank.org/en/topic/socialprotection',
        description: 'International pension best practices, reform guidelines, and global pension data',
        category: 'International',
        isActive: true,
        searchKeywords: ['world bank', 'international', 'pension reform', 'best practices', 'global standards']
      },
      {
        id: 'ilo-pensions',
        name: 'ILO Social Security Standards',
        url: 'https://www.ilo.org/secsoc/lang--en/index.htm',
        description: 'International Labour Organization social security and pension standards and conventions',
        category: 'International',
        isActive: true,
        searchKeywords: ['ILO', 'international labour', 'social security', 'conventions', 'standards']
      },
      {
        id: 'african-pensions',
        name: 'African Pension Regulators Association',
        url: 'https://www.africanpensions.org',
        description: 'Pan-African pension regulatory frameworks, best practices, and regional cooperation',
        category: 'Regional',
        isActive: true,
        searchKeywords: ['Africa', 'regional', 'pension regulators', 'cooperation', 'frameworks']
      }
    ];

    await db.insert(externalSources).values(sampleExternalSources);
    console.log(`Initialized external sources with ${sampleExternalSources.length} sources`);

  } catch (error) {
    console.error('Failed to initialize external sources:', error);
  }
}

