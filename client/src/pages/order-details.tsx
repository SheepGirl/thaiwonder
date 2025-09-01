import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { FileText, Download, ArrowLeft, Edit, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Navigation from "@/components/navigation";

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});

  const { data: order, isLoading } = useQuery<any>({
    queryKey: [`/api/orders/${id}`],
  });

  const { data: trips = [] } = useQuery<any[]>({
    queryKey: ["/api/trips"],
  });

  const updateOrderMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log('=== 前端訂單更新 ===');
      console.log('訂單ID:', id);
      console.log('更新資料:', data);
      
      const response = await fetch(`/api/orders/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('更新失敗:', response.status, errorText);
        throw new Error(`更新失敗: ${response.status}`);
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "更新成功",
        description: "訂單資料已成功更新",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "更新失敗",
        description: "無法更新訂單，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const startEditing = () => {
    setEditData({ ...order });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setEditData({});
    setIsEditing(false);
  };

  const saveChanges = () => {
    // 計算利潤和利潤率
    const cost = parseFloat(editData.costPrice) || 0;
    const selling = parseFloat(editData.sellingPrice) || 0;
    const profit = selling - cost;
    const profitMargin = selling > 0 ? ((profit / selling) * 100).toFixed(2) : "0";
    
    const dataToUpdate = {
      ...editData,
      profit: profit.toFixed(2),
      profitMargin: profitMargin,
    };
    
    updateOrderMutation.mutate(dataToUpdate);
  };

  const handleExport = async (format: 'pdf' | 'jpg' | 'quote') => {
    console.log('=== 前端下載功能 ===');
    console.log('格式:', format);
    console.log('訂單ID:', id);
    
    try {
      // 使用POST方法確保部署環境穩定性
      const response = await fetch(`/api/export/${id}/${format}`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          "Accept": format === 'pdf' ? 'application/pdf' : 'image/jpeg'
        },
        body: JSON.stringify({})
      });
      
      console.log('回應狀態:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('下載失敗:', response.status, errorText);
        throw new Error(`下載失敗: ${response.status} - ${errorText}`);
      }
      
      const blob = await response.blob();
      console.log('檔案大小:', blob.size, 'bytes');
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      
      const fileExtension = format === 'pdf' ? 'pdf' : format === 'jpg' ? 'jpg' : 'pdf';
      const fileName = format === 'quote' ? `quote-${id}.${fileExtension}` : `confirmation-${id}.${fileExtension}`;
      a.download = fileName;
      
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "下載成功",
        description: `${format === 'quote' ? '報價單' : '確認單'}已下載 (${blob.size} bytes)`,
      });
    } catch (error) {
      console.error('下載錯誤:', error);
      toast({
        title: "下載失敗",
        description: error instanceof Error ? error.message : "請稍後再試",
        variant: "destructive",
      });
    }
  };

  const handleExportExcel = async () => {
    if (!order) return;
    
    const xlsx = await import('xlsx');
    const workbook = xlsx.utils.book_new();
    
    // 訂單詳情工作表
    const orderData = [
      ['訂單編號', order.id],
      ['客戶姓名', order.customerName],
      ['聯絡電話', order.customerPhone],
      ['電子郵件', order.customerEmail],
      ['旅客人數', order.passengerCount],
      ['行程名稱', order.tripName],
      ['行程代碼', order.tripCode],
      ['出發日期', order.startDate],
      ['回程日期', order.endDate],
      ['成本價格', order.costPrice],
      ['售價', order.sellingPrice],
      ['利潤', order.profit],
      ['利潤率', order.profitMargin + '%'],
      ['狀態', order.status],
      ['來源', order.source],
      ['建立者', order.createdBy],
      ['地區', order.region],
      ['客戶備註', order.customerNotes],
      ['建立日期', new Date(order.createdAt).toLocaleDateString('zh-TW')],
    ];

    const worksheet = xlsx.utils.aoa_to_sheet(orderData);
    xlsx.utils.book_append_sheet(workbook, worksheet, '訂單詳情');
    
    xlsx.writeFile(workbook, `order-${order.id}-details.xlsx`);
    
    toast({
      title: "成功",
      description: "Excel 檔案已下載",
    });
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      "待確認": { label: "待確認", className: "bg-yellow-100 text-yellow-800" },
      "已匯款": { label: "已匯款", className: "bg-green-100 text-green-800" },
      "已下單": { label: "已下單", className: "bg-blue-100 text-blue-800" },
      "已取消": { label: "已取消", className: "bg-red-100 text-red-800" }
    };
    
    const statusInfo = statusMap[status as keyof typeof statusMap] || statusMap["待確認"];
    return (
      <Badge className={statusInfo.className}>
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

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">訂單不存在</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              onClick={() => window.history.back()}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">訂單詳情</h1>
              <p className="text-gray-600">訂單編號: {order.id}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button onClick={saveChanges} disabled={updateOrderMutation.isPending}>
                  <Save className="h-4 w-4 mr-2" />
                  {updateOrderMutation.isPending ? "儲存中..." : "儲存"}
                </Button>
                <Button onClick={cancelEditing} variant="outline">
                  <X className="h-4 w-4 mr-2" />
                  取消
                </Button>
              </>
            ) : (
              <>
                <Button onClick={startEditing} variant="outline">
                  <Edit className="h-4 w-4 mr-2" />
                  編輯
                </Button>
                <Button onClick={handleExportExcel} variant="outline">
                  <FileText className="h-4 w-4 mr-2" />
                  Excel
                </Button>
                <Button onClick={() => handleExport('quote')} variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  報價單
                </Button>
                <Button onClick={() => handleExport('jpg')} className="bg-blue-600 hover:bg-blue-700">
                  <Download className="h-4 w-4 mr-2" />
                  確認單 JPG
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 客戶資訊 */}
          <Card>
            <CardHeader>
              <CardTitle>客戶資訊</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">客戶姓名</Label>
                  {isEditing ? (
                    <Input
                      value={editData.customerName || ""}
                      onChange={(e) => setEditData({ ...editData, customerName: e.target.value })}
                      placeholder="客戶姓名"
                    />
                  ) : (
                    <p className="text-gray-900">{order.customerName}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">聯絡電話</Label>
                  {isEditing ? (
                    <Input
                      value={editData.customerPhone || ""}
                      onChange={(e) => setEditData({ ...editData, customerPhone: e.target.value })}
                      placeholder="聯絡電話"
                    />
                  ) : (
                    <p className="text-gray-900">{order.customerPhone}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">電子郵件</Label>
                  {isEditing ? (
                    <Input
                      type="email"
                      value={editData.customerEmail || ""}
                      onChange={(e) => setEditData({ ...editData, customerEmail: e.target.value })}
                      placeholder="電子郵件"
                    />
                  ) : (
                    <p className="text-gray-900">{order.customerEmail}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">旅客人數</Label>
                  {isEditing ? (
                    <Input
                      type="number"
                      min="1"
                      value={editData.passengerCount || ""}
                      onChange={(e) => setEditData({ ...editData, passengerCount: parseInt(e.target.value) || 1 })}
                      placeholder="旅客人數"
                    />
                  ) : (
                    <p className="text-gray-900">{order.passengerCount} 人</p>
                  )}
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">客戶備註</Label>
                {isEditing ? (
                  <Textarea
                    value={editData.customerNotes || ""}
                    onChange={(e) => setEditData({ ...editData, customerNotes: e.target.value })}
                    placeholder="客戶備註"
                    rows={3}
                  />
                ) : (
                  <p className="text-gray-900">{order.customerNotes || "-"}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 行程資訊 */}
          <Card>
            <CardHeader>
              <CardTitle>行程資訊</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">行程名稱</Label>
                  {isEditing ? (
                    <Select
                      value={editData.tripName || ""}
                      onValueChange={(value) => {
                        const selectedTrip = trips.find((trip: any) => trip.name === value);
                        setEditData({ 
                          ...editData, 
                          tripName: value,
                          tripCode: selectedTrip?.code || "",
                          sellingPrice: selectedTrip?.basePrice || editData.sellingPrice
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="選擇行程" />
                      </SelectTrigger>
                      <SelectContent>
                        {trips.map((trip: any) => (
                          <SelectItem key={trip.id} value={trip.name}>
                            {trip.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-gray-900">{order.tripName}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">行程代碼</Label>
                  {isEditing ? (
                    <Input
                      value={editData.tripCode || ""}
                      onChange={(e) => setEditData({ ...editData, tripCode: e.target.value })}
                      placeholder="行程代碼"
                    />
                  ) : (
                    <p className="text-gray-900">{order.tripCode}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">出發日期</Label>
                  {isEditing ? (
                    <Input
                      type="date"
                      value={editData.startDate || ""}
                      onChange={(e) => setEditData({ ...editData, startDate: e.target.value })}
                    />
                  ) : (
                    <p className="text-gray-900">{new Date(order.startDate).toLocaleDateString('zh-TW')}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">回程日期</Label>
                  {isEditing ? (
                    <Input
                      type="date"
                      value={editData.endDate || ""}
                      onChange={(e) => setEditData({ ...editData, endDate: e.target.value })}
                    />
                  ) : (
                    <p className="text-gray-900">{new Date(order.endDate).toLocaleDateString('zh-TW')}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 價格資訊 */}
          <Card>
            <CardHeader>
              <CardTitle>價格資訊</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">成本價格</Label>
                  {isEditing ? (
                    <Input
                      type="number"
                      min="0"
                      value={editData.costPrice || ""}
                      onChange={(e) => setEditData({ ...editData, costPrice: e.target.value })}
                      placeholder="成本價格"
                    />
                  ) : (
                    <p className="text-gray-900">{formatCurrency(order.costPrice)}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">售價</Label>
                  {isEditing ? (
                    <Input
                      type="number"
                      min="0"
                      value={editData.sellingPrice || ""}
                      onChange={(e) => setEditData({ ...editData, sellingPrice: e.target.value })}
                      placeholder="售價"
                    />
                  ) : (
                    <p className="text-gray-900">{formatCurrency(order.sellingPrice)}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">利潤</Label>
                  {isEditing ? (
                    <p className="text-green-600 font-semibold">
                      {formatCurrency((parseFloat(editData.sellingPrice) || 0) - (parseFloat(editData.costPrice) || 0))}
                    </p>
                  ) : (
                    <p className="text-green-600 font-semibold">{formatCurrency(order.profit)}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">利潤率</Label>
                  {isEditing ? (
                    <p className="text-green-600 font-semibold">
                      {editData.sellingPrice && parseFloat(editData.sellingPrice) > 0 
                        ? ((((parseFloat(editData.sellingPrice) || 0) - (parseFloat(editData.costPrice) || 0)) / parseFloat(editData.sellingPrice)) * 100).toFixed(2)
                        : "0"}%
                    </p>
                  ) : (
                    <p className="text-green-600 font-semibold">{order.profitMargin}%</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 訂單管理 */}
          <Card>
            <CardHeader>
              <CardTitle>訂單管理</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">狀態</Label>
                  {isEditing ? (
                    <Select
                      value={editData.status || ""}
                      onValueChange={(value) => setEditData({ ...editData, status: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="選擇狀態" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="待確認">待確認</SelectItem>
                        <SelectItem value="已匯款">已匯款</SelectItem>
                        <SelectItem value="已下單">已下單</SelectItem>
                        <SelectItem value="已取消">已取消</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="mt-1">{getStatusBadge(order.status)}</div>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">來源</Label>
                  {isEditing ? (
                    <Select
                      value={editData.source || ""}
                      onValueChange={(value) => setEditData({ ...editData, source: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="選擇來源" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="網路訂單">網路訂單</SelectItem>
                        <SelectItem value="電話訂單">電話訂單</SelectItem>
                        <SelectItem value="門市訂單">門市訂單</SelectItem>
                        <SelectItem value="轉介紹">轉介紹</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-gray-900">{order.source}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">建立者</Label>
                  {isEditing ? (
                    <Input
                      value={editData.createdBy || ""}
                      onChange={(e) => setEditData({ ...editData, createdBy: e.target.value })}
                      placeholder="建立者"
                    />
                  ) : (
                    <p className="text-gray-900">{order.createdBy}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">地區</Label>
                  {isEditing ? (
                    <Input
                      value={editData.region || ""}
                      onChange={(e) => setEditData({ ...editData, region: e.target.value })}
                      placeholder="地區"
                    />
                  ) : (
                    <p className="text-gray-900">{order.region || '-'}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">建立日期</Label>
                  <p className="text-gray-900">{new Date(order.createdAt).toLocaleDateString('zh-TW')}</p>
                </div>
              </div>
              {isEditing && (
                <div>
                  <Label className="text-sm font-medium text-gray-500">內部備註</Label>
                  <Textarea
                    value={editData.internalNotes || ""}
                    onChange={(e) => setEditData({ ...editData, internalNotes: e.target.value })}
                    placeholder="內部備註"
                    rows={3}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}