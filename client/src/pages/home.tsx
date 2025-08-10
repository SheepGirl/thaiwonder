import { useState } from "react";
import { Plane, Bell } from "lucide-react";
import OrderForm from "@/components/order-form";
import OrderPreview from "@/components/order-preview";
import OrderTable from "@/components/order-table";
import StatsCards from "@/components/stats-cards";

export default function Home() {
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  const handleOrderCreated = (order: any) => {
    setSelectedOrder(order);
  };

  const handleOrderSelected = (order: any) => {
    setSelectedOrder(order);
  };

  return (
    <div className="min-h-screen bg-secondary-50 font-noto">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <Plane className="text-primary-500 text-2xl" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">極致旅行社 OP 系統</h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="/" className="text-primary-500 border-b-2 border-primary-500 pb-4 px-1 text-sm font-medium">訂單管理</a>
              <a href="/customers" className="text-gray-500 hover:text-gray-700 pb-4 px-1 text-sm font-medium">客戶資料</a>
              <a href="/analytics" className="text-gray-500 hover:text-gray-700 pb-4 px-1 text-sm font-medium">報表分析</a>
              <a href="/settings" className="text-gray-500 hover:text-gray-700 pb-4 px-1 text-sm font-medium">系統設定</a>
            </nav>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">王小明 OP</div>
              <button className="p-2 rounded-full text-gray-400 hover:text-gray-600">
                <Bell className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <OrderForm onOrderCreated={handleOrderCreated} />
          </div>
          <div>
            <OrderPreview order={selectedOrder} />
          </div>
        </div>

        <OrderTable onOrderSelect={handleOrderSelected} onOrderEdit={handleOrderSelected} />
        <StatsCards />
      </div>
    </div>
  );
}
