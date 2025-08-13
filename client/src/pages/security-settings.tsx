import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Shield, Key, AlertTriangle, CheckCircle, QrCode, Download } from "lucide-react";
import UnifiedLayout from "@/components/unified-layout";
import { useI18n } from "@/lib/i18n";

interface MFASetupResponse {
  qrCode: string;
  secret: string;
  backupCodes: string[];
}

export default function SecuritySettings() {
  const [mfaToken, setMfaToken] = useState("");
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const { toast } = useToast();
  const { t } = useI18n();

  const { data: securityMetrics } = useQuery({
    queryKey: ["/api/security/metrics"],
  });

  const mfaSetupMutation = useMutation({
    mutationFn: async (userId: string) => {
      return await apiRequest("POST", "/api/security/setup-mfa", { userId });
    },
    onSuccess: (data: MFASetupResponse) => {
      toast({
        title: "MFA Setup Initiated",
        description: "Please scan the QR code with your authenticator app.",
      });
    },
    onError: () => {
      toast({
        title: "MFA Setup Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const mfaVerifyMutation = useMutation({
    mutationFn: async ({ userId, token }: { userId: string; token: string }) => {
      return await apiRequest("POST", "/api/security/verify-mfa", { userId, token });
    },
    onSuccess: (data: { valid: boolean }) => {
      if (data.valid) {
        toast({
          title: "MFA Verified",
          description: "Multi-factor authentication has been enabled.",
        });
        setMfaToken("");
      } else {
        toast({
          title: "Invalid Token",
          description: "Please check your authenticator app and try again.",
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Verification Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const generateComplianceReportMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/security/compliance-report", {
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        endDate: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Compliance Report Generated",
        description: "Your security compliance report has been generated.",
      });
    },
    onError: () => {
      toast({
        title: "Report Generation Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const handleMFASetup = () => {
    mfaSetupMutation.mutate("current-user");
  };

  const handleMFAVerify = () => {
    if (mfaToken.length !== 6) {
      toast({
        title: "Invalid Token",
        description: "Please enter a 6-digit token.",
        variant: "destructive",
      });
      return;
    }
    mfaVerifyMutation.mutate({ userId: "current-user", token: mfaToken });
  };

  return (
    <UnifiedLayout title={t('security.title', 'Security Settings')}>
      <div className="p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{t('security.title', 'Security Settings')}</h1>
              <p className="text-gray-600 mt-1">{t('security.description', 'Manage your account security and compliance')}</p>
            </div>
            <Button onClick={generateComplianceReportMutation.mutate}>
              <Download className="h-4 w-4 mr-2" />
              {t('security.generateReport', 'Generate Compliance Report')}
            </Button>
          </div>

      <Tabs defaultValue="mfa" className="space-y-4">
        <TabsList>
          <TabsTrigger value="mfa">Multi-Factor Authentication</TabsTrigger>
          <TabsTrigger value="access">Access Control</TabsTrigger>
          <TabsTrigger value="audit">Audit & Monitoring</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
        </TabsList>

        <TabsContent value="mfa" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Multi-Factor Authentication
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Enable MFA</p>
                  <p className="text-sm text-gray-600">
                    Add an extra layer of security to your account
                  </p>
                </div>
                <Switch defaultChecked={false} />
              </div>

              {!mfaSetupMutation.data && (
                <div className="space-y-4">
                  <Button onClick={handleMFASetup} disabled={mfaSetupMutation.isPending}>
                    {mfaSetupMutation.isPending ? "Setting up..." : "Setup MFA"}
                  </Button>
                </div>
              )}

              {mfaSetupMutation.data && (
                <div className="space-y-4">
                  <Alert>
                    <QrCode className="h-4 w-4" />
                    <AlertDescription>
                      Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                    </AlertDescription>
                  </Alert>
                  
                  <div className="flex justify-center">
                    <div className="p-4 bg-white rounded-lg border">
                      <div 
                        className="w-48 h-48 bg-gray-100 rounded flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: mfaSetupMutation.data.qrCode }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mfa-token">Enter 6-digit code from your app</Label>
                    <div className="flex gap-2">
                      <Input
                        id="mfa-token"
                        type="text"
                        maxLength={6}
                        value={mfaToken}
                        onChange={(e) => setMfaToken(e.target.value)}
                        placeholder="123456"
                      />
                      <Button 
                        onClick={handleMFAVerify}
                        disabled={mfaVerifyMutation.isPending || mfaToken.length !== 6}
                      >
                        Verify
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowBackupCodes(!showBackupCodes)}
                      >
                        {showBackupCodes ? "Hide" : "Show"} Backup Codes
                      </Button>
                    </div>
                    
                    {showBackupCodes && mfaSetupMutation.data.backupCodes && (
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">
                          Save these backup codes in a safe place. You can use them to access your account if you lose your phone.
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {mfaSetupMutation.data.backupCodes.map((code, index) => (
                            <div key={index} className="p-2 bg-gray-100 rounded font-mono text-sm">
                              {code}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="access" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Access Control
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Password Requirements</p>
                    <p className="text-sm text-gray-600">
                      Minimum 12 characters with special symbols
                    </p>
                  </div>
                  <Badge variant="outline">Enabled</Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Session Timeout</p>
                    <p className="text-sm text-gray-600">
                      Auto-logout after 30 minutes of inactivity
                    </p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">IP Restriction</p>
                    <p className="text-sm text-gray-600">
                      Limit access to specific IP addresses
                    </p>
                  </div>
                  <Switch defaultChecked={false} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Device Registration</p>
                    <p className="text-sm text-gray-600">
                      Require device approval for new logins
                    </p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Audit & Monitoring
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Login Monitoring</p>
                    <p className="text-sm text-gray-600">
                      Track all login attempts and locations
                    </p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Data Access Logging</p>
                    <p className="text-sm text-gray-600">
                      Log all sensitive data access events
                    </p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Anomaly Detection</p>
                    <p className="text-sm text-gray-600">
                      AI-powered detection of unusual activities
                    </p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Real-time Alerts</p>
                    <p className="text-sm text-gray-600">
                      Instant notifications for security events
                    </p>
                  </div>
                  <Switch defaultChecked={true} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Compliance Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">GDPR Compliance</p>
                    <p className="text-sm text-gray-600">
                      Data protection and privacy regulations
                    </p>
                  </div>
                  <Badge variant="outline" className="text-green-600">
                    Compliant
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">SOC 2 Type II</p>
                    <p className="text-sm text-gray-600">
                      Security and availability controls
                    </p>
                  </div>
                  <Badge variant="outline" className="text-green-600">
                    Certified
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">ISO 27001</p>
                    <p className="text-sm text-gray-600">
                      Information security management
                    </p>
                  </div>
                  <Badge variant="outline" className="text-green-600">
                    Certified
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">HIPAA</p>
                    <p className="text-sm text-gray-600">
                      Healthcare data protection
                    </p>
                  </div>
                  <Badge variant="outline" className="text-yellow-600">
                    Pending
                  </Badge>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  Compliance Score: 92%
                </p>
                <p className="text-sm text-blue-700">
                  Your security configuration meets most compliance requirements. 
                  Review pending items to achieve full compliance.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
        </div>
      </div>
    </UnifiedLayout>
  );
}