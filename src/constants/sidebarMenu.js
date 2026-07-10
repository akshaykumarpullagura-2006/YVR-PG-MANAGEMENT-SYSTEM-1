import {
  LayoutDashboard,
  Building2,
  BedDouble,
  Bed,
  Users,
  IndianRupee,
  Wallet,
  Package,
  UtensilsCrossed,
  Wrench,
  MessageSquare,
  BarChart3,
  Settings,
  PlusCircle,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

const sidebarMenu = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
  },
  {
    title: "Admissions",
    icon: PlusCircle,
    path: "/admissions",
  },
  {
    title: "Buildings",
    icon: Building2,
    path: "/buildings",
  },
  {
    title: "Rooms",
    icon: Building2, // Or another icon
    path: "/rooms",
  },
  {
    title: "Beds",
    icon: BedDouble,
    path: "/beds",
  },
  {
    title: "Students",
    icon: Users,
    path: "/students",
  },
  {
    title: "Rent",
    icon: IndianRupee,
    path: "/rent",
  },
  {
    title: "Expenses",
    icon: Wallet,
    path: "/expenses",
  },
  {
    title: "Inventory",
    icon: Package,
    path: "/inventory",
  },
  {
    title: "Food",
    icon: UtensilsCrossed,
    path: "/food",
  },
  {
    title: "Maintenance",
    icon: Wrench,
    path: "/maintenance",
  },
  {
    title: "Staff",
    icon: ShieldCheck,
    path: "/staff",
  },
  {
    title: "Visitors",
    icon: UserCheck,
    path: "/visitors",
  },
  {
    title: "Complaints",
    icon: MessageSquare,
    path: "/complaints",
  },
  {
    title: "Reports",
    icon: BarChart3,
    path: "/reports",
  },
  {
    title: "Settings",
    icon: Settings,
    path: "/settings",
  },
];

export default sidebarMenu;