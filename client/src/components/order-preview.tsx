import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FileText, Image, Mail, Table, Plus, Download } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface OrderPreviewProps {
  order?: any;
}

export default function OrderPreview({ order }: OrderPreviewProps) {
  const { toast } = useToast();

  // 獲取系統設定
  const { data: settings } = useQuery<any>({
    queryKey: ["/api/settings"],
  });

  const exportPDFMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await fetch(`/api/export/${orderId}/pdf`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Export failed');
      return response.blob();
    },
    onSuccess: (blob, orderId) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `confirmation-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "PDF 下載成功",
        description: "確認單已下載完成",
      });
    },
    onError: () => {
      toast({
        title: "下載失敗",
        description: "無法下載 PDF 檔案",
        variant: "destructive",
      });
    },
  });

  const exportJPGMutation = useMutation({
    mutationFn: async (orderId: string) => {
      toast({
        title: "正在生成 JPG...",
        description: "請稍候，JPG 檔案生成中",
      });
      
      const response = await fetch(`/api/export/${orderId}/jpg`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Export failed: ${response.status} - ${errorText}`);
      }
      
      return response.blob();
    },
    onSuccess: (blob, orderId) => {
      // 檢查 blob 是否有效
      if (!blob || blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `confirmation-${orderId}.jpg`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      
      // 清理
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);
      
      toast({
        title: "JPG 下載成功",
        description: `確認單 ${orderId}.jpg 已下載完成`,
      });
    },
    onError: (error) => {
      console.error('JPG export error:', error);
      toast({
        title: "JPG 下載失敗",
        description: error instanceof Error ? error.message : "無法下載 JPG 檔案，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const exportQuoteMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await fetch(`/api/export/${orderId}/quote`, {
        method: 'POST',
      });
      if (!response.ok) throw new Error('Quote export failed');
      return response.blob();
    },
    onSuccess: (blob, orderId) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quote-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "報價單下載成功",
        description: "報價單已下載完成",
      });
    },
    onError: () => {
      toast({
        title: "下載失敗",
        description: "無法下載報價單",
        variant: "destructive",
      });
    },
  });

  if (!order) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">確認單預覽</h2>
            </div>
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 min-h-[400px] flex items-center justify-center">
              <div className="text-center text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4" />
                <p>請先建立訂單以預覽確認單</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">快速操作</h3>
            <div className="space-y-3">
              <Button disabled className="w-full">
                <Mail className="h-4 w-4 mr-2" />
                發送確認單給客戶
              </Button>
              <Button disabled className="w-full" variant="outline">
                <Table className="h-4 w-4 mr-2" />
                加入訂單總表
              </Button>
              <Button disabled className="w-full" variant="secondary">
                <Plus className="h-4 w-4 mr-2" />
                建立新訂單
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-TW');
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(parseFloat(amount));
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      // 英文狀態
      pending: { label: "待確認", variant: "secondary" as const },
      confirmed: { label: "已確認", variant: "default" as const },
      completed: { label: "已完成", variant: "outline" as const },
      cancelled: { label: "已取消", variant: "destructive" as const },
      // 中文狀態 (資料庫實際使用)
      "待確認": { label: "待確認", variant: "secondary" as const },
      "已匯款": { label: "已匯款", variant: "default" as const },
      "已下單": { label: "已下單", variant: "outline" as const },
      "已取消": { label: "已取消", variant: "destructive" as const }
    };
    
    const statusInfo = statusMap[status as keyof typeof statusMap] || statusMap["待確認"];
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">確認單預覽</h2>
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => order?.id && exportPDFMutation.mutate(order.id)}
                disabled={exportPDFMutation.isPending || !order?.id}
              >
                <FileText className="h-4 w-4 mr-1" />
                PDF
              </Button>
              <Button
                size="sm"
                className="bg-primary-600 hover:bg-primary-700"
                onClick={() => order?.id && exportJPGMutation.mutate(order.id)}
                disabled={exportJPGMutation.isPending || !order?.id}
              >
                <Image className="h-4 w-4 mr-1" />
                {exportJPGMutation.isPending ? "生成中..." : "JPG"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => order?.id && exportQuoteMutation.mutate(order.id)}
                disabled={exportQuoteMutation.isPending || !order?.id}
              >
                <Download className="h-4 w-4 mr-1" />
                報價單
              </Button>
            </div>
          </div>

          {/* Confirmation Document Preview */}
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 min-h-[500px]">
            <div className="bg-white p-6 rounded shadow-sm">
              {/* Company Header */}
              <div className="flex items-center justify-between mb-6 border-b pb-4">
                <div className="flex items-center space-x-3">
                  {settings?.companyLogo ? (
                    <img src={settings.companyLogo} alt="公司標誌" className="w-12 h-12 object-contain" />
                  ) : (
                    <div className="w-8 h-8 bg-primary-500 rounded flex items-center justify-center">
                      <span className="text-white text-lg">✈</span>
                    </div>
                  )}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{settings?.companyName || "緣點旅行社股份有限公司"}</h3>
                    <p className="text-sm text-gray-600">{settings?.companyAddress || "台北市中正區北平東路24號6樓之7"}</p>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-600">
                  <p>{settings?.licenseNumber || "交觀甲841800"}</p>
                  <p>{settings?.insuranceNumber || "品保北2543"}</p>
                  {settings?.companyEmail && <p>{settings.companyEmail}</p>}
                </div>
              </div>

              {/* Order Information */}
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">旅遊確認單</h2>
                <p className="text-lg text-gray-700">訂單編號: <span className="font-mono">{order.id}</span></p>
                <div className="mt-2">
                  {getStatusBadge(order.status)}
                </div>
              </div>

              {/* Customer and Trip Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">客戶資訊</h4>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">姓名:</span> {order.customerName}</p>
                    <p><span className="font-medium">電話:</span> {order.customerPhone}</p>
                    <p><span className="font-medium">信箱:</span> {order.customerEmail}</p>
                    <p><span className="font-medium">人數:</span> {order.passengerCount}人</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">行程資訊</h4>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">行程:</span> {order.tripName}</p>
                    <p><span className="font-medium">代碼:</span> {order.tripCode}</p>
                    <p><span className="font-medium">出發:</span> {formatDate(order.startDate)}</p>
                    <p><span className="font-medium">回程:</span> {formatDate(order.endDate)}</p>
                  </div>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-900 mb-3">費用明細</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>行程費用 (每人)</span>
                    <span>{formatCurrency((parseFloat(order.sellingPrice) / order.passengerCount).toString())}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>旅客人數</span>
                    <span>{order.passengerCount}人</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-semibold text-lg">
                      <span>總金額</span>
                      <span className="text-green-600">{formatCurrency(order.sellingPrice)}</span>
                    </div>
                  </div>
                </div>
                
                {/* 備註資訊 */}
                {(order.customerNotes || order.cancellationPolicy || order.importantNotes) && (
                  <div className="mt-4 pt-4 border-t">
                    <h4 className="font-semibold text-gray-900 mb-2">重要資訊</h4>
                    <div className="text-xs space-y-1 text-gray-600">
                      {order.customerNotes && <p><span className="font-medium">備註:</span> {order.customerNotes}</p>}
                      {order.cancellationPolicy && <p><span className="font-medium">取消政策:</span> {order.cancellationPolicy}</p>}
                      {order.importantNotes && <p><span className="font-medium">注意事項:</span> {order.importantNotes}</p>}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-8 pt-4 border-t text-center text-xs text-gray-500">
                <p>此確認單由系統自動產生，如有疑問請聯繫客服</p>
                {settings?.companyPhone && <p>服務專線: {settings.companyPhone}</p>}
                {settings?.companyEmail && <p>電子郵件: {settings.companyEmail}</p>}
                <p className="mt-1">產生時間: {new Date().toLocaleString('zh-TW')}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">快速操作</h3>
          <div className="space-y-3">
            <Button className="w-full bg-success-600 hover:bg-success-700">
              <Mail className="h-4 w-4 mr-2" />
              發送確認單給客戶
            </Button>
            <Button className="w-full" variant="outline">
              <Table className="h-4 w-4 mr-2" />
              加入訂單總表
            </Button>
            <Button className="w-full" variant="secondary">
              <Plus className="h-4 w-4 mr-2" />
              建立新訂單
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
