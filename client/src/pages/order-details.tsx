import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FileText, Download, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";

export default function OrderDetailsPage() {
  const { id } = useParams();
  const { toast } = useToast();

  const { data: order, isLoading } = useQuery<any>({
    queryKey: ["/api/orders", id],
    queryFn: async () => {
      const response = await fetch(`/api/orders/${id}`);
      if (!response.ok) {
        throw new Error('Order not found');
      }
      return response.json();
    },
  });

  const handleExport = async (format: 'pdf' | 'jpg' | 'quote') => {
    try {
      const response = await fetch(`/api/export/${id}/${format}`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      const blob = await response.blob();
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
        title: "成功",
        description: `${format === 'quote' ? '報價單' : '確認單'}下載完成`,
      });
    } catch (error) {
      toast({
        title: "錯誤",
        description: `${format === 'quote' ? '報價單' : '確認單'}下載失敗`,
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
                  <label className="text-sm font-medium text-gray-500">客戶姓名</label>
                  <p className="text-gray-900">{order.customerName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">聯絡電話</label>
                  <p className="text-gray-900">{order.customerPhone}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">電子郵件</label>
                  <p className="text-gray-900">{order.customerEmail}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">旅客人數</label>
                  <p className="text-gray-900">{order.passengerCount} 人</p>
                </div>
              </div>
              {order.customerNotes && (
                <div>
                  <label className="text-sm font-medium text-gray-500">客戶備註</label>
                  <p className="text-gray-900">{order.customerNotes}</p>
                </div>
              )}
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
                  <label className="text-sm font-medium text-gray-500">行程名稱</label>
                  <p className="text-gray-900">{order.tripName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">行程代碼</label>
                  <p className="text-gray-900">{order.tripCode}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">出發日期</label>
                  <p className="text-gray-900">{new Date(order.startDate).toLocaleDateString('zh-TW')}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">回程日期</label>
                  <p className="text-gray-900">{new Date(order.endDate).toLocaleDateString('zh-TW')}</p>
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
                  <label className="text-sm font-medium text-gray-500">成本價格</label>
                  <p className="text-gray-900">{formatCurrency(order.costPrice)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">售價</label>
                  <p className="text-gray-900">{formatCurrency(order.sellingPrice)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">利潤</label>
                  <p className="text-green-600 font-semibold">{formatCurrency(order.profit)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">利潤率</label>
                  <p className="text-green-600 font-semibold">{order.profitMargin}%</p>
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
                  <label className="text-sm font-medium text-gray-500">狀態</label>
                  <div className="mt-1">{getStatusBadge(order.status)}</div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">來源</label>
                  <p className="text-gray-900">{order.source}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">建立者</label>
                  <p className="text-gray-900">{order.createdBy}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">地區</label>
                  <p className="text-gray-900">{order.region || '-'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">建立日期</label>
                  <p className="text-gray-900">{new Date(order.createdAt).toLocaleDateString('zh-TW')}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}