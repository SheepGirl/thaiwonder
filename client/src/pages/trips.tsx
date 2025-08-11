import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Edit, Trash2, MapPin, Calendar, DollarSign } from "lucide-react";
import Navigation from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Trip, TripData } from "@shared/schema";
import { insertTripSchema } from "@shared/schema";

export default function TripsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

  const { data: trips = [], isLoading } = useQuery<Trip[]>({
    queryKey: ["/api/trips"],
  });

  const form = useForm<TripData>({
    resolver: zodResolver(insertTripSchema),
    defaultValues: {
      name: "",
      code: "",
      basePrice: "",
      description: "",
    },
  });

  const createTripMutation = useMutation({
    mutationFn: async (data: TripData) => {
      const response = await apiRequest("/api/trips", "POST", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "行程建立成功",
        description: "新行程已成功建立",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/trips"] });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      console.error("Create trip error:", error);
      toast({
        title: "建立失敗",
        description: error?.message || "無法建立行程，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const updateTripMutation = useMutation({
    mutationFn: async (data: TripData & { id: string }) => {
      const response = await apiRequest(`/api/trips/${data.id}`, "PUT", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "行程更新成功",
        description: "行程資訊已成功更新",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/trips"] });
      setDialogOpen(false);
      setEditingTrip(null);
      form.reset();
    },
    onError: (error: any) => {
      console.error("Update trip error:", error);
      toast({
        title: "更新失敗",
        description: error?.message || "無法更新行程，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const deleteTripMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest(`/api/trips/${id}`, "DELETE");
      return response;
    },
    onSuccess: () => {
      toast({
        title: "行程刪除成功",
        description: "行程已成功刪除",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/trips"] });
    },
    onError: () => {
      toast({
        title: "刪除失敗",
        description: "無法刪除行程，請稍後再試",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TripData) => {
    console.log("Form data:", data);
    console.log("Form errors:", form.formState.errors);
    
    if (editingTrip) {
      console.log("Updating trip:", editingTrip.id);
      updateTripMutation.mutate({ ...data, id: editingTrip.id });
    } else {
      console.log("Creating new trip");
      createTripMutation.mutate(data);
    }
  };

  const handleEdit = (trip: Trip) => {
    setEditingTrip(trip);
    form.reset({
      name: trip.name,
      code: trip.code,
      basePrice: trip.basePrice,
      description: trip.description || "",
    });
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("確定要刪除此行程嗎？")) {
      deleteTripMutation.mutate(id);
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(parseFloat(amount));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50 font-noto">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">載入中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 font-noto">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">行程管理</h1>
            <p className="text-gray-600 mt-2">管理旅行社的所有行程資訊</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingTrip(null);
                form.reset();
              }}>
                <Plus className="h-4 w-4 mr-2" />
                新增行程
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingTrip ? "編輯行程" : "新增行程"}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>行程名稱</FormLabel>
                          <FormControl>
                            <Input placeholder="請輸入行程名稱" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>行程代碼</FormLabel>
                          <FormControl>
                            <Input placeholder="例如: KR-SEL-4D" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="basePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>基本價格</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="請輸入基本價格" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>行程描述</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="請輸入行程詳細描述"
                            rows={4}
                            {...field}
                            value={field.value || ''}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end space-x-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setDialogOpen(false)}
                    >
                      取消
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createTripMutation.isPending || updateTripMutation.isPending}
                    >
                      {editingTrip ? "更新" : "建立"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <MapPin className="h-5 w-5 mr-2" />
              行程列表
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>行程名稱</TableHead>
                  <TableHead>行程代碼</TableHead>
                  <TableHead>基本價格</TableHead>
                  <TableHead>描述</TableHead>
                  <TableHead className="w-32">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.map((trip) => (
                  <TableRow key={trip.id}>
                    <TableCell className="font-medium">{trip.name}</TableCell>
                    <TableCell>
                      <span className="bg-gray-100 px-2 py-1 rounded text-sm font-mono">
                        {trip.code}
                      </span>
                    </TableCell>
                    <TableCell>{formatCurrency(trip.basePrice)}</TableCell>
                    <TableCell className="max-w-xs truncate">
                      {trip.description || "無描述"}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(trip)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(trip.id)}
                          disabled={deleteTripMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {trips.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      目前沒有任何行程，請點擊"新增行程"開始建立
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}