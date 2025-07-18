import { Router } from 'express';
import { ReportsService, type ReportFilter } from '../services/reports';

const router = Router();

// Get available report types
router.get('/types', async (req, res) => {
  try {
    const reportTypes = ReportsService.getAvailableReportTypes();
    res.json(reportTypes);
  } catch (error) {
    console.error('Error fetching report types:', error);
    res.status(500).json({ error: 'Failed to fetch report types' });
  }
});

// Generate a specific report
router.post('/generate/:reportType', async (req, res) => {
  try {
    const { reportType } = req.params;
    const filters: ReportFilter = req.body;

    let report;
    switch (reportType) {
      case 'user-activity':
        report = await ReportsService.generateUserActivityReport(filters);
        break;
      case 'conversation-analytics':
        report = await ReportsService.generateConversationReport(filters);
        break;
      case 'security-compliance':
        report = await ReportsService.generateSecurityReport(filters);
        break;
      case 'policy-engagement':
        report = await ReportsService.generatePolicyReport(filters);
        break;
      case 'department-performance':
        report = await ReportsService.generateDepartmentReport(filters);
        break;
      case 'system-performance':
        report = await ReportsService.generateSystemReport(filters);
        break;
      default:
        return res.status(400).json({ error: 'Invalid report type' });
    }

    res.json(report);
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// Generate custom report
router.post('/custom', async (req, res) => {
  try {
    const { title, description, query, parameters } = req.body;
    
    if (!title || !description || !query) {
      return res.status(400).json({ error: 'Title, description, and query are required' });
    }

    const report = await ReportsService.generateCustomReport(title, description, query, parameters);
    res.json(report);
  } catch (error) {
    console.error('Error generating custom report:', error);
    res.status(500).json({ error: 'Failed to generate custom report' });
  }
});

// Export report to CSV
router.post('/export/csv', async (req, res) => {
  try {
    const { reportData } = req.body;
    
    if (!reportData) {
      return res.status(400).json({ error: 'Report data is required' });
    }

    const csv = await ReportsService.exportToCSV(reportData);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${reportData.title || 'report'}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error exporting report to CSV:', error);
    res.status(500).json({ error: 'Failed to export report to CSV' });
  }
});

// Schedule report generation
router.post('/schedule', async (req, res) => {
  try {
    const { reportType, filters, schedule, recipients } = req.body;
    
    if (!reportType || !schedule || !recipients) {
      return res.status(400).json({ error: 'Report type, schedule, and recipients are required' });
    }

    const scheduledReport = await ReportsService.scheduleReport(reportType, filters, schedule, recipients);
    res.json(scheduledReport);
  } catch (error) {
    console.error('Error scheduling report:', error);
    res.status(500).json({ error: 'Failed to schedule report' });
  }
});

// Get report history (placeholder for future implementation)
router.get('/history', async (req, res) => {
  try {
    // This would fetch from a reports_history table in a real implementation
    const history = [
      {
        id: 'report-1',
        title: 'User Activity Report',
        type: 'user-activity',
        generatedAt: new Date('2025-01-18T10:00:00Z'),
        generatedBy: 'admin',
        recordCount: 150,
        status: 'completed'
      },
      {
        id: 'report-2',
        title: 'Security Compliance Report',
        type: 'security-compliance',
        generatedAt: new Date('2025-01-17T15:30:00Z'),
        generatedBy: 'security-team',
        recordCount: 85,
        status: 'completed'
      }
    ];
    
    res.json(history);
  } catch (error) {
    console.error('Error fetching report history:', error);
    res.status(500).json({ error: 'Failed to fetch report history' });
  }
});

export { router as reportsRouter };