import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Edit, Eye, Trash2, Image, CheckSquare, Square, Plus, Filter, FileText, Calendar } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MultiDatePicker } from "@/components/ui/multi-date-picker";
import Navigation from "@/components/navigation";

export default function OrdersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: orders = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/orders"],
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await apiRequest(`/api/orders/${orderId}`, "DELETE");
      return response;
    },
    onSuccess: () => {
      toast({
        title: "刪除成功",
        description: "訂單已成功刪除",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: () => {
      toast({
        title: "刪除失敗",
        description: "無法刪除訂單，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const updateOrderMutation = useMutation({
    mutationFn: async ({ orderId, data }: { orderId: string; data: any }) => {
      const response = await apiRequest(`/api/orders/${orderId}`, "PATCH", data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "更新成功",
        description: "訂單已成功更新，用車日曆將自動更新",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reminders/pending"] });
      setIsEditDialogOpen(false);
      setEditingOrder(null);
    },
    onError: () => {
      toast({
        title: "更新失敗",
        description: "無法更新訂單，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const handleExport = async (orderId: string, format: 'pdf' | 'jpg' | 'quote') => {
    try {
      // 顯示進度提示
      toast({
        title: format === 'jpg' ? "正在生成 JPG..." : format === 'quote' ? "正在生成報價單..." : "正在生成 PDF...",
        description: "請稍候，檔案生成中",
      });

      // 創建 AbortController 處理超時
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 秒超時

      const response = await fetch(`/api/export/${orderId}/${format}`, {
        method: 'POST',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      
      if (!response.ok) {
        let errorText;
        try {
          const responseText = await response.text();
          errorText = responseText || `HTTP ${response.status}`;
        } catch {
          errorText = `HTTP ${response.status}`;
        }
        throw new Error(`導出失敗 ${response.status}: ${errorText}`);
      }
      
      const blob = await response.blob();
      
      // 檢查 blob 是否有效
      if (!blob || blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      
      const fileExtension = format === 'pdf' ? 'pdf' : format === 'jpg' ? 'jpg' : 'pdf';
      const fileName = format === 'quote' ? `quote-${orderId}.${fileExtension}` : `confirmation-${orderId}.${fileExtension}`;
      a.download = fileName;
      
      document.body.appendChild(a);
      a.click();
      
      // 清理
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
      
      toast({
        title: "下載成功",
        description: `${format === 'quote' ? '報價單' : '確認單'} ${fileName} 已下載完成`,
      });
    } catch (error: any) {
      console.error('Export error:', error);
      console.error('Error details:', {
        name: error?.name,
        message: error?.message,
        stack: error?.stack
      });
      
      let errorMessage = `${format === 'quote' ? '報價單' : '確認單'}下載失敗，請稍後再試`;
      
      if (error?.name === 'AbortError') {
        errorMessage = '下載超時，請稍後再試';
      } else if (error?.message?.includes('NetworkError') || error?.message?.includes('Failed to fetch')) {
        errorMessage = '網路連線問題，請檢查網路後重試';
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "下載失敗",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      "待確認": { 
        label: "待確認", 
        className: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 font-medium" 
      },
      "已匯款": { 
        label: "已匯款", 
        className: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200 font-medium" 
      },
      "已下單": { 
        label: "已下單", 
        className: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 font-medium" 
      },
      "已確認": { 
        label: "已確認", 
        className: "bg-cyan-100 text-cyan-800 border-cyan-200 hover:bg-cyan-200 font-medium" 
      },
      "已完成": { 
        label: "已完成", 
        className: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200 font-medium" 
      },
      "已取消": { 
        label: "已取消", 
        className: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200 font-medium" 
      },
      "延期": { 
        label: "延期", 
        className: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200 font-medium" 
      }
    };
    
    const statusInfo = statusMap[status as keyof typeof statusMap] || statusMap["待確認"];
    return (
      <Badge variant="outline" className={statusInfo.className}>
        {statusInfo.label}
      </Badge>
    );
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(parseFloat(amount.toString()));
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-TW');
  };

  const handleDeleteOrder = (orderId: string) => {
    if (window.confirm("確定要刪除這個訂單嗎？此操作無法復原。")) {
      deleteOrderMutation.mutate(orderId);
    }
  };

  const handleSelectOrder = (orderId: string) => {
    const newSelected = new Set(selectedOrders);
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId);
    } else {
      newSelected.add(orderId);
    }
    setSelectedOrders(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedOrders.size === filteredOrders.length) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(filteredOrders.map(order => order.id)));
    }
  };

  const handleStatusChange = (orderId: string, newStatus: string) => {
    updateOrderMutation.mutate({ orderId, data: { status: newStatus } });
  };

  const handleEditDialog = (order: any) => {
    setEditingOrder({
      id: order.id,
      customerName: order.customerName || '',
      customerPhone: order.customerPhone || '',
      customerEmail: order.customerEmail || '',
      passengerCount: order.passengerCount || 1,
      tripName: order.tripName || '',
      tripCode: order.tripCode || '',
      startDate: order.startDate || '',
      endDate: order.endDate || '',
      vehicleDate: order.vehicleDate || '',
      vehicleDates: order.vehicleDates || [],
      costPrice: order.costPrice || '',
      sellingPrice: order.sellingPrice || '',
      status: order.status || '待確認',
      region: order.region || '',
      source: order.source || '',
      createdBy: order.createdBy || '',
      customerNotes: order.customerNotes || '',
      internalNotes: order.internalNotes || '',
      cancellationPolicy: order.cancellationPolicy || '',
      importantNotes: order.importantNotes || ''
    });
    setIsEditDialogOpen(true);
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "待確認":
        return "secondary";
      case "已匯款":
        return "default";
      case "已下單":
        return "default";
      default:
        return "secondary";
    }
  };





  const filteredOrders = orders.filter((order: any) => {
    const matchesSearch = 
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.tripName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.createdBy && order.createdBy.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    const matchesRegion = regionFilter === "all" || order.region === regionFilter;
    const matchesSource = sourceFilter === "all" || order.source === sourceFilter;
    
    return matchesSearch && matchesStatus && matchesRegion && matchesSource;
  });

  const uniqueRegions = Array.from(new Set(orders.map((order: any) => order.region).filter(Boolean)));
  const uniqueSources = Array.from(new Set(orders.map((order: any) => order.source).filter(Boolean)));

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
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-gray-900">訂單總表</CardTitle>
          </CardHeader>
          <CardContent>
            {/* 標題和操作按鈕 */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">管理所有旅遊訂單</h2>
              </div>
              <Button
                onClick={() => {
                  window.open('/api/export/excel', '_blank');
                }}
                className="bg-green-600 hover:bg-green-700"
              >
                <FileText className="h-4 w-4 mr-2" />
                導出 Excel
              </Button>
            </div>

            {/* 搜尋和篩選器 */}
            <div className="flex flex-wrap gap-4 mb-6">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="搜尋訂單編號、客戶姓名、行程名稱或建立者..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="訂單狀態" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部狀態</SelectItem>
                  <SelectItem value="待確認">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                      待確認
                    </div>
                  </SelectItem>
                  <SelectItem value="已確認">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                      已確認
                    </div>
                  </SelectItem>
                  <SelectItem value="已匯款">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      已匯款
                    </div>
                  </SelectItem>
                  <SelectItem value="已下單">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      已下單
                    </div>
                  </SelectItem>
                  <SelectItem value="已完成">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      已完成
                    </div>
                  </SelectItem>
                  <SelectItem value="延期">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                      延期
                    </div>
                  </SelectItem>
                  <SelectItem value="已取消">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500"></div>
                      已取消
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>

              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="地區" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部地區</SelectItem>
                  {uniqueRegions.map((region) => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="訂單來源" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部來源</SelectItem>
                  {uniqueSources.map((source) => (
                    <SelectItem key={source} value={source}>{source}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 批量操作 */}
            {selectedOrders.size > 0 && (
              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-700">
                    已選擇 {selectedOrders.size} 個訂單
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      批量下載
                    </Button>
                    <Button size="sm" variant="outline">
                      批量更新狀態
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* 訂單表格 */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedOrders.size === filteredOrders.length && filteredOrders.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>訂單編號</TableHead>
                    <TableHead>客戶姓名</TableHead>
                    <TableHead>行程名稱</TableHead>
                    <TableHead>出發日期</TableHead>
                    <TableHead>人數</TableHead>
                    <TableHead>售價</TableHead>
                    <TableHead>狀態</TableHead>
                    <TableHead>地區</TableHead>
                    <TableHead>來源</TableHead>
                    <TableHead>建立者</TableHead>
                    <TableHead>建立日期</TableHead>
                    <TableHead className="text-center">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order: any) => (
                    <TableRow key={order.id} className="hover:bg-gray-50">
                      <TableCell>
                        <Checkbox
                          checked={selectedOrders.has(order.id)}
                          onCheckedChange={() => handleSelectOrder(order.id)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        <button
                          onClick={() => window.location.href = `/orders/${order.id}`}
                          className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          {order.id}
                        </button>
                      </TableCell>
                      <TableCell>{order.customerName}</TableCell>
                      <TableCell>{order.tripName}</TableCell>
                      <TableCell>{formatDate(order.startDate)}</TableCell>
                      <TableCell>{order.passengerCount}</TableCell>
                      <TableCell>{formatCurrency(order.sellingPrice)}</TableCell>
                      <TableCell>
                        <Select 
                          value={order.status} 
                          onValueChange={(value) => handleStatusChange(order.id, value)}
                        >
                          <SelectTrigger className="w-32 border-none shadow-none p-0 h-auto">
                            <SelectValue asChild>
                              {getStatusBadge(order.status)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="待確認">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                待確認
                              </div>
                            </SelectItem>
                            <SelectItem value="已確認">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                                已確認
                              </div>
                            </SelectItem>
                            <SelectItem value="已匯款">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                已匯款
                              </div>
                            </SelectItem>
                            <SelectItem value="已下單">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                已下單
                              </div>
                            </SelectItem>
                            <SelectItem value="已完成">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                已完成
                              </div>
                            </SelectItem>
                            <SelectItem value="延期">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                延期
                              </div>
                            </SelectItem>
                            <SelectItem value="已取消">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                已取消
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>{order.region || '-'}</TableCell>
                      <TableCell>{order.source}</TableCell>
                      <TableCell>{order.createdBy}</TableCell>
                      <TableCell>{formatDate(order.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditDialog(order)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExport(order.id, 'jpg')}
                            className="h-8 w-8 p-0"
                          >
                            <Image className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteOrder(order.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {filteredOrders.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                沒有找到符合條件的訂單
              </div>
            )}
          </CardContent>
        </Card>

        {/* 編輯訂單對話框 */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>編輯訂單 - {editingOrder?.id}</DialogTitle>
            </DialogHeader>
            {editingOrder && (
              <div className="space-y-6">
                {/* 客戶資訊 */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">客戶資訊</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>客戶姓名</Label>
                      <Input 
                        value={editingOrder.customerName || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, customerName: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>聯絡電話</Label>
                      <Input 
                        value={editingOrder.customerPhone || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, customerPhone: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>電子郵件</Label>
                      <Input 
                        value={editingOrder.customerEmail || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, customerEmail: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>人數</Label>
                      <Input 
                        type="number"
                        value={editingOrder.passengerCount || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, passengerCount: parseInt(e.target.value) || 1})}
                      />
                    </div>
                  </div>
                </div>

                {/* 行程資訊 */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">行程資訊</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>行程名稱</Label>
                      <Input 
                        value={editingOrder.tripName || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, tripName: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>行程代碼</Label>
                      <Input 
                        value={editingOrder.tripCode || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, tripCode: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>出發日期</Label>
                      <Input 
                        type="date"
                        value={editingOrder.startDate || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, startDate: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>回程日期</Label>
                      <Input 
                        type="date"
                        value={editingOrder.endDate || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, endDate: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* 用車日期 */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-blue-600" />
                    用車日期設定
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <Label>用車日期</Label>
                      <MultiDatePicker
                        value={(() => {
                          // 統一顯示邏輯：優先顯示多日期，否則顯示單日期
                          if (editingOrder.vehicleDates && editingOrder.vehicleDates.length > 0) {
                            return editingOrder.vehicleDates;
                          } else if (editingOrder.vehicleDate) {
                            return [editingOrder.vehicleDate];
                          }
                          return [];
                        })()}
                        onChange={(dates) => {
                          setEditingOrder({
                            ...editingOrder,
                            vehicleDates: dates,
                            vehicleDate: dates.length === 1 ? dates[0] : ''
                          });
                        }}
                        placeholder="選擇用車日期（可選擇單日或多日）"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        可選擇單個或多個用車日期，修改後將同步到用車日曆
                      </p>
                    </div>

                    {/* 用車日期預覽 */}
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <Label className="text-sm font-medium">目前用車安排：</Label>
                      <div className="mt-2">
                        {(() => {
                          const currentDates = editingOrder.vehicleDates && editingOrder.vehicleDates.length > 0 
                            ? editingOrder.vehicleDates 
                            : editingOrder.vehicleDate ? [editingOrder.vehicleDate] : [];
                          
                          if (currentDates.length === 0) {
                            return (
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                <span className="text-sm text-gray-500">尚未設定用車日期</span>
                              </div>
                            );
                          } else if (currentDates.length === 1) {
                            return (
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <span className="text-sm">單日用車：{currentDates[0]}</span>
                              </div>
                            );
                          } else {
                            return (
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  <span className="text-sm font-medium">多日用車 ({currentDates.length} 天)：</span>
                                </div>
                                <div className="ml-4 text-sm text-gray-600">
                                  {currentDates.sort().join(', ')}
                                </div>
                              </div>
                            );
                          }
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 價格資訊 */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">價格資訊</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>成本價格</Label>
                      <Input 
                        type="number"
                        value={editingOrder.costPrice || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, costPrice: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>售價</Label>
                      <Input 
                        type="number"
                        value={editingOrder.sellingPrice || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, sellingPrice: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>利潤</Label>
                      <Input 
                        value={`${((parseFloat(editingOrder.sellingPrice || '0') - parseFloat(editingOrder.costPrice || '0'))).toFixed(0)} (${(((parseFloat(editingOrder.sellingPrice || '0') - parseFloat(editingOrder.costPrice || '0')) / parseFloat(editingOrder.sellingPrice || '1')) * 100).toFixed(1)}%)`}
                        disabled
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                </div>

                {/* 其他資訊 */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">其他資訊</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>訂單狀態</Label>
                      <Select value={editingOrder.status} onValueChange={(value) => setEditingOrder({...editingOrder, status: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="待確認">待確認</SelectItem>
                          <SelectItem value="已匯款">已匯款</SelectItem>
                          <SelectItem value="已下單">已下單</SelectItem>
                          <SelectItem value="已取消">已取消</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>地區</Label>
                      <Input 
                        value={editingOrder.region || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, region: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>訂單來源</Label>
                      <Input 
                        value={editingOrder.source || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, source: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label>建立者</Label>
                      <Input 
                        value={editingOrder.createdBy || ''} 
                        onChange={(e) => setEditingOrder({...editingOrder, createdBy: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* 備註資訊 */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">備註資訊</h3>
                  <div className="space-y-4">
                    <div>
                      <Label>客戶備註</Label>
                      <Textarea
                        value={editingOrder.customerNotes || ''}
                        onChange={(e) => setEditingOrder({...editingOrder, customerNotes: e.target.value})}
                        placeholder="客戶備註..."
                      />
                    </div>
                    <div>
                      <Label>內部備註</Label>
                      <Textarea
                        value={editingOrder.internalNotes || ''}
                        onChange={(e) => setEditingOrder({...editingOrder, internalNotes: e.target.value})}
                        placeholder="內部備註..."
                      />
                    </div>
                    <div>
                      <Label>取消政策</Label>
                      <Textarea
                        value={editingOrder.cancellationPolicy || ''}
                        onChange={(e) => setEditingOrder({...editingOrder, cancellationPolicy: e.target.value})}
                        placeholder="取消政策..."
                      />
                    </div>
                    <div>
                      <Label>重要須知</Label>
                      <Textarea
                        value={editingOrder.importantNotes || ''}
                        onChange={(e) => setEditingOrder({...editingOrder, importantNotes: e.target.value})}
                        placeholder="重要須知..."
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => {
                      // 確保日期格式正確並清理數據
                      const cleanedOrder = {
                        ...editingOrder,
                        vehicleDates: editingOrder.vehicleDates || [],
                        vehicleDate: editingOrder.vehicleDate || ''
                      };
                      updateOrderMutation.mutate({
                        orderId: editingOrder.id,
                        data: cleanedOrder
                      });
                    }}
                    disabled={updateOrderMutation.isPending}
                  >
                    {updateOrderMutation.isPending ? '更新中...' : '保存所有變更'}
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    取消
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}