import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Navigation from "@/components/navigation";
import { ChevronLeft, ChevronRight, Calendar, Car, Users, Mail } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  passengerCount: number;
  tripName: string;
  startDate: string;
  endDate: string;
  vehicleDate: string;
  status: string;
  reminderSent: string | null;
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 獲取訂單資料
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  // 發送提醒郵件
  const sendReminderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await fetch(`/api/orders/${orderId}/remind`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to send reminder');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "提醒郵件已發送",
        description: "用車提醒郵件已成功發送給客戶",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    },
    onError: () => {
      toast({
        title: "發送失敗",
        description: "無法發送提醒郵件，請稍後再試",
        variant: "destructive",
      });
    },
  });

  // 獲取當月日期範圍
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    const days = [];
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  // 獲取某日的用車訂單
  const getOrdersForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return orders.filter(order => order.vehicleDate === dateStr);
  };

  // 檢查是否需要發送提醒
  const needsReminder = (order: Order) => {
    const vehicleDate = new Date(order.vehicleDate);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    // 如果用車日期是明天且尚未發送提醒
    return vehicleDate.toDateString() === tomorrow.toDateString() && !order.reminderSent;
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('zh-TW', {
      year: 'numeric',
      month: 'long',
    });
  };

  const formatDayDate = (date: Date) => {
    return date.toLocaleDateString('zh-TW', {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
    });
  };

  const days = getDaysInMonth(currentDate);
  const today = new Date();

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">載入中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-primary-500 rounded-lg flex items-center justify-center">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">用車日曆</h1>
                <p className="text-gray-600">查看每日用車安排並管理提醒通知</p>
              </div>
            </div>
          </div>

          {/* 月份導航 */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <Button variant="outline" onClick={goToPreviousMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <h2 className="text-xl font-semibold">{formatDate(currentDate)}</h2>
                <Button variant="outline" onClick={goToNextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 日曆網格 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {days.map((date, index) => {
              const dayOrders = getOrdersForDate(date);
              const isToday = date.toDateString() === today.toDateString();
              const isPast = date < today;

              return (
                <Card key={index} className={`${isToday ? 'ring-2 ring-primary-500' : ''} ${isPast ? 'opacity-75' : ''}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">
                        {formatDayDate(date)}
                        {isToday && <Badge variant="default" className="ml-2 text-xs">今天</Badge>}
                      </CardTitle>
                      {dayOrders.length > 0 && (
                        <Badge variant="secondary">
                          <Car className="h-3 w-3 mr-1" />
                          {dayOrders.length}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {dayOrders.length === 0 ? (
                      <p className="text-sm text-gray-500">無用車安排</p>
                    ) : (
                      <div className="space-y-2">
                        {dayOrders.map((order) => (
                          <div
                            key={order.id}
                            className="p-2 bg-gray-50 rounded-lg border text-xs"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-medium text-gray-900">
                                {order.customerName}
                              </span>
                              <Badge
                                variant={order.status === "已確認" ? "default" : "secondary"}
                                className="text-xs"
                              >
                                {order.status}
                              </Badge>
                            </div>
                            <div className="text-gray-600 mb-1">
                              <Car className="h-3 w-3 inline mr-1" />
                              {order.tripName}
                            </div>
                            <div className="text-gray-600 mb-2">
                              <Users className="h-3 w-3 inline mr-1" />
                              {order.passengerCount} 人
                            </div>
                            
                            {needsReminder(order) && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="w-full text-xs"
                                onClick={() => sendReminderMutation.mutate(order.id)}
                                disabled={sendReminderMutation.isPending}
                              >
                                <Mail className="h-3 w-3 mr-1" />
                                發送提醒
                              </Button>
                            )}
                            
                            {order.reminderSent && (
                              <div className="text-green-600 text-xs mt-1">
                                <Mail className="h-3 w-3 inline mr-1" />
                                已發送提醒
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* 統計資訊 */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>本月統計</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary-600">
                    {orders.filter(order => {
                      const vehicleDate = new Date(order.vehicleDate);
                      return vehicleDate.getMonth() === currentDate.getMonth() &&
                             vehicleDate.getFullYear() === currentDate.getFullYear();
                    }).length}
                  </div>
                  <div className="text-sm text-gray-600">本月用車次數</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {orders.filter(order => {
                      const vehicleDate = new Date(order.vehicleDate);
                      return vehicleDate.getMonth() === currentDate.getMonth() &&
                             vehicleDate.getFullYear() === currentDate.getFullYear() &&
                             order.status === "已確認";
                    }).length}
                  </div>
                  <div className="text-sm text-gray-600">已確認用車</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {orders.filter(order => needsReminder(order)).length}
                  </div>
                  <div className="text-sm text-gray-600">待發送提醒</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {orders.filter(order => {
                      const vehicleDate = new Date(order.vehicleDate);
                      return vehicleDate > today &&
                             vehicleDate.getMonth() === currentDate.getMonth() &&
                             vehicleDate.getFullYear() === currentDate.getFullYear();
                    }).reduce((sum, order) => sum + order.passengerCount, 0)}
                  </div>
                  <div className="text-sm text-gray-600">本月預計乘客</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}