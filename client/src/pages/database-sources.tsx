import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Database, 
  Settings, 
  CheckCircle, 
  AlertCircle, 
  Search,
  Plus,
  Shield,
  Key,
  Server
} from "lucide-react";
import Sidebar from "@/components/sidebar";
import Footer from "@/components/footer";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Department } from "@shared/schema";

// Mock database connection data for demonstration
const mockDatabaseSources = [
  {
    id: 1,
    name: "Employee Database",
    type: "PostgreSQL",
    department: "HR",
    status: "connected",
    lastSync: "2025-01-18T10:30:00Z",
    recordCount: 1250,
    description: "Employee records, payroll, and benefits data"
  },
  {
    id: 2,
    name: "Financial Systems",
    type: "Oracle",
    department: "Finance",
    status: "connected",
    lastSync: "2025-01-18T09:45:00Z",
    recordCount: 5420,
    description: "Financial transactions, budgets, and accounting data"
  },
  {
    id: 3,
    name: "IT Asset Management",
    type: "MySQL",
    department: "IT",
    status: "connected",
    lastSync: "2025-01-18T11:15:00Z",
    recordCount: 890,
    description: "Hardware inventory, software licenses, and IT assets"
  },
  {
    id: 4,
    name: "Legal Document Store",
    type: "MongoDB",
    department: "Legal",
    status: "maintenance",
    lastSync: "2025-01-17T16:20:00Z",
    recordCount: 340,
    description: "Legal documents, contracts, and compliance records"
  },
  {
    id: 5,
    name: "Operations Dashboard",
    type: "SQL Server",
    department: "Operations",
    status: "connected",
    lastSync: "2025-01-18T10:00:00Z",
    recordCount: 2100,
    description: "Operational metrics, performance data, and analytics"
  }
];

export default function DatabaseSources() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const isMobile = useIsMobile();

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const filteredSources = mockDatabaseSources.filter(source => {
    const matchesSearch = source.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         source.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDepartment = selectedDepartment === "all" || 
                             source.department === departments.find(d => d.id.toString() === selectedDepartment)?.name;
    return matchesSearch && matchesDepartment;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "connected": return "bg-green-100 text-green-800";
      case "maintenance": return "bg-yellow-100 text-yellow-800";
      case "error": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "connected": return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "maintenance": return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case "error": return <AlertCircle className="h-4 w-4 text-red-600" />;
      default: return <Database className="h-4 w-4 text-gray-600" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className={`
          ${isMobile ? 'fixed inset-y-0 left-0 z-40 transform transition-transform duration-300' : 'relative'}
          ${isMobile && !showMobileSidebar ? '-translate-x-full' : 'translate-x-0'}
          w-80 bg-surface border-r border-gray-200
        `}>
          <Sidebar 
            currentConversationId={null}
            onMobileClose={() => setShowMobileSidebar(false)}
          />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="bg-white border-b border-gray-200 p-6">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                    <Database className="h-6 w-6 mr-2" />
                    Database Sources
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Manage and monitor enterprise database connections
                  </p>
                </div>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Database
                </Button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto p-6">
            <div className="max-w-4xl mx-auto space-y-6">
              
              {/* Search and Filters */}
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Label htmlFor="search">Search databases</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="search"
                      placeholder="Search by name or description..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="md:w-48">
                  <Label>Department</Label>
                  <select 
                    value={selectedDepartment} 
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="all">All Departments</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id.toString()}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stats Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Sources</p>
                        <p className="text-2xl font-bold">{mockDatabaseSources.length}</p>
                      </div>
                      <Server className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Connected</p>
                        <p className="text-2xl font-bold text-green-600">
                          {mockDatabaseSources.filter(s => s.status === 'connected').length}
                        </p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Records</p>
                        <p className="text-2xl font-bold">
                          {formatNumber(mockDatabaseSources.reduce((sum, s) => sum + s.recordCount, 0))}
                        </p>
                      </div>
                      <Database className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Secure</p>
                        <p className="text-2xl font-bold text-blue-600">100%</p>
                      </div>
                      <Shield className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Database Sources List */}
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Database Sources</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredSources.map((source) => (
                    <Card key={source.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <Database className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{source.name}</CardTitle>
                              <CardDescription>{source.type} • {source.department}</CardDescription>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(source.status)}
                            <Badge className={getStatusColor(source.status)}>
                              {source.status}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-600 mb-4">{source.description}</p>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Records:</span>
                            <span className="font-medium">{formatNumber(source.recordCount)}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Last Sync:</span>
                            <span className="font-medium">{formatDate(source.lastSync)}</span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center mt-4">
                          <Button variant="outline" size="sm">
                            <Settings className="h-4 w-4 mr-2" />
                            Configure
                          </Button>
                          <Button variant="outline" size="sm">
                            <Key className="h-4 w-4 mr-2" />
                            Test Connection
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Security Notice */}
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Shield className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium text-blue-900">Enterprise Security</p>
                      <p className="text-sm text-blue-700">
                        All database connections use encrypted tunnels and role-based access control. 
                        Data is masked according to user permissions and department access levels.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

            </div>
          </div>
        </div>

        {/* Mobile Overlay */}
        {isMobile && showMobileSidebar && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => setShowMobileSidebar(false)}
          />
        )}
      </div>
      <Footer />
    </div>
  );
}