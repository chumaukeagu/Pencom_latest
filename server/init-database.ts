import { db } from "./db";
import { policies } from "@shared/schema";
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
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
}