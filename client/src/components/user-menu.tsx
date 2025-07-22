import { User, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";

export default function UserMenu() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;

  const getRoleName = (roleId: number) => {
    const roles: Record<number, string> = {
      1: "Administrator",
      2: "HR Manager", 
      3: "Finance Manager",
      4: "Employee",
      5: "IT Support"
    };
    return roles[roleId] || "Employee";
  };

  const getClearanceBadgeColor = (clearance: string) => {
    const colors: Record<string, string> = {
      "basic": "bg-gray-100 text-gray-800",
      "confidential": "bg-blue-100 text-blue-800",
      "restricted": "bg-yellow-100 text-yellow-800",
      "secret": "bg-orange-100 text-orange-800",
      "top_secret": "bg-red-100 text-red-800"
    };
    return colors[clearance] || colors["basic"];
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-blue-600 text-white font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-2">
            <p className="text-sm font-medium leading-none">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-muted-foreground">
                {getRoleName(user.roleId)}
              </span>
              <span className={`px-2 py-1 text-xs rounded-full capitalize ${getClearanceBadgeColor(user.securityClearance)}`}>
                {user.securityClearance.replace('_', ' ')}
              </span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <User className="mr-2 h-4 w-4" />
          <span>Profile</span>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout} className="text-red-600">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}