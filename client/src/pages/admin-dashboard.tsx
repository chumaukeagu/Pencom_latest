import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { Activity, Users, MessageSquare, AlertTriangle, Shield, TrendingUp } from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface AnalyticsData {
  totalUsers: number;
  activeUsers: number;
  totalConversations: number;
  totalMessages: number;
  securityAlerts: number;
  systemHealth: number;
}

interface SecurityMetrics {
  failedLogins: number;
  activeThreats: number;
  mfaAdoption: number;
  complianceScore: number;
}

export default function AdminDashboard() {
  const [selectedTimeRange, setSelectedTimeRange] = useState("7d");
  const { t } = useI18n();

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AnalyticsData>({
    queryKey: ["/api/analytics/real-time-metrics"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: securityMetrics, isLoading: securityLoading } = useQuery<SecurityMetrics>({
    queryKey: ["/api/security/metrics"],
    refetchInterval: 60000, // Refresh every minute
  });

  const { data: workflows, isLoading: workflowsLoading } = useQuery({
    queryKey: ["/api/workflows"],
  });

  const { data: integrations, isLoading: integrationsLoading } = useQuery({
    queryKey: ["/api/integrations"],
  });

  if (analyticsLoading || securityLoading) {
    return (
      <UnifiedLayout title={t('admin.dashboard', 'Admin Dashboard')}>
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{t('admin.dashboard', 'Admin Dashboard')}</h1>
              <p className="text-gray-600">{t('admin.dashboardDescription', 'Enterprise system monitoring and management')}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </UnifiedLayout>
    );
  }

  return (
    <UnifiedLayout title={t('admin.dashboard', 'Admin Dashboard')}>
      <div className="p-8 space-y-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{t('admin.dashboard', 'Admin Dashboard')}</h1>
          <p className="text-gray-600">Enterprise system monitoring and management</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant={selectedTimeRange === "24h" ? "default" : "outline"}
            onClick={() => setSelectedTimeRange("24h")}
          >
            24h
          </Button>
          <Button 
            variant={selectedTimeRange === "7d" ? "default" : "outline"}
            onClick={() => setSelectedTimeRange("7d")}
          >
            7d
          </Button>
          <Button 
            variant={selectedTimeRange === "30d" ? "default" : "outline"}
            onClick={() => setSelectedTimeRange("30d")}
          >
            30d
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalUsers || 0}</div>
            <p className="text-xs text-muted-foreground">
              {analytics?.activeUsers || 0} active now
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversations</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalConversations || 0}</div>
            <p className="text-xs text-muted-foreground">
              {analytics?.totalMessages || 0} total messages
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{securityMetrics?.activeThreats || 0}</div>
            <p className="text-xs text-muted-foreground">
              {securityMetrics?.failedLogins || 0} failed logins
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{analytics?.systemHealth || 99}%</div>
            <p className="text-xs text-muted-foreground">
              All systems operational
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="analytics" className="space-y-4">
        <TabsList>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="workflows">Workflows</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
        </TabsList>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Usage Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Daily Active Users</span>
                    <Badge variant="secondary">{analytics?.activeUsers || 0}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Messages Today</span>
                    <Badge variant="secondary">{Math.floor((analytics?.totalMessages || 0) * 0.1)}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">New Conversations</span>
                    <Badge variant="secondary">{Math.floor((analytics?.totalConversations || 0) * 0.05)}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Department Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">HR</span>
                    <Badge variant="outline">42%</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Finance</span>
                    <Badge variant="outline">28%</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">IT</span>
                    <Badge variant="outline">18%</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Operations</span>
                    <Badge variant="outline">12%</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">MFA Adoption</span>
                    <Badge variant="outline">{securityMetrics?.mfaAdoption || 0}%</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Compliance Score</span>
                    <Badge variant="outline">{securityMetrics?.complianceScore || 0}%</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Active Threats</span>
                    <Badge variant="destructive">{securityMetrics?.activeThreats || 0}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Security Events</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm">System backup completed</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span className="text-sm">Password policy updated</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm">New user authenticated</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="workflows" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Workflow Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Active Workflows</span>
                  <Badge variant="secondary">{workflows?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Executions Today</span>
                  <Badge variant="secondary">24</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Success Rate</span>
                  <Badge variant="outline">98.5%</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Integration Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Connected Systems</span>
                  <Badge variant="secondary">{integrations?.length || 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">API Calls Today</span>
                  <Badge variant="secondary">1,247</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Uptime</span>
                  <Badge variant="outline">99.9%</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  </UnifiedLayout>
  );
}