import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Navigation from "@/components/navigation";
import { ChevronLeft, ChevronRight, Calendar, Car, Users, Mail, CheckCircle, AlertTriangle, Info, Send } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Order } from "@shared/schema";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 設定選中的日期為今天 - 修復時區問題
  useEffect(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;
    setSelectedDate(todayStr);
  }, []);

  // 獲取特定日期的訂單
  const { data: dayOrders = [], isLoading: isDayOrdersLoading } = useQuery<Order[]>({
    queryKey: ["/api/calendar", selectedDate],
    enabled: !!selectedDate,
  });

  // 獲取待發送提醒的訂單
  const { data: pendingReminders = [], isLoading: isPendingLoading } = useQuery<Order[]>({
    queryKey: ["/api/reminders/pending"],
  });

  // 獲取電子郵件服務狀態
  const { data: emailStatus } = useQuery<{configured: boolean, service: string}>({
    queryKey: ["/api/email/status"],
  });

  // 發送所有提醒郵件
  const sendAllRemindersMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/reminders/send", "POST");
    },
    onSuccess: (data) => {
      toast({
        title: "提醒郵件處理完成",
        description: `處理了 ${data.results?.length || 0} 個訂單。電子郵件服務：${data.configuredService}`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reminders/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
    },
    onError: (error: any) => {
      toast({
        title: "發送失敗", 
        description: error.message || "無法發送提醒郵件",
        variant: "destructive",
      });
    },
  });

  // 手動發送明日總覽
  const sendTomorrowSummaryMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/scheduler/send-now", "POST");
    },
    onSuccess: () => {
      toast({ title: "成功", description: "明日用車總覽已發送至 support@thaiwonder.tw" });
    },
    onError: (error) => {
      toast({ title: "發送失敗", description: error.message, variant: "destructive" });
    },
  });

  // 日期導航函數
  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  // 生成日曆日期 - 修復時區問題
  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    const currentDateToday = new Date();
    
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      
      // 使用本地時間格式化日期，避免時區轉換問題
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      const isCurrentMonth = date.getMonth() === currentDate.getMonth();
      const isToday = date.toDateString() === currentDateToday.toDateString();
      const isSelected = dateStr === selectedDate;
      
      days.push({
        date,
        dateStr,
        isCurrentMonth,
        isToday,
        isSelected,
        day: date.getDate()
      });
    }
    
    return days;
  };

  const calendarDays = generateCalendarDays();

  // 獲取所有日期的用車數據用於日曆顯示
  const { data: monthOrdersData = {} } = useQuery<Record<string, Order[]>>({
    queryKey: ["/api/calendar/month", currentDate.getFullYear(), currentDate.getMonth()],
    queryFn: async () => {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const result: Record<string, Order[]> = {};
      
      // 獲取當月每一天的訂單 - 修復日期迴圈問題
      for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(year, month, day);
        // 使用本地時間格式化，避免時區轉換
        const yearStr = date.getFullYear();
        const monthStr = String(date.getMonth() + 1).padStart(2, '0');
        const dayStr = String(date.getDate()).padStart(2, '0');
        const dateStr = `${yearStr}-${monthStr}-${dayStr}`;
        try {
          const response = await fetch(`/api/calendar/${dateStr}`);
          if (response.ok) {
            const orders = await response.json();
            if (orders.length > 0) {
              result[dateStr] = orders;
              console.log(`Found ${orders.length} orders for ${dateStr}`);
            }
          }
        } catch (error) {
          console.error(`Failed to fetch orders for ${dateStr}:`, error);
        }
      }
      
      return result;
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* 頁面標題 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="h-8 w-8 text-blue-600" />
              用車日曆管理
            </h1>
            <p className="text-gray-600 mt-2">查看每日用車安排並發送提醒通知</p>
          </div>
          
          {/* 發送提醒按鈕 */}
          <div className="flex items-center gap-4">
            {pendingReminders.length > 0 && (
              <Badge variant="secondary" className="px-3 py-1">
                {pendingReminders.length} 個待提醒
              </Badge>
            )}
            <Button
              onClick={() => sendAllRemindersMutation.mutate()}
              disabled={sendAllRemindersMutation.isPending || pendingReminders.length === 0 || !emailStatus?.configured}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400"
            >
              <Send className="h-4 w-4 mr-2" />
              {sendAllRemindersMutation.isPending ? "發送中..." : 
               !emailStatus?.configured ? "郵件服務未配置" : 
               pendingReminders.length === 0 ? "無待發送提醒" : "發送明日提醒"}
            </Button>
          </div>
        </div>

        {/* 待發送提醒提示 */}
        {pendingReminders.length > 0 && (
          <Alert className="border-amber-200 bg-amber-50">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              有 <strong>{pendingReminders.length}</strong> 筆明日用車訂單尚未發送提醒通知。
              點擊上方按鈕可一次發送所有提醒郵件。
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 日曆區域 */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    {currentDate.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long' })}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateMonth('prev')}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateMonth('next')}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* 星期標題 */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['日', '一', '二', '三', '四', '五', '六'].map((day) => (
                    <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* 日曆格子 */}
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((day, index) => {
                    const dayOrders = monthOrdersData[day.dateStr] || [];
                    const hasOrders = dayOrders.length > 0;
                    
                    return (
                      <button
                        key={index}
                        onClick={() => setSelectedDate(day.dateStr)}
                        className={`
                          p-3 text-sm rounded-lg transition-colors relative min-h-[48px] flex flex-col items-center justify-center
                          ${!day.isCurrentMonth ? 'text-gray-300' : 'text-gray-700'}
                          ${day.isToday ? 'bg-blue-100 text-blue-700 font-semibold' : ''}
                          ${day.isSelected ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}
                          ${!day.isCurrentMonth ? 'hover:bg-gray-50' : ''}
                          ${hasOrders && day.isCurrentMonth ? 'border-2 border-orange-400' : ''}
                        `}
                      >
                        <span className="block">{day.day}</span>
                        {hasOrders && day.isCurrentMonth && (
                          <div className="flex items-center gap-1 mt-1">
                            <div className="w-1 h-1 bg-orange-500 rounded-full"></div>
                            <span className="text-xs text-orange-600">{dayOrders.length}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 選中日期的訂單詳情 */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Car className="h-5 w-5 text-blue-600" />
                  {selectedDate ? `${selectedDate} 用車安排` : '選擇日期'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isDayOrdersLoading ? (
                  <div className="text-center text-gray-500 py-4">載入中...</div>
                ) : dayOrders.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    <Car className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>當日無用車安排</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {dayOrders.map((order) => (
                      <div key={order.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-medium text-gray-900">{order.customerName}</h4>
                            <p className="text-sm text-gray-600">{order.tripName}</p>
                          </div>
                          <Badge 
                            variant={order.status === "已確認" ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {order.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {order.passengerCount}人
                          </div>
                          {order.customerEmail && (
                            <div className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              有郵件
                            </div>
                          )}
                        </div>

                        {order.reminderSent && (
                          <div className="flex items-center gap-1 text-xs text-green-600">
                            <CheckCircle className="h-3 w-3" />
                            已發送提醒 ({new Date(order.reminderSent).toLocaleDateString()})
                          </div>
                        )}
                        
                        <div className="text-xs text-gray-500">
                          訂單編號：{order.id}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 系統狀態信息 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-blue-600" />
                  系統狀態
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm">
                  <div className="font-medium text-gray-700 mb-1">電子郵件服務</div>
                  <Badge 
                    variant={emailStatus?.configured ? "default" : "outline"} 
                    className={`text-xs ${emailStatus?.configured ? 'bg-green-100 text-green-800' : ''}`}
                  >
                    {emailStatus?.configured ? `${emailStatus.service} (已配置)` : '未配置 (需要設定)'}
                  </Badge>
                  <p className="text-xs text-gray-500 mt-1">
                    {emailStatus?.configured 
                      ? `使用 ${emailStatus.service} 發送用車提醒郵件` 
                      : '需要配置 Gmail、Outlook 或 SMTP 設定才能發送提醒郵件'
                    }
                  </p>
                </div>
                
                <div className="text-sm">
                  <div className="font-medium text-gray-700 mb-1">提醒發送時間</div>
                  <p className="text-xs text-gray-600">每日前一天自動提醒用車客戶</p>
                </div>
                
                <div className="text-sm">
                  <div className="font-medium text-gray-700 mb-1">支援的免費服務</div>
                  <div className="space-y-1">
                    <p className="text-xs text-gray-600">• Gmail (推薦) - 每日 500 封</p>
                    <p className="text-xs text-gray-600">• Outlook - 穩定可靠</p>
                    <p className="text-xs text-gray-600">• 自定義 SMTP - 進階選項</p>
                  </div>
                </div>
                
                {emailStatus?.configured && (
                  <div className="text-sm">
                    <div className="font-medium text-gray-700 mb-1">自動發送設定</div>
                    <div className="space-y-2">
                      <div className="text-xs text-green-600 bg-green-50 p-2 rounded">
                        ✅ 每日 09:00 自動發送明日用車總覽至 support@thaiwonder.tw
                      </div>
                      <Button
                        onClick={() => sendTomorrowSummaryMutation.mutate()}
                        disabled={sendTomorrowSummaryMutation.isPending}
                        variant="outline"
                        size="sm"
                        className="text-xs w-full"
                      >
                        <Mail className="h-3 w-3 mr-1" />
                        {sendTomorrowSummaryMutation.isPending ? "發送中..." : "手動測試發送"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}