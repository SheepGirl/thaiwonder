import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { FolderSync, Save, FileText, CheckCircle } from "lucide-react";
import { insertOrderSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const orderFormSchema = insertOrderSchema.extend({
  costPrice: z.string().min(1, "請輸入成本價格"),
  sellingPrice: z.string().min(1, "請輸入售價"),
});

type OrderFormData = z.infer<typeof orderFormSchema>;

interface OrderFormProps {
  onOrderCreated?: (order: any) => void;
}

export default function OrderForm({ onOrderCreated }: OrderFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      passengerCount: 2,
      tripName: "",
      tripCode: "",
      startDate: "",
      endDate: "",
      costPrice: "",
      sellingPrice: "",
      status: "pending",
      customerNotes: "",
      internalNotes: "",
    },
  });

  // Fetch trips data
  const { data: trips = [] } = useQuery<any[]>({
    queryKey: ["/api/trips"],
  });

  // Fetch sync status
  const { data: syncStatus } = useQuery<any>({
    queryKey: ["/api/sync/status"],
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (data: OrderFormData) => {
      const response = await apiRequest("POST", "/api/orders", data);
      return response.json();
    },
    onSuccess: (order) => {
      toast({
        title: "訂單建立成功",
        description: `訂單編號: ${order.id}`,
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      onOrderCreated?.(order);
    },
    onError: () => {
      toast({
        title: "建立失敗",
        description: "無法建立訂單，請稍後再試",
        variant: "destructive",
      });
    },
  });

  // FolderSync Google Sheets mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/sync/google-sheets");
      return response.json();
    },
    onSuccess: (result) => {
      toast({
        title: "同步成功",
        description: `已同步 ${result.ordersCount} 筆訂單`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/sync/status"] });
    },
    onError: () => {
      toast({
        title: "同步失敗",
        description: "Google Sheets 同步失敗，請檢查設定",
        variant: "destructive",
      });
    },
  });

  // Calculate profit when prices change
  const costPrice = form.watch("costPrice");
  const sellingPrice = form.watch("sellingPrice");
  const selectedTripName = form.watch("tripName");

  useEffect(() => {
    const selectedTrip = trips.find((trip: any) => trip.name === selectedTripName);
    if (selectedTrip) {
      form.setValue("tripCode", selectedTrip.code);
      form.setValue("costPrice", selectedTrip.baseCost);
      form.setValue("sellingPrice", selectedTrip.basePrice);
    }
  }, [selectedTripName, trips, form]);

  const profit = costPrice && sellingPrice 
    ? parseFloat(sellingPrice) - parseFloat(costPrice)
    : 0;
  const profitMargin = sellingPrice && profit > 0
    ? (profit / parseFloat(sellingPrice) * 100).toFixed(1)
    : "0";

  const onSubmit = (data: OrderFormData) => {
    createOrderMutation.mutate(data);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">新增訂單確認單</h2>
          <Button
            variant="outline"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            className="bg-success-600 text-white hover:bg-success-700 border-success-600"
          >
            <FolderSync className="h-4 w-4 mr-2" />
            同步 Google Sheets
          </Button>
        </div>

        {/* FolderSync Status */}
        {syncStatus && (
          <div className="mb-6 p-4 bg-success-50 border border-success-100 rounded-lg">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-success-600" />
              <span className="text-success-700 font-medium">Google Sheets 已連線</span>
              <span className="text-success-600 text-sm">
                最後同步: {syncStatus.lastSync ? new Date(syncStatus.lastSync).toLocaleString('zh-TW') : '未同步'}
              </span>
            </div>
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Customer Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">客戶資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>主要聯絡人姓名</FormLabel>
                      <FormControl>
                        <Input placeholder="請輸入客戶姓名" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>聯絡電話</FormLabel>
                      <FormControl>
                        <Input placeholder="請輸入聯絡電話" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>電子郵件</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="請輸入電子郵件" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="passengerCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>旅客人數</FormLabel>
                      <Select value={field.value?.toString()} onValueChange={(value) => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">1人</SelectItem>
                          <SelectItem value="2">2人</SelectItem>
                          <SelectItem value="3">3人</SelectItem>
                          <SelectItem value="4">4人</SelectItem>
                          <SelectItem value="5">5人以上</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Trip Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">行程資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="tripName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>行程名稱</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="請選擇行程" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {trips.map((trip: any) => (
                            <SelectItem key={trip.id} value={trip.name}>
                              {trip.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tripCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>行程代碼</FormLabel>
                      <FormControl>
                        <Input {...field} readOnly className="bg-gray-50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>出發日期</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>回程日期</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Pricing Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">價格資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="costPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>成本價格</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-gray-500">NT$</span>
                          <Input type="number" className="pl-12" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sellingPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>售價</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-gray-500">NT$</span>
                          <Input type="number" className="pl-12" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div>
                  <Label>利潤</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-success-600">NT$</span>
                    <Input 
                      value={profit.toFixed(0)} 
                      readOnly 
                      className="pl-12 bg-success-50 text-success-700 border-success-300" 
                    />
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    利潤率: <span className="font-semibold text-success-600">{profitMargin}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes Section */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">備註資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customerNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>客戶備註（會顯示在確認單上）</FormLabel>
                      <FormControl>
                        <textarea
                          {...field}
                          className="min-h-[100px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none w-full"
                          placeholder="客戶特殊需求或注意事項..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="internalNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>內部備註（僅供內部參考）</FormLabel>
                      <FormControl>
                        <textarea
                          {...field}
                          className="min-h-[100px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none w-full"
                          placeholder="內部作業注意事項..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4 pt-6">
              <Button 
                type="submit" 
                disabled={createOrderMutation.isPending}
                className="bg-primary-500 hover:bg-primary-600"
              >
                <FileText className="h-4 w-4 mr-2" />
                {createOrderMutation.isPending ? "處理中..." : "產生確認單"}
              </Button>
              <Button 
                type="button" 
                variant="secondary"
                onClick={() => form.reset()}
              >
                <Save className="h-4 w-4 mr-2" />
                清除表單
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
