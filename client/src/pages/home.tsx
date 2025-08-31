import Navigation from "@/components/navigation";
import EnhancedOrderForm from "@/components/enhanced-order-form";

export default function Home() {
  const handleOrderCreated = (order: any) => {
    // 建立訂單後可導向訂單詳情頁或顯示成功訊息
    console.log('訂單建立成功:', order.id);
  };

  return (
    <div className="min-h-screen bg-secondary-50 font-noto">
      <Navigation />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">訂單管理</h1>
          <p className="text-gray-600">建立新的旅遊訂單</p>
        </div>
        
        <div className="w-full">
          <EnhancedOrderForm onOrderCreated={handleOrderCreated} />
        </div>
      </div>
    </div>
  );
}
