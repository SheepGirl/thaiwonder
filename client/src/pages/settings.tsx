import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Save, Building, Phone, Mail, MapPin, FileText, AlertTriangle } from "lucide-react";
import Navigation from "@/components/navigation";
import { insertSystemSettingsSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

type SystemSettingsData = z.infer<typeof insertSystemSettingsSchema>;

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery<any>({
    queryKey: ["/api/settings"],
  });

  const form = useForm<SystemSettingsData>({
    resolver: zodResolver(insertSystemSettingsSchema),
    defaultValues: {
      companyName: "",
      companyPhone: "",
      companyEmail: "",
      companyAddress: "",
      licenseNumber: "",
      insuranceNumber: "",
      cancellationPolicy: "",
      importantNotes: "",
      companyLogo: "",
    },
  });

  // Update form when settings data is loaded
  React.useEffect(() => {
    if (settings) {
      form.reset({
        companyName: settings.companyName || "",
        companyPhone: settings.companyPhone || "",
        companyEmail: settings.companyEmail || "",
        companyAddress: settings.companyAddress || "",
        licenseNumber: settings.licenseNumber || "",
        insuranceNumber: settings.insuranceNumber || "",
        cancellationPolicy: settings.cancellationPolicy || "",
        importantNotes: settings.importantNotes || "",
        companyLogo: settings.companyLogo || "",
      });
    }
  }, [settings, form]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: SystemSettingsData) => {
      const response = await apiRequest("PUT", "/api/settings", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "設定更新成功",
        description: "系統設定已成功更新",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
    },
    onError: () => {
      toast({
        title: "更新失敗",
        description: "無法更新系統設定，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: SystemSettingsData) => {
    updateSettingsMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50 font-noto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">載入中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 font-noto">
      <Navigation />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">系統設定</h1>
          <p className="text-gray-600 mt-2">管理旅行社基本資訊及確認單設定</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Company Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building className="h-5 w-5 mr-2" />
                  公司基本資訊
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <FormLabel>公司 Logo</FormLabel>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            form.setValue('companyLogo', reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    {form.watch('companyLogo') && (
                      <div className="mt-2">
                        <img 
                          src={form.watch('companyLogo')} 
                          alt="公司 Logo" 
                          className="max-w-xs max-h-24 object-contain border rounded"
                        />
                      </div>
                    )}
                  </div>
                  <FormField
                    control={form.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>公司名稱</FormLabel>
                        <FormControl>
                          <Input placeholder="請輸入公司名稱" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="companyPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>公司電話</FormLabel>
                        <FormControl>
                          <Input placeholder="請輸入公司電話" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="companyEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>公司信箱</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="請輸入公司信箱" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="companyAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>公司地址</FormLabel>
                        <FormControl>
                          <Input placeholder="請輸入公司地址" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="licenseNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>旅行社執照號碼</FormLabel>
                        <FormControl>
                          <Input placeholder="例：交觀甲 12345 號" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="insuranceNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>旅行業品質保障號碼</FormLabel>
                        <FormControl>
                          <Input placeholder="例：品保北 54321 號" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Document Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  確認單設定
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="cancellationPolicy"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>取消條款</FormLabel>
                      <FormControl>
                        <textarea
                          {...field}
                          className="min-h-[100px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none w-full"
                          placeholder="請輸入取消條款內容..."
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
                        <textarea
                          {...field}
                          className="min-h-[120px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none w-full"
                          placeholder="請輸入重要注意事項..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button 
                type="submit" 
                disabled={updateSettingsMutation.isPending}
                className="bg-primary-500 hover:bg-primary-600"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateSettingsMutation.isPending ? "儲存中..." : "儲存設定"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}