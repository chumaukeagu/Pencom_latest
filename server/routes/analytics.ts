import { Router } from "express";
import { AnalyticsService } from "../services/analytics";
import { z } from "zod";

const router = Router();

// Get conversation analytics
router.get('/conversation-analytics', async (req, res) => {
  try {
    const { startDate, endDate, departmentId } = req.query;
    
    const analytics = await AnalyticsService.getConversationAnalytics(
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined,
      departmentId ? parseInt(departmentId as string) : undefined
    );
    
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching conversation analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Get usage metrics
router.get('/usage-metrics', async (req, res) => {
  try {
    const { departmentId } = req.query;
    
    const metrics = await AnalyticsService.getUsageMetrics(
      departmentId ? parseInt(departmentId as string) : undefined
    );
    
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching usage metrics:', error);
    res.status(500).json({ error: 'Failed to fetch usage metrics' });
  }
});

// Get real-time metrics
router.get('/real-time-metrics', async (req, res) => {
  try {
    const metrics = await AnalyticsService.getRealTimeMetrics();
    res.json(metrics);
  } catch (error) {
    console.error('Error fetching real-time metrics:', error);
    res.status(500).json({ error: 'Failed to fetch real-time metrics' });
  }
});

// Get predictive insights
router.get('/predictive-insights', async (req, res) => {
  try {
    const insights = await AnalyticsService.getPredictiveInsights();
    res.json(insights);
  } catch (error) {
    console.error('Error fetching predictive insights:', error);
    res.status(500).json({ error: 'Failed to fetch predictive insights' });
  }
});

// Export analytics data
router.get('/export', async (req, res) => {
  try {
    const { format = 'json', startDate, endDate, departmentId } = req.query;
    
    const analytics = await AnalyticsService.getConversationAnalytics(
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined,
      departmentId ? parseInt(departmentId as string) : undefined
    );
    
    if (format === 'csv') {
      // Convert to CSV format
      const csv = convertToCSV(analytics);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="analytics.csv"');
      res.send(csv);
    } else {
      res.json(analytics);
    }
  } catch (error) {
    console.error('Error exporting analytics:', error);
    res.status(500).json({ error: 'Failed to export analytics' });
  }
});

// Helper function to convert analytics to CSV
function convertToCSV(analytics: any): string {
  const headers = ['Date', 'Conversations', 'Messages', 'Active Users'];
  const rows = analytics.timeSeriesData.map((data: any) => [
    data.date,
    data.conversations,
    data.messages,
    analytics.activeUsers
  ]);
  
  return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
}

export default router;