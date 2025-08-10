import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, User, Phone, Mail, Calendar, Eye, ShoppingBag, FileText } from "lucide-react";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Customers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  const handleExportExcel = async () => {
    try {
      const xlsx = await import('xlsx');
      const workbook = xlsx.utils.book_new();
      
      const worksheetData = filteredCustomers.map(customer => ({
        '客戶姓名': customer.name,
        '電子郵件': customer.email,
        '聯絡電話': customer.phone,
        '總訂單數': customer.orders.length,
        '總消費金額': customer.totalSpent,
        '最後訂單日期': new Date(customer.lastOrder).toLocaleDateString('zh-TW')
      }));

      const worksheet = xlsx.utils.json_to_sheet(worksheetData);
      xlsx.utils.book_append_sheet(workbook, worksheet, '客戶資料');
      xlsx.writeFile(workbook, `customers-${Date.now()}.xlsx`);
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  const { data: orders = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/orders"],
  });

  // Extract unique customers from orders
  const customers = orders.reduce((acc: any[], order: any) => {
    const existingCustomer = acc.find(c => c.email === order.customerEmail);
    if (existingCustomer) {
      existingCustomer.orders.push(order);
      existingCustomer.totalSpent += parseFloat(order.sellingPrice);
    } else {
      acc.push({
        name: order.customerName,
        phone: order.customerPhone,
        email: order.customerEmail,
        orders: [order],
        totalSpent: parseFloat(order.sellingPrice),
        lastOrder: order.createdAt,
      });
    }
    return acc;
  }, []);

  const filteredCustomers = customers.filter((customer: any) => 
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone.includes(searchTerm)
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-TW', {
      style: 'currency',
      currency: 'TWD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('zh-TW');
  };

  return (
    <div className="min-h-screen bg-secondary-50 font-noto">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-900">客戶資料管理</h1>
              <div className="relative w-80">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="搜尋客戶姓名、電話或信箱..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-primary-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <User className="h-8 w-8 text-primary-600" />
                  <div className="ml-3">
                    <p className="text-sm font-medium text-primary-600">總客戶數</p>
                    <p className="text-2xl font-semibold text-primary-900">{customers.length}</p>
                  </div>
                </div>
              </div>
              <div className="bg-success-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <Calendar className="h-8 w-8 text-success-600" />
                  <div className="ml-3">
                    <p className="text-sm font-medium text-success-600">本月新客戶</p>
                    <p className="text-2xl font-semibold text-success-900">
                      {customers.filter((c: any) => 
                        new Date(c.lastOrder).getMonth() === new Date().getMonth()
                      ).length}
                    </p>
                  </div>
                </div>
              </div>
              <div className="bg-warning-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <Phone className="h-8 w-8 text-warning-600" />
                  <div className="ml-3">
                    <p className="text-sm font-medium text-warning-600">回頭客</p>
                    <p className="text-2xl font-semibold text-warning-900">
                      {customers.filter((c: any) => c.orders.length > 1).length}
                    </p>
                  </div>
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="flex items-center">
                  <Mail className="h-8 w-8 text-purple-600" />
                  <div className="ml-3">
                    <p className="text-sm font-medium text-purple-600">平均消費</p>
                    <p className="text-2xl font-semibold text-purple-900">
                      {formatCurrency(
                        customers.length > 0 
                          ? customers.reduce((sum: number, c: any) => sum + c.totalSpent, 0) / customers.length
                          : 0
                      )}
                    </p>
                  </div>
                </div>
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
                        <TableHead>客戶姓名</TableHead>
                        <TableHead>聯絡電話</TableHead>
                        <TableHead>電子郵件</TableHead>
                        <TableHead>訂單數量</TableHead>
                        <TableHead>總消費金額</TableHead>
                        <TableHead>最後訂單</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCustomers.map((customer: any, index: number) => (
                        <TableRow key={index} className="hover:bg-gray-50">
                          <TableCell className="font-medium">{customer.name}</TableCell>
                          <TableCell>{customer.phone}</TableCell>
                          <TableCell>{customer.email}</TableCell>
                          <TableCell>
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-primary-100 text-primary-800">
                              {customer.orders.length} 筆
                            </span>
                          </TableCell>
                          <TableCell className="font-medium text-success-600">
                            {formatCurrency(customer.totalSpent)}
                          </TableCell>
                          <TableCell>{formatDate(customer.lastOrder)}</TableCell>
                          <TableCell>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => setSelectedCustomer(customer)}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  查看
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-4xl">
                                <DialogHeader>
                                  <DialogTitle className="flex items-center">
                                    <User className="h-5 w-5 mr-2" />
                                    {customer.name} 的購買記錄
                                  </DialogTitle>
                                </DialogHeader>
                                <div className="mt-4">
                                  <div className="grid grid-cols-3 gap-4 mb-6">
                                    <div className="text-center p-4 bg-primary-50 rounded-lg">
                                      <div className="text-2xl font-bold text-primary-600">{customer.orders.length}</div>
                                      <div className="text-sm text-primary-600">總訂單數</div>
                                    </div>
                                    <div className="text-center p-4 bg-success-50 rounded-lg">
                                      <div className="text-2xl font-bold text-success-600">{formatCurrency(customer.totalSpent)}</div>
                                      <div className="text-sm text-success-600">總消費金額</div>
                                    </div>
                                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                                      <div className="text-2xl font-bold text-purple-600">{formatCurrency(customer.totalSpent / customer.orders.length)}</div>
                                      <div className="text-sm text-purple-600">平均消費</div>
                                    </div>
                                  </div>
                                  <div className="space-y-4">
                                    <h4 className="font-semibold flex items-center">
                                      <ShoppingBag className="h-4 w-4 mr-2" />
                                      購買記錄
                                    </h4>
                                    <div className="max-h-96 overflow-y-auto">
                                      <Table>
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead>訂單編號</TableHead>
                                            <TableHead>行程名稱</TableHead>
                                            <TableHead>出發日期</TableHead>
                                            <TableHead>金額</TableHead>
                                            <TableHead>狀態</TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {customer.orders.map((order: any) => (
                                            <TableRow key={order.id}>
                                              <TableCell className="font-mono text-sm">{order.id}</TableCell>
                                              <TableCell>{order.tripName}</TableCell>
                                              <TableCell>{formatDate(order.startDate)}</TableCell>
                                              <TableCell className="font-medium text-success-600">
                                                {formatCurrency(parseFloat(order.sellingPrice))}
                                              </TableCell>
                                              <TableCell>
                                                <Badge variant={
                                                  order.status === 'completed' ? 'default' : 
                                                  order.status === 'confirmed' ? 'secondary' : 'outline'
                                                }>
                                                  {order.status === 'pending' ? '待確認' :
                                                   order.status === 'confirmed' ? '已確認' :
                                                   order.status === 'completed' ? '已完成' : '已取消'}
                                                </Badge>
                                              </TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </div>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {filteredCustomers.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    {searchTerm ? "找不到符合條件的客戶" : "尚無客戶資料"}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}