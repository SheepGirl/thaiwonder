import { useState } from "react";
import Navigation from "@/components/navigation";
import EnhancedOrderForm from "@/components/enhanced-order-form";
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
      <Navigation />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <EnhancedOrderForm onOrderCreated={handleOrderCreated} />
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
