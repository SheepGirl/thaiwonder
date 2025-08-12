import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertOrderSchema } from "@shared/schema";
import { MultiDatePicker } from "@/components/ui/multi-date-picker";
import { z } from "zod";

const enhancedOrderSchema = insertOrderSchema;

type EnhancedOrderData = z.infer<typeof enhancedOrderSchema>;

interface EnhancedOrderFormProps {
  onOrderCreated?: (order: any) => void;
}

export default function EnhancedOrderForm({ onOrderCreated }: EnhancedOrderFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EnhancedOrderData>({
    resolver: zodResolver(enhancedOrderSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      passengerCount: 2,
      tripName: "",
      tripCode: "",
      startDate: "",
      endDate: "",
      vehicleDate: "",
      vehicleDates: [],
      costPrice: "0",
      sellingPrice: "0",
      customerNotes: "",
      source: "網路訂單",
      createdBy: "",
      region: "",
      cancellationPolicy: "出發前7天內取消收取50%手續費，出發前3天內取消收取100%手續費",
      importantNotes: "請攜帶有效護照及簽證，建議提前2小時抵達機場",
    },
  });

  const { data: trips = [] } = useQuery<any[]>({
    queryKey: ["/api/trips"],
  });

  const createOrderMutation = useMutation({
    mutationFn: async (data: EnhancedOrderData) => {
      const response = await apiRequest("/api/orders", "POST", data);
      return response;
    },
    onSuccess: (order: any) => {
      toast({
        title: "訂單建立成功",
        description: `訂單編號: ${order.id}`,
      });
      form.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reminders/pending"] });
      onOrderCreated?.(order);
    },
    onError: (error: any) => {
      console.error("Order creation error:", error);
      toast({
        title: "建立失敗",
        description: error.message || "無法建立訂單，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const selectedTripName = form.watch("tripName");
  const costPrice = form.watch("costPrice");
  const sellingPrice = form.watch("sellingPrice");

  useEffect(() => {
    const selectedTrip = trips.find((trip: any) => trip.name === selectedTripName);
    if (selectedTrip) {
      form.setValue("tripCode", selectedTrip.code);
      form.setValue("costPrice", "35000");
      form.setValue("sellingPrice", selectedTrip.basePrice);
    }
  }, [selectedTripName, trips, form]);

  const profit = costPrice && sellingPrice 
    ? parseFloat(sellingPrice) - parseFloat(costPrice)
    : 0;
  const profitMargin = sellingPrice && profit > 0
    ? ((profit / parseFloat(sellingPrice)) * 100).toFixed(2)
    : "0";

  const onSubmit = (data: EnhancedOrderData) => {
    console.log("Submitting order data:", data);
    createOrderMutation.mutate(data);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>建立新訂單</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* 客戶資訊 */}
            <div>
              <h3 className="text-lg font-semibold mb-4">客戶資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>客戶姓名</FormLabel>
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
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="請輸入人數"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          min="1"
                          max="50"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* 訂單管理資訊 */}
            <div>
              <h3 className="text-lg font-semibold mb-4">訂單管理資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="source"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>訂單來源</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="選擇來源" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="網路訂單">網路訂單</SelectItem>
                          <SelectItem value="親友">親友</SelectItem>
                          <SelectItem value="同業">同業</SelectItem>
                          <SelectItem value="KOL">KOL</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="createdBy"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>建立者</FormLabel>
                      <FormControl>
                        <Input placeholder="請輸入建立者姓名" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="region"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>地區</FormLabel>
                      <FormControl>
                        <Input placeholder="請輸入目的地區" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* 行程資訊 */}
            <div>
              <h3 className="text-lg font-semibold mb-4">行程資訊</h3>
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
                <FormField
                  control={form.control}
                  name="vehicleDates"
                  render={({ field }) => (
                    <FormItem className="col-span-full">
                      <FormLabel>用車日期 (可選擇多個日期)</FormLabel>
                      <FormControl>
                        <MultiDatePicker
                          value={field.value || []}
                          onChange={(dates) => {
                            field.onChange(dates);
                            // 同時更新主要用車日期（向後兼容）
                            if (dates.length > 0) {
                              form.setValue('vehicleDate', dates[0]);
                            } else {
                              form.setValue('vehicleDate', '');
                            }
                          }}
                          placeholder="選擇用車日期"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* 價格資訊 */}
            <div>
              <h3 className="text-lg font-semibold mb-4">價格資訊</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="costPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>成本價格</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="請輸入成本價格"
                          {...field}
                        />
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
                        <Input
                          type="number"
                          placeholder="請輸入售價"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="bg-gray-50 p-3 rounded-md">
                  <div className="text-sm text-gray-600">利潤計算</div>
                  <div className="text-lg font-semibold text-green-600">
                    {profit > 0 ? `$${profit.toLocaleString()}` : '$0'}
                  </div>
                  <div className="text-sm text-gray-500">
                    利潤率: {profitMargin}%
                  </div>
                </div>
              </div>
            </div>

            {/* 重要條款和備註 */}
            <div>
              <h3 className="text-lg font-semibold mb-4">重要條款和備註</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="cancellationPolicy"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>取消條款</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="請輸入取消條款" 
                          rows={4}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="importantNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>重要注意事項</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="請輸入重要注意事項" 
                          rows={4}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* 客戶備註 */}
            <div>
              <FormField
                control={form.control}
                name="customerNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>客戶備註</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="請輸入客戶特殊需求或備註" 
                        rows={3}
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => form.reset()}
              >
                清除表單
              </Button>
              <Button
                type="submit"
                disabled={createOrderMutation.isPending}
              >
                {createOrderMutation.isPending ? "建立中..." : "建立訂單"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}