import { useState, useEffect } from "react";
import {
  Settings,
  UserPlus,
  User,
  Smartphone,
  Newspaper,
  FileText,
  Laptop,
  ChevronDown,
  Activity,
  TrendingUp,
  AlertCircle,
  Calendar,
  Target,
  Monitor,
  Image,
  Megaphone,
  Award,
  Globe,
  HardDrive,
  Trash2,
  Search,
  Cpu,
  Mail,
} from "lucide-react";

export default function Sidebar({
  setActiveComponent,
  activeComponent,
  userRole,
  sidebarOpen,
  setSidebarOpen,
}) {
  const [expandedMenus, setExpandedMenus] = useState({});
  const [currentUserRole, setCurrentUserRole] = useState(userRole);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (userRole) {
      setCurrentUserRole(userRole);
    }
  }, [userRole]);

  useEffect(() => {
    localStorage.setItem("expandedMenus", JSON.stringify(expandedMenus));
  }, [expandedMenus]);

  useEffect(() => {
    const savedExpandedMenus = localStorage.getItem("expandedMenus");
    if (savedExpandedMenus) {
      try {
        setExpandedMenus(JSON.parse(savedExpandedMenus));
      } catch (error) {}
    }
  }, []);

  const menuItems = [
    {
      section: "Dashboard",
      items: [
        {
          id: "User-Activity",
          label: "Users Activity",
          icon: <Activity className="w-4 h-4" />,
        },
        {
          id: "overview",
          label: "Mobile Analytics",
          icon: <Smartphone className="w-4 h-4" />,
        },
      ],
    },
    {
      section: "Analytics",
      items: [
        {
          id: "Content-analytics",
          label: "Content",
          icon: <FileText className="w-4 h-4" />,
        },
        {
          id: "PerformanceAnalytics",
          label: "Performance",
          icon: <TrendingUp className="w-4 h-4" />,
        },
        {
          id: "brand-analytics",
          label: "Brands",
          icon: <Award className="w-4 h-4" />,
        },
        {
          id: "urgent-updates",
          label: "Urgent Updates",
          icon: <AlertCircle className="w-4 h-4" />,
        },
        {
          id: "monthly-trends",
          label: "Monthly Trends",
          icon: <Calendar className="w-4 h-4" />,
        },
        {
          id: "keyword-tracker",
          label: "Keyword Tracker",
          icon: <Target className="w-4 h-4" />,
        },
        {
          id: "benchmark-management",
          label: "AI Benchmarks",
          icon: <Cpu className="w-4 h-4" />,
        },
        {
          id: "dashboard-overview",
          label: "System Overview",
          icon: <Monitor className="w-4 h-4" />,
        },
      ],
    },
    {
      section: "Content",
      items: [
        {
          id: "mobile-details",
          label: "Mobiles",
          icon: <Smartphone className="w-4 h-4" />,
        },
        {
          id: "news-managemnet",
          label: "News",
          icon: <Newspaper className="w-4 h-4" />,
        },
        {
          id: "article-managemnet",
          label: "Articles",
          icon: <FileText className="w-4 h-4" />,
        },
        {
          id: "gadget-managemnet",
          label: "Gadgets",
          icon: <Laptop className="w-4 h-4" />,
        },
      ],
    },
    {
      section: "Configuration",
      items: [
        {
          id: "brand-name",
          label: "Mobile Brands",
          icon: <Smartphone className="w-4 h-4" />,
        },
        {
          id: "Mobile-Feactures-Categories",
          label: "Mobile Specs",
          icon: <Settings className="w-4 h-4" />,
        },
        {
          id: "news-category",
          label: "News Categories",
          icon: <Newspaper className="w-4 h-4" />,
        },
        {
          id: "article-category",
          label: "Article Categories",
          icon: <FileText className="w-4 h-4" />,
        },
        {
          id: "gadget-category",
          label: "Gadget Categories",
          icon: <Laptop className="w-4 h-4" />,
        },
      ],
    },
    {
      section: "Website",
      items: [
        {
          id: "email-management",
          label: "Email Campaigns",
          icon: <Mail className="w-4 h-4" />,
          requiredRole: "admin",
        },
        {
          id: "News-Ticker",
          label: "News Ticker",
          icon: <Megaphone className="w-4 h-4" />,
        },
        {
          id: "Header-Promotion",
          label: "Hero Section",
          icon: <Globe className="w-4 h-4" />,
        },
        {
          id: "ReviewProofAdmin",
          label: "Review Proofs",
          icon: <Award className="w-4 h-4" />,
        },
        {
          id: "image-host",
          label: "Image Hosting",
          icon: <Image className="w-4 h-4" />,
        },
      ],
    },
    {
      section: "Users",
      items: [
        {
          id: "create-admin",
          label: "Create Admin",
          icon: <UserPlus className="w-4 h-4" />,
          requiredRole: "admin",
        },
        {
          id: "create-user",
          label: "Create User",
          icon: <User className="w-4 h-4" />,
        },
      ],
    },
    {
      section: "System",
      items: [
        {
          id: "settings",
          label: "Settings",
          icon: <Settings className="w-4 h-4" />,
        },
        {
          id: "backup",
          label: "Backup",
          icon: <HardDrive className="w-4 h-4" />,
          requiredRole: "admin",
        },
        {
          id: "visitor-data",
          label: "Visitor Data Cleanup",
          icon: <Trash2 className="w-4 h-4" />,
          requiredRole: "admin",
        },
      ],
    },
  ];

  const shouldShowItem = (item) => {
    if (!item.requiredRole) return true;
    return currentUserRole === item.requiredRole;
  };

  const handleMenuClick = (itemId) => {
    setActiveComponent(itemId);
    localStorage.setItem("activeComponent", itemId);
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const toggleSection = (section) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Filter items based on search
  const filterItems = (items) => {
    if (!searchQuery) return items;
    return items.filter((item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  if (!sidebarOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-64 admin-sidebar border-r z-50 flex flex-col">
        {/* Search */}
        <div className="p-3 border-b border-slate-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-thin">
          {menuItems.map((section) => {
            const filteredItems = filterItems(section.items).filter(shouldShowItem);
            if (filteredItems.length === 0) return null;

            const isExpanded = expandedMenus[section.section] !== false;

            return (
              <div key={section.section}>
                <button
                  onClick={() => toggleSection(section.section)}
                  className="w-full flex items-center justify-between px-2 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider hover:text-slate-400 transition-colors"
                >
                  {section.section}
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${isExpanded ? "" : "-rotate-90"}`}
                  />
                </button>

                {isExpanded && (
                  <div className="mt-1 space-y-0.5">
                    {filteredItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleMenuClick(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          activeComponent === item.id
                            ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                            : "text-slate-400 hover:text-white hover:bg-slate-800"
                        }`}
                      >
                        <span className={activeComponent === item.id ? "text-white" : "text-slate-500"}>
                          {item.icon}
                        </span>
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs text-slate-400">System Online</span>
          </div>
        </div>
      </aside>
    </>
  );
}
