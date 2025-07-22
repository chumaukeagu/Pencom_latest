import { Shield, Lock, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useRoleAccess } from "@/hooks/use-role-access";

interface AccessDeniedWidgetProps {
  feature: string;
  requiredClearance?: string;
  requiredRole?: string;
}

export default function AccessDeniedWidget({ 
  feature, 
  requiredClearance, 
  requiredRole 
}: AccessDeniedWidgetProps) {
  const permissions = useRoleAccess();

  return (
    <Card className="max-w-md mx-auto bg-red-50 border-red-200">
      <CardHeader className="text-center space-y-4">
        <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
          <Lock className="h-6 w-6 text-red-600" />
        </div>
        <div>
          <CardTitle className="text-lg text-red-700">Access Restricted</CardTitle>
          <CardDescription className="text-red-600">
            {feature} is not available with your current permissions
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center space-x-2 text-sm">
          <Shield className="h-4 w-4 text-gray-500" />
          <span className="text-gray-700">Your access level:</span>
          <div className="flex space-x-2">
            <Badge variant="outline" className="text-xs">
              {permissions.userRole}
            </Badge>
            <Badge 
              variant={
                permissions.securityClearance === 'basic' ? 'secondary' :
                permissions.securityClearance === 'confidential' ? 'default' :
                permissions.securityClearance === 'restricted' ? 'secondary' :
                permissions.securityClearance === 'secret' ? 'destructive' :
                'destructive'
              }
              className="text-xs capitalize"
            >
              {permissions.securityClearance.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        {requiredRole && (
          <div className="flex items-center space-x-2 text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span className="text-gray-700">Required role:</span>
            <Badge variant="outline" className="text-xs">{requiredRole}</Badge>
          </div>
        )}

        {requiredClearance && (
          <div className="flex items-center space-x-2 text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span className="text-gray-700">Required clearance:</span>
            <Badge variant="destructive" className="text-xs">{requiredClearance}</Badge>
          </div>
        )}

        <div className="bg-amber-50 p-3 rounded-lg">
          <p className="text-xs text-amber-700">
            <strong>Need higher access?</strong> Contact your administrator to request appropriate permissions for this feature.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}