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

    // Initialize with sample PenCom policies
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
        category: "Leave Policy",
        fileName: "leave-policy.pdf"
      },
      {
        title: "Staff Benefits and Compensation",
        content: "PenCom provides comprehensive benefits including health insurance, group life insurance, housing allowance, transport allowance, and 13th month salary. Performance bonuses are awarded based on annual appraisals. Professional development support includes training, conferences, and certification programs. Retirement benefits align with the Contributory Pension Scheme.",
        category: "Benefits",
        fileName: "staff-benefits.pdf"
      },
      {
        title: "Regulatory Compliance and Ethics",
        content: "All PenCom staff must adhere to the highest ethical standards and regulatory compliance requirements. Conflicts of interest must be disclosed and managed appropriately. Confidentiality of pension industry information is mandatory. Regular training on regulatory updates and compliance procedures is required for all employees.",
        category: "Compliance",
        fileName: "compliance-ethics.pdf"
      },
      {
        title: "Remote Work and Flexible Arrangements",
        content: "PenCom supports flexible work arrangements including remote work options for eligible positions. Employees may work remotely up to 2 days per week with supervisor approval. Core hours are 10 AM - 3 PM for collaboration. Home office setup must meet security and connectivity standards for handling sensitive pension data.",
        category: "Work Arrangement",
        fileName: "remote-work-policy.pdf"
      },
      {
        title: "Performance Management System",
        content: "PenCom employs a comprehensive performance management system with quarterly reviews and annual appraisals. Key performance indicators align with regulatory objectives and organizational goals. Career development discussions are integrated into performance reviews. Merit-based promotions and salary adjustments are based on performance ratings and competency assessments.",
        category: "Performance",
        fileName: "performance-management.pdf"
      }
    ];

    await db.insert(policies).values(samplePolicies);
    console.log(`Initialized database with ${samplePolicies.length} sample policies`);
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
}