import { useRoleAccess } from "@/hooks/use-role-access";
import { Shield, AlertTriangle, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";

interface RoleRestrictedRouteProps {
  children: React.ReactNode;
  requiredPermission: keyof Omit<ReturnType<typeof useRoleAccess>, 'userRole' | 'securityClearance'>;
  fallbackTitle?: string;
  fallbackDescription?: string;
}

export default function RoleRestrictedRoute({ 
  children, 
  requiredPermission,
  fallbackTitle,
  fallbackDescription 
}: RoleRestrictedRouteProps) {
  const permissions = useRoleAccess();
  
  const hasPermission = permissions[requiredPermission];

  if (!hasPermission) {
    return (
      <div className="flex items-center justify-center min-h-screen p-8">
        <Card className="max-w-md w-full text-center">
          <CardHeader className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <Lock className="h-8 w-8 text-red-600" />
            </div>
            <CardTitle className="text-xl text-red-700">
              {fallbackTitle || "Access Denied"}
            </CardTitle>
            <CardDescription className="text-gray-600">
              {fallbackDescription || "You don't have permission to access this feature."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center space-x-2 text-sm text-gray-700 mb-2">
                <Shield className="h-4 w-4" />
                <span className="font-medium">Your Access Level:</span>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Role:</span>
                  <span className="font-medium">{permissions.userRole}</span>
                </div>
                <div className="flex justify-between">
                  <span>Security Clearance:</span>
                  <span className={`font-medium capitalize ${getClearanceColor(permissions.securityClearance)}`}>
                    {permissions.securityClearance.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex items-start space-x-2 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
              <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium mb-1">Need higher access?</p>
                <p className="text-xs">Contact your administrator to request appropriate permissions for this feature.</p>
              </div>
            </div>

            <Button asChild className="w-full">
              <Link href="/">
                <Shield className="h-4 w-4 mr-2" />
                Return to Dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

function getClearanceColor(clearance: string): string {
  const colors: Record<string, string> = {
    "basic": "text-gray-600",
    "confidential": "text-blue-600",
    "restricted": "text-yellow-600",
    "secret": "text-orange-600",
    "top_secret": "text-red-600"
  };
  return colors[clearance] || colors["basic"];
}