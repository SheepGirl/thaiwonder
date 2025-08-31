import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Edit, Eye, Trash2, FileText, Image, Calculator } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface OrderTableProps {
  onOrderSelect?: (order: any) => void;
  onOrderEdit?: (order: any) => void;
}

export default function OrderTable({ onOrderSelect, onOrderEdit }: OrderTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: orders = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/orders"],
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await apiRequest(`/api/orders/${orderId}`, "DELETE");
      return response.json();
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

  const getStatusBadge = (status: string) => {
    const statusMap = {
      pending: { label: "待確認", className: "bg-yellow-100 text-yellow-800" },
      confirmed: { label: "已確認", className: "bg-green-100 text-green-800" },
      completed: { label: "已完成", className: "bg-blue-100 text-blue-800" },
      cancelled: { label: "已取消", className: "bg-red-100 text-red-800" }
    };
    
    const statusInfo = statusMap[status as keyof typeof statusMap] || statusMap.pending;
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.className}`}>
        {statusInfo.label}
      </span>
    );
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(parseFloat(amount));
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-TW');
  };

  const filteredOrders = orders.filter((order: any) => {
    const matchesSearch = 
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.tripName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleDeleteOrder = (orderId: string) => {
    if (window.confirm("確定要刪除這個訂單嗎？此操作無法復原。")) {
      deleteOrderMutation.mutate(orderId);
    }
  };

  const handleExport = async (orderId: string, format: 'pdf' | 'jpg' | 'quote') => {
    try {
      // 顯示進度提示
      toast({
        title: format === 'jpg' ? "正在生成 JPG..." : format === 'quote' ? "正在生成報價單..." : "正在生成 PDF...",
        description: "請稍候，檔案生成中",
      });

      const response = await fetch(`/api/export/${orderId}/${format}`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Export failed: ${response.status} - ${errorText}`);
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
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "下載失敗",
        description: error instanceof Error ? error.message : `${format === 'quote' ? '報價單' : '確認單'}下載失敗，請稍後再試`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="mt-12">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">訂單總表</h2>
            <div className="flex space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="搜尋訂單..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部狀態</SelectItem>
                  <SelectItem value="pending">待確認</SelectItem>
                  <SelectItem value="confirmed">已確認</SelectItem>
                  <SelectItem value="completed">已完成</SelectItem>
                  <SelectItem value="cancelled">已取消</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-8">載入中...</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>訂單編號</TableHead>
                      <TableHead>客戶姓名</TableHead>
                      <TableHead>行程</TableHead>
                      <TableHead>出發日期</TableHead>
                      <TableHead>金額</TableHead>
                      <TableHead>利潤</TableHead>
                      <TableHead>狀態</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.map((order: any) => (
                      <TableRow key={order.id} className="hover:bg-gray-50">
                        <TableCell className="font-mono text-sm">
                          <button
                            onClick={() => onOrderSelect?.(order)}
                            className="text-primary-600 hover:text-primary-800 underline"
                          >
                            {order.id}
                          </button>
                        </TableCell>
                        <TableCell>{order.customerName}</TableCell>
                        <TableCell>{order.tripName}</TableCell>
                        <TableCell>{formatDate(order.startDate)}</TableCell>
                        <TableCell>{formatCurrency(order.sellingPrice)}</TableCell>
                        <TableCell className="text-success-600 font-medium">
                          {formatCurrency(order.profit)}
                        </TableCell>
                        <TableCell>{getStatusBadge(order.status)}</TableCell>
                        <TableCell>
                          <div className="flex space-x-1">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleExport(order.id, 'pdf')}
                              className="text-blue-600 hover:text-blue-900"
                              title="下載確認單 (PDF)"
                            >
                              <FileText className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleExport(order.id, 'jpg')}
                              className="text-green-600 hover:text-green-900"
                              title="下載確認單 (JPG)"
                            >
                              <Image className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleExport(order.id, 'quote')}
                              className="text-purple-600 hover:text-purple-900"
                              title="下載報價單"
                            >
                              <Calculator className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => onOrderEdit?.(order)}
                              className="text-primary-600 hover:text-primary-900"
                              title="編輯訂單"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                console.log('View details clicked for order:', order.id);
                                window.location.href = `/orders/${order.id}`;
                              }}
                              className="text-success-600 hover:text-success-900"
                              title="查看詳情"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleDeleteOrder(order.id)}
                              disabled={deleteOrderMutation.isPending}
                              className="text-red-600 hover:text-red-900"
                              title="刪除訂單"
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
                  {searchTerm || statusFilter !== "all" ? "找不到符合條件的訂單" : "尚無訂單資料"}
                </div>
              )}

              {/* Pagination */}
              <div className="flex items-center justify-between mt-6">
                <div className="text-sm text-gray-700">
                  顯示 <span className="font-medium">1</span> 到 <span className="font-medium">{filteredOrders.length}</span> 筆，共 <span className="font-medium">{filteredOrders.length}</span> 筆資料
                </div>
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm" disabled>
                    上一頁
                  </Button>
                  <Button size="sm" className="bg-primary-500 hover:bg-primary-600">
                    1
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    下一頁
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
