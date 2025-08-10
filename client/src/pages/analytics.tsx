import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { TrendingUp, DollarSign, Users, Package, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navigation from "@/components/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Analytics() {
  const [selectedPeriod, setSelectedPeriod] = useState("last30days");
  const [regionFilter, setRegionFilter] = useState("all");
  const [tripFilter, setTripFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: orders = [] } = useQuery<any[]>({
    queryKey: ["/api/orders"],
  });

  const { data: trips = [] } = useQuery<any[]>({
    queryKey: ["/api/trips"],
  });

  const { data: stats } = useQuery<any>({
    queryKey: ["/api/stats"],
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  // 篩選訂單
  const filteredOrders = orders.filter((order: any) => {
    let include = true;
    
    // 日期篩選
    if (startDate && endDate) {
      const orderDate = new Date(order.createdAt);
      const start = new Date(startDate);
      const end = new Date(endDate);
      include = include && orderDate >= start && orderDate <= end;
    }
    
    // 地區篩選
    if (regionFilter !== "all") {
      include = include && order.region === regionFilter;
    }
    
    // 行程篩選
    if (tripFilter !== "all") {
      include = include && order.tripName === tripFilter;
    }
    
    // 來源篩選
    if (sourceFilter !== "all") {
      include = include && order.source === sourceFilter;
    }
    
    return include;
  });

  // 獲取唯一值用於篩選選項
  const uniqueRegions = [...new Set(orders.map((order: any) => order.region).filter(Boolean))];
  const uniqueTrips = [...new Set(orders.map((order: any) => order.tripName).filter(Boolean))];
  const uniqueSources = [...new Set(orders.map((order: any) => order.source).filter(Boolean))];

  // 使用篩選後的數據計算統計
  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const monthOrders = filteredOrders.filter((order: any) => {
      const orderDate = new Date(order.createdAt);
      return orderDate.getMonth() + 1 === month && orderDate.getFullYear() === new Date().getFullYear();
    });
    
    return {
      month: `${month}月`,
      revenue: monthOrders.reduce((sum, order) => sum + parseFloat(order.sellingPrice), 0),
      orders: monthOrders.length,
      profit: monthOrders.reduce((sum, order) => sum + parseFloat(order.profit), 0),
    };
  });

  // Trip popularity data
  const tripData = filteredOrders.reduce((acc: any[], order: any) => {
    const existing = acc.find(item => item.name === order.tripName);
    if (existing) {
      existing.value += 1;
      existing.revenue += parseFloat(order.sellingPrice);
    } else {
      acc.push({
        name: order.tripName,
        value: 1,
        revenue: parseFloat(order.sellingPrice),
      });
    }
    return acc;
  }, []);

  const COLORS = ['#1976D2', '#2E7D32', '#F57C00', '#7B1FA2', '#C2185B'];

  // Status distribution
  const statusData = orders.reduce((acc: any[], order: any) => {
    const existing = acc.find(item => item.name === order.status);
    if (existing) {
      existing.value += 1;
    } else {
      const statusLabels: any = {
        pending: '待確認',
        confirmed: '已確認',
        completed: '已完成',
        cancelled: '已取消'
      };
      acc.push({
        name: statusLabels[order.status] || order.status,
        value: 1,
      });
    }
    return acc;
  }, []);

  return (
    <div className="min-h-screen bg-secondary-50 font-noto">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-gray-900">報表分析</h1>
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="last7days">近7天</SelectItem>
              <SelectItem value="last30days">近30天</SelectItem>
              <SelectItem value="last90days">近90天</SelectItem>
              <SelectItem value="thisyear">今年</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 篩選器 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              資料篩選
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div>
                <Label htmlFor="start-date">開始日期</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="end-date">結束日期</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
              <div>
                <Label>地區</Label>
                <Select value={regionFilter} onValueChange={setRegionFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="選擇地區" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部地區</SelectItem>
                    {uniqueRegions.map((region) => (
                      <SelectItem key={region} value={region}>{region}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>行程</Label>
                <Select value={tripFilter} onValueChange={setTripFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="選擇行程" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部行程</SelectItem>
                    {uniqueTrips.map((trip) => (
                      <SelectItem key={trip} value={trip}>{trip}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>來源</Label>
                <Select value={sourceFilter} onValueChange={setSourceFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="選擇來源" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部來源</SelectItem>
                    {uniqueSources.map((source) => (
                      <SelectItem key={source} value={source}>{source}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button 
                  onClick={() => {
                    setRegionFilter("all");
                    setTripFilter("all");
                    setSourceFilter("all");
                    setStartDate("");
                    setEndDate("");
                  }}
                  variant="outline"
                  className="w-full"
                >
                  清除篩選
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-primary-100">
                  <Package className="h-6 w-6 text-primary-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">總訂單數</p>
                  <p className="text-2xl font-semibold text-gray-900">{filteredOrders.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-success-100">
                  <DollarSign className="h-6 w-6 text-success-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">總營收</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {formatCurrency(filteredOrders.reduce((sum, order) => sum + parseFloat(order.sellingPrice), 0))}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-warning-100">
                  <TrendingUp className="h-6 w-6 text-warning-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">總利潤</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {formatCurrency(filteredOrders.reduce((sum, order) => sum + parseFloat(order.profit), 0))}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-purple-100">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">平均利潤率</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {stats?.avgProfitMargin || 0}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Monthly Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle>月營收趨勢</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => formatCurrency(value)} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#1976D2" name="營收" strokeWidth={2} />
                  <Line type="monotone" dataKey="profit" stroke="#2E7D32" name="利潤" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Trip Popularity */}
          <Card>
            <CardHeader>
              <CardTitle>熱門行程</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={tripData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {tripData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Monthly Orders Chart */}
          <Card>
            <CardHeader>
              <CardTitle>月訂單數量</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="orders" fill="#1976D2" name="訂單數" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Order Status Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>訂單狀態分布</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}