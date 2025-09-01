import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit, Eye, Trash2, Image, CheckSquare, Square, Calendar } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Navigation from "@/components/navigation";

// 添加全域樣式到頭部 - 強制顯示水平捲軸
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.textContent = `
    .table-container {
      overflow-x: scroll !important;
      overflow-y: visible !important;
      scrollbar-width: auto !important;
      min-height: 400px !important;
    }
    .table-container::-webkit-scrollbar {
      height: 16px !important;
      display: block !important;
      -webkit-appearance: none !important;
      visibility: visible !important;
    }
    .table-container::-webkit-scrollbar-track {
      background: #e2e8f0 !important;
      border-radius: 8px !important;
      -webkit-box-shadow: inset 0 0 6px rgba(0,0,0,0.2) !important;
      visibility: visible !important;
    }
    .table-container::-webkit-scrollbar-thumb {
      background: linear-gradient(180deg, #64748b 0%, #475569 100%) !important;
      border-radius: 8px !important;
      border: 2px solid #e2e8f0 !important;
      -webkit-box-shadow: 0 0 0 1px rgba(255,255,255,.5) !important;
      visibility: visible !important;
    }
    .table-container::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(180deg, #475569 0%, #334155 100%) !important;
    }
    .table-container::-webkit-scrollbar-corner {
      background: #e2e8f0 !important;
    }
    /* 強制 Firefox 顯示捲軸 */
    .table-container {
      scrollbar-width: auto !important;
      scrollbar-color: #64748b #e2e8f0 !important;
    }
    /* 確保表格寬度超出容器以觸發捲軸 */
    .table-container table {
      min-width: 1200px !important;
    }
  `;
  if (!document.head.querySelector('[data-scrollbar-styles]')) {
    styleElement.setAttribute('data-scrollbar-styles', 'true');
    document.head.appendChild(styleElement);
  }
}

export default function OrdersListPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["/api/orders"],
  });

  // 訂單更新功能 - 完全重寫
  const updateOrderMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      console.log('=== 前端訂單更新開始 ===');
      console.log('訂單ID:', id);
      console.log('更新資料:', data);
      
      try {
        // 建立絕對URL以確保部署環境正常
        const baseUrl = window.location.origin;
        const url = `${baseUrl}/api/orders/${id}`;
        console.log('請求URL:', url);
        
        const response = await fetch(url, {
          method: "PUT",
          headers: { 
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Cache-Control": "no-cache",
          },
          body: JSON.stringify(data),
        });
        
        console.log('回應狀態:', response.status, response.statusText);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error('更新失敗詳情:', {
            status: response.status,
            statusText: response.statusText,
            errorText,
            headers: Object.fromEntries(response.headers.entries())
          });
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
        
        const result = await response.json();
        console.log('更新成功:', result);
        return result;
      } catch (error) {
        console.error('請求異常:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "訂單更新成功", description: "資料已成功保存" });
    },
    onError: (error: any) => {
      console.error('Update error:', error);
      toast({
        title: "更新失敗",
        description: error?.message || "請稍後再試",
        variant: "destructive",
      });
    },
  });

  // Delete order mutation
  const deleteOrderMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error('Delete failed');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({ title: "訂單刪除成功" });
    },
    onError: () => {
      toast({
        title: "刪除失敗",
        description: "請稍後再試",
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (orderId: string, newStatus: string) => {
    updateOrderMutation.mutate({ id: orderId, data: { status: newStatus } });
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

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedOrders(new Set(orders.map((order: any) => order.id)));
    } else {
      setSelectedOrders(new Set());
    }
  };

  const handleEditDialog = (order: any) => {
    setEditingOrder(order);
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingOrder) {
      updateOrderMutation.mutate({ 
        id: editingOrder.id, 
        data: editingOrder 
      });
      setIsEditDialogOpen(false);
      setEditingOrder(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      "待確認": { color: "bg-amber-500", text: "待確認" },
      "已確認": { color: "bg-cyan-500", text: "已確認" },
      "已匯款": { color: "bg-emerald-500", text: "已匯款" },
      "已下單": { color: "bg-blue-500", text: "已下單" },
      "已完成": { color: "bg-green-500", text: "已完成" },
      "延期": { color: "bg-orange-500", text: "延期" },
      "已取消": { color: "bg-red-500", text: "已取消" },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || { color: "bg-gray-500", text: status };
    
    return (
      <Badge variant="secondary" className={`${config.color} text-white`}>
        {config.text}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-TW');
  };

  const formatCurrency = (amount: string) => {
    return `NT$ ${parseFloat(amount).toLocaleString()}`;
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
        <Card>
          <CardContent>
            {/* 標題 */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">訂單總表</h2>
                <p className="text-sm text-gray-600">共 {orders.length} 筆訂單</p>
              </div>
            </div>

            {/* 訂單表格 */}
            <div 
              className="table-container"
              style={{ 
                overflowX: 'scroll',
                scrollbarWidth: 'auto',
                scrollbarColor: '#888 #f1f1f1',
                WebkitOverflowScrolling: 'touch',
                minHeight: '400px'
              }}
            >
              <Table className="min-w-max">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedOrders.size === orders.length && orders.length > 0}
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
                  {orders.map((order: any) => (
                    <TableRow key={order.id} className="hover:bg-gray-50">
                      <TableCell>
                        <Checkbox
                          checked={selectedOrders.has(order.id)}
                          onCheckedChange={() => handleSelectOrder(order.id)}
                        />
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">
                        <button
                          onClick={() => window.location.href = `/orders/${order.id}`}
                          className="text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          {order.id}
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{order.customerName}</TableCell>
                      <TableCell className="whitespace-nowrap">{order.tripName}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(order.startDate)}</TableCell>
                      <TableCell className="whitespace-nowrap">{order.passengerCount}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatCurrency(order.sellingPrice)}</TableCell>
                      <TableCell>
                        <Select 
                          value={order.status} 
                          onValueChange={(value) => handleStatusChange(order.id, value)}
                        >
                          <SelectTrigger className="w-32 border-none shadow-none p-0 h-auto">
                            <SelectValue>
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
                      <TableCell className="whitespace-nowrap">{order.region || '-'}</TableCell>
                      <TableCell className="whitespace-nowrap">{order.source}</TableCell>
                      <TableCell className="whitespace-nowrap">{order.createdBy}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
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
                            onClick={() => window.location.href = `/orders/${order.id}`}
                            className="h-8 w-8 p-0"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteOrderMutation.mutate(order.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                const response = await fetch(`/api/export/${order.id}/jpg`, {
                                  method: 'GET',
                                  headers: { 'Accept': 'image/jpeg' }
                                });
                                if (!response.ok) throw new Error('Download failed');
                                
                                const blob = await response.blob();
                                const url = window.URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `confirmation-${order.id}.jpg`;
                                document.body.appendChild(a);
                                a.click();
                                window.URL.revokeObjectURL(url);
                                document.body.removeChild(a);
                                
                                toast({ title: "JPG下載成功" });
                              } catch (error) {
                                console.error('Download error:', error);
                                toast({ 
                                  title: "下載失敗", 
                                  description: "請稍後再試",
                                  variant: "destructive" 
                                });
                              }
                            }}
                            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-800"
                            title="下載 JPG 確認單"
                          >
                            <Image className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 編輯訂單對話框 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>編輯訂單</DialogTitle>
          </DialogHeader>
          {editingOrder && (
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>客戶姓名</Label>
                  <Input
                    value={editingOrder.customerName}
                    onChange={(e) => setEditingOrder({...editingOrder, customerName: e.target.value})}
                  />
                </div>
                <div>
                  <Label>客戶電話</Label>
                  <Input
                    value={editingOrder.customerPhone}
                    onChange={(e) => setEditingOrder({...editingOrder, customerPhone: e.target.value})}
                  />
                </div>
                <div>
                  <Label>客戶信箱</Label>
                  <Input
                    value={editingOrder.customerEmail}
                    onChange={(e) => setEditingOrder({...editingOrder, customerEmail: e.target.value})}
                  />
                </div>
                <div>
                  <Label>售價</Label>
                  <Input
                    type="number"
                    value={editingOrder.sellingPrice}
                    onChange={(e) => setEditingOrder({...editingOrder, sellingPrice: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <Label>客戶備註</Label>
                <Textarea
                  value={editingOrder.customerNotes || ''}
                  onChange={(e) => setEditingOrder({...editingOrder, customerNotes: e.target.value})}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  取消
                </Button>
                <Button type="submit">
                  更新訂單
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}