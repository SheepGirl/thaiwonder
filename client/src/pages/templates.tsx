import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Eye, Trash2, Copy, Download, Settings } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import Navigation from "@/components/navigation";

export default function TemplatesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    description: '',
    htmlTemplate: '',
    cssStyles: '',
    isDefault: false,
    isActive: true,
  });

  const { data: templates = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/templates"],
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/templates", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      setIsCreateDialogOpen(false);
      setNewTemplate({
        name: '',
        description: '',
        htmlTemplate: '',
        cssStyles: '',
        isDefault: false,
        isActive: true,
      });
      toast({
        title: "成功",
        description: "模板創建成功",
      });
    },
    onError: () => {
      toast({
        title: "錯誤",
        description: "模板創建失敗",
        variant: "destructive",
      });
    },
  });

  const updateTemplateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/templates/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      setIsEditDialogOpen(false);
      setEditingTemplate(null);
      toast({
        title: "成功",
        description: "模板更新成功",
      });
    },
    onError: () => {
      toast({
        title: "錯誤",
        description: "模板更新失敗",
        variant: "destructive",
      });
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/templates/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      toast({
        title: "成功",
        description: "模板刪除成功",
      });
    },
    onError: () => {
      toast({
        title: "錯誤",
        description: "模板刪除失敗",
        variant: "destructive",
      });
    },
  });

  const handleCreateTemplate = () => {
    createTemplateMutation.mutate(newTemplate);
  };

  const handleEditTemplate = (template: any) => {
    setEditingTemplate({ ...template });
    setIsEditDialogOpen(true);
  };

  const handleUpdateTemplate = () => {
    if (editingTemplate) {
      updateTemplateMutation.mutate({
        id: editingTemplate.id,
        data: editingTemplate,
      });
    }
  };

  const handleDeleteTemplate = (id: string) => {
    if (window.confirm("確定要刪除此模板嗎？")) {
      deleteTemplateMutation.mutate(id);
    }
  };

  const handlePreviewTemplate = (template: any) => {
    setSelectedTemplate(template);
    setIsPreviewDialogOpen(true);
  };

  const handleDuplicateTemplate = (template: any) => {
    setNewTemplate({
      name: `${template.name} (副本)`,
      description: template.description,
      htmlTemplate: template.htmlTemplate,
      cssStyles: template.cssStyles,
      isDefault: false,
      isActive: true,
    });
    setIsCreateDialogOpen(true);
  };

  const defaultHtmlTemplate = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>旅遊確認單</title>
    <style>
        {{CSS_STYLES}}
    </style>
</head>
<body>
    <div class="confirmation-document">
        <header class="header">
            <div class="company-info">
                <h1>{{COMPANY_NAME}}</h1>
                <p>{{COMPANY_ADDRESS}}</p>
                <p>電話：{{COMPANY_PHONE}} | 信箱：{{COMPANY_EMAIL}}</p>
                <p>{{LICENSE_NUMBER}} | {{INSURANCE_NUMBER}}</p>
            </div>
        </header>

        <div class="document-title">
            <h2>旅遊確認單</h2>
            <p>訂單編號：{{ORDER_ID}}</p>
        </div>

        <div class="customer-section">
            <h3>客戶資訊</h3>
            <table class="info-table">
                <tr>
                    <td>客戶姓名：</td>
                    <td>{{CUSTOMER_NAME}}</td>
                </tr>
                <tr>
                    <td>聯絡電話：</td>
                    <td>{{CUSTOMER_PHONE}}</td>
                </tr>
                <tr>
                    <td>電子信箱：</td>
                    <td>{{CUSTOMER_EMAIL}}</td>
                </tr>
            </table>
        </div>

        <div class="trip-section">
            <h3>行程資訊</h3>
            <table class="info-table">
                <tr>
                    <td>行程名稱：</td>
                    <td>{{TRIP_NAME}}</td>
                </tr>
                <tr>
                    <td>行程代碼：</td>
                    <td>{{TRIP_CODE}}</td>
                </tr>
                <tr>
                    <td>出發日期：</td>
                    <td>{{START_DATE}}</td>
                </tr>
                <tr>
                    <td>回程日期：</td>
                    <td>{{END_DATE}}</td>
                </tr>
                <tr>
                    <td>參加人數：</td>
                    <td>{{PASSENGER_COUNT}} 人</td>
                </tr>
                <tr>
                    <td>團費：</td>
                    <td>{{SELLING_PRICE}}</td>
                </tr>
            </table>
        </div>

        <div class="terms-section">
            <h3>取消條款</h3>
            <div class="terms-content">
                {{TERMS}}
            </div>
        </div>

        <div class="notes-section">
            <h3>注意事項</h3>
            <div class="notes-content">
                {{NOTES}}
            </div>
        </div>

        <footer class="footer">
            <p>感謝您選擇我們的服務，祝您旅途愉快！</p>
            <p>如有任何問題，請隨時與我們聯繫。</p>
        </footer>
    </div>
</body>
</html>`;

  const defaultCssStyles = `
    body {
        font-family: 'Microsoft JhengHei', Arial, sans-serif;
        margin: 0;
        padding: 20px;
        background-color: #f9f9f9;
    }

    .confirmation-document {
        max-width: 800px;
        margin: 0 auto;
        background: white;
        padding: 40px;
        border-radius: 8px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }

    .header {
        text-align: center;
        border-bottom: 2px solid #e2e8f0;
        padding-bottom: 20px;
        margin-bottom: 30px;
    }

    .company-info h1 {
        color: #1e40af;
        font-size: 28px;
        margin: 0 0 10px 0;
    }

    .company-info p {
        margin: 5px 0;
        color: #64748b;
    }

    .document-title {
        text-align: center;
        margin-bottom: 30px;
    }

    .document-title h2 {
        color: #1e293b;
        font-size: 24px;
        margin: 0 0 10px 0;
    }

    .customer-section, .trip-section, .terms-section, .notes-section {
        margin-bottom: 25px;
    }

    h3 {
        color: #1e40af;
        font-size: 18px;
        margin: 0 0 15px 0;
        border-left: 4px solid #3b82f6;
        padding-left: 12px;
    }

    .info-table {
        width: 100%;
        border-collapse: collapse;
    }

    .info-table td {
        padding: 8px 0;
        border-bottom: 1px solid #e2e8f0;
    }

    .info-table td:first-child {
        font-weight: bold;
        width: 120px;
        color: #374151;
    }

    .terms-content, .notes-content {
        background: #f8fafc;
        padding: 15px;
        border-radius: 6px;
        border-left: 4px solid #06b6d4;
        line-height: 1.6;
    }

    .footer {
        text-align: center;
        margin-top: 40px;
        padding-top: 20px;
        border-top: 1px solid #e2e8f0;
        color: #64748b;
    }

    .footer p {
        margin: 5px 0;
    }

    @media print {
        body {
            background-color: white;
            padding: 0;
        }
        
        .confirmation-document {
            box-shadow: none;
            padding: 20px;
        }
    }`;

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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-bold text-gray-900">確認單模板管理</CardTitle>
                <p className="text-gray-600 mt-1">自訂確認單的樣式和內容</p>
              </div>
              <Button onClick={() => setIsCreateDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                新增模板
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>模板名稱</TableHead>
                    <TableHead>描述</TableHead>
                    <TableHead>狀態</TableHead>
                    <TableHead>預設</TableHead>
                    <TableHead>更新時間</TableHead>
                    <TableHead className="text-center">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template: any) => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.name}</TableCell>
                      <TableCell>{template.description || '-'}</TableCell>
                      <TableCell>
                        <Badge variant={template.isActive ? "default" : "secondary"}>
                          {template.isActive ? "啟用" : "停用"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {template.isDefault && (
                          <Badge variant="outline" className="text-blue-600 border-blue-600">
                            預設
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(template.updatedAt).toLocaleDateString('zh-TW')}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePreviewTemplate(template)}
                            className="h-8 w-8 p-0"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditTemplate(template)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDuplicateTemplate(template)}
                            className="h-8 w-8 p-0"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteTemplate(template.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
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
          </CardContent>
        </Card>

        {/* 新增模板對話框 */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>新增確認單模板</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">模板名稱</Label>
                  <Input
                    id="name"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                    placeholder="輸入模板名稱"
                  />
                </div>
                <div>
                  <Label htmlFor="description">描述</Label>
                  <Input
                    id="description"
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                    placeholder="模板描述（可選）"
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newTemplate.isDefault}
                    onCheckedChange={(checked) => setNewTemplate({ ...newTemplate, isDefault: checked })}
                  />
                  <Label>設為預設模板</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={newTemplate.isActive}
                    onCheckedChange={(checked) => setNewTemplate({ ...newTemplate, isActive: checked })}
                  />
                  <Label>啟用模板</Label>
                </div>
              </div>

              <div>
                <Label htmlFor="htmlTemplate">HTML 模板</Label>
                <Textarea
                  id="htmlTemplate"
                  value={newTemplate.htmlTemplate || defaultHtmlTemplate}
                  onChange={(e) => setNewTemplate({ ...newTemplate, htmlTemplate: e.target.value })}
                  rows={15}
                  className="font-mono text-sm"
                  placeholder="HTML 模板內容"
                />
                <p className="text-sm text-gray-500 mt-1">
                  可用變數：{{COMPANY_NAME}}, {{ORDER_ID}}, {{CUSTOMER_NAME}}, {{TRIP_NAME}} 等
                </p>
              </div>

              <div>
                <Label htmlFor="cssStyles">CSS 樣式</Label>
                <Textarea
                  id="cssStyles"
                  value={newTemplate.cssStyles || defaultCssStyles}
                  onChange={(e) => setNewTemplate({ ...newTemplate, cssStyles: e.target.value })}
                  rows={10}
                  className="font-mono text-sm"
                  placeholder="CSS 樣式"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  取消
                </Button>
                <Button onClick={handleCreateTemplate} disabled={createTemplateMutation.isPending}>
                  {createTemplateMutation.isPending ? "創建中..." : "創建模板"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* 編輯模板對話框 */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>編輯確認單模板</DialogTitle>
            </DialogHeader>
            {editingTemplate && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="editName">模板名稱</Label>
                    <Input
                      id="editName"
                      value={editingTemplate.name}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="editDescription">描述</Label>
                    <Input
                      id="editDescription"
                      value={editingTemplate.description || ''}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, description: e.target.value })}
                    />
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={editingTemplate.isDefault}
                      onCheckedChange={(checked) => setEditingTemplate({ ...editingTemplate, isDefault: checked })}
                    />
                    <Label>設為預設模板</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={editingTemplate.isActive}
                      onCheckedChange={(checked) => setEditingTemplate({ ...editingTemplate, isActive: checked })}
                    />
                    <Label>啟用模板</Label>
                  </div>
                </div>

                <div>
                  <Label htmlFor="editHtmlTemplate">HTML 模板</Label>
                  <Textarea
                    id="editHtmlTemplate"
                    value={editingTemplate.htmlTemplate}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, htmlTemplate: e.target.value })}
                    rows={15}
                    className="font-mono text-sm"
                  />
                </div>

                <div>
                  <Label htmlFor="editCssStyles">CSS 樣式</Label>
                  <Textarea
                    id="editCssStyles"
                    value={editingTemplate.cssStyles || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, cssStyles: e.target.value })}
                    rows={10}
                    className="font-mono text-sm"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                    取消
                  </Button>
                  <Button onClick={handleUpdateTemplate} disabled={updateTemplateMutation.isPending}>
                    {updateTemplateMutation.isPending ? "更新中..." : "更新模板"}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* 預覽模板對話框 */}
        <Dialog open={isPreviewDialogOpen} onOpenChange={setIsPreviewDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>模板預覽</DialogTitle>
            </DialogHeader>
            {selectedTemplate && (
              <div className="space-y-4">
                <div className="border rounded-lg p-4 bg-white max-h-96 overflow-y-auto">
                  <div 
                    dangerouslySetInnerHTML={{ 
                      __html: selectedTemplate.htmlTemplate.replace('{{CSS_STYLES}}', selectedTemplate.cssStyles || '') 
                    }} 
                  />
                </div>
                <div className="flex justify-end">
                  <Button variant="outline" onClick={() => setIsPreviewDialogOpen(false)}>
                    關閉
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}