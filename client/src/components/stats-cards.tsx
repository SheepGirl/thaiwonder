import { useQuery } from "@tanstack/react-query";
import { FileText, DollarSign, TrendingUp, Percent } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function StatsCards() {
  const { data: stats } = useQuery<any>({
    queryKey: ["/api/stats"],
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const statsData = [
    {
      title: "本月訂單",
      value: stats?.monthlyOrders || 0,
      icon: FileText,
      color: "bg-blue-100 text-blue-600"
    },
    {
      title: "本月營收",
      value: stats ? formatCurrency(stats.monthlyRevenue) : formatCurrency(0),
      icon: DollarSign,
      color: "bg-success-100 text-success-600"
    },
    {
      title: "本月利潤",
      value: stats ? formatCurrency(stats.monthlyProfit) : formatCurrency(0),
      icon: TrendingUp,
      color: "bg-warning-100 text-warning-600"
    },
    {
      title: "平均利潤率",
      value: `${stats?.avgProfitMargin || 0}%`,
      icon: Percent,
      color: "bg-purple-100 text-purple-600"
    }
  ];

  return (
    <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
      {statsData.map((stat, index) => {
        const IconComponent = stat.icon;
        return (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className={`p-3 rounded-full ${stat.color}`}>
                  <IconComponent className="h-6 w-6" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
