import { useLocation } from "wouter";
import { Plane, Bell } from "lucide-react";

export default function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "訂單管理" },
    { href: "/orders", label: "訂單總表" },
    { href: "/customers", label: "客戶資料" },
    { href: "/analytics", label: "報表分析" },
    { href: "/trips", label: "行程管理" },
    { href: "/sheet-tool", label: "試算表工具" },
    { href: "/templates", label: "確認單模板" },
    { href: "/settings", label: "系統設定" },
  ];

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <Plane className="text-primary-500 text-2xl" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">泰玩客 OP 系統</h1>
          </div>
          <nav className="hidden md:flex space-x-8">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`pb-4 px-1 text-sm font-medium ${
                  location === item.href
                    ? "text-primary-500 border-b-2 border-primary-500"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center space-x-4">
            <button className="p-2 rounded-full text-gray-400 hover:text-gray-600">
              <Bell className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}