import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Shield, User, Lock } from 'lucide-react';

interface LoginResponse {
  message: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    departmentId: number;
    roleId: number;
    securityClearance: string;
    mustChangePassword: boolean;
    mfaEnabled: boolean;
  };
  token: string;
  sessionToken: string;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await apiRequest('POST', '/api/auth/login', { email, password });
      const response = await res.json() as LoginResponse;

      // Store auth tokens in localStorage
      localStorage.setItem('authToken', response.token);
      localStorage.setItem('sessionToken', response.sessionToken);
      localStorage.setItem('user', JSON.stringify(response.user));

      toast({
        title: 'Success',
        description: 'Login successful!',
      });

      // Redirect to main application
      window.location.href = '/';
      
    } catch (error: any) {
      toast({
        title: 'Login Failed',
        description: error.message || 'Invalid credentials',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = (credentials: { email: string; password: string; role: string }) => {
    setEmail(credentials.email);
    setPassword(credentials.password);
    toast({
      title: 'Demo Credentials Loaded',
      description: `${credentials.role} credentials loaded. Click Login to proceed.`,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center">
              <Shield className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">PenCom Enterprise Assistant</h1>
          <p className="text-gray-600">Sign in to your account</p>
        </div>

        {/* Main Login Form */}
        <Card>
          <CardHeader>
            <CardTitle>Login</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@pencom.gov.ng"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Demo Accounts */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-gray-700">Demo Accounts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start text-left"
              onClick={() => handleDemoLogin({
                email: 'admin@pencom.gov.ng',
                password: '@Sn123456.',
                role: 'Administrator'
              })}
            >
              <User className="h-4 w-4 mr-2" />
              Administrator (Full Access)
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start text-left"
              onClick={() => handleDemoLogin({
                email: 'hr.manager@pencom.gov.ng',
                password: '@Sn123456.',
                role: 'HR Manager'
              })}
            >
              <User className="h-4 w-4 mr-2" />
              HR Manager
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start text-left"
              onClick={() => handleDemoLogin({
                email: 'finance.manager@pencom.gov.ng',
                password: '@Sn123456.',
                role: 'Finance Manager'
              })}
            >
              <User className="h-4 w-4 mr-2" />
              Finance Manager
            </Button>
          </CardContent>
        </Card>

        {/* Security Note */}
        <div className="text-center text-sm text-gray-500">
          <div className="flex items-center justify-center space-x-1">
            <Lock className="h-3 w-3" />
            <span>Secure enterprise authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
}