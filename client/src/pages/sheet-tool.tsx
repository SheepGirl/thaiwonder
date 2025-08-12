import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, FileText, Table } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";

export default function SheetToolPage() {
  const [sheetData, setSheetData] = useState("");
  const [sheetUrl, setSheetUrl] = useState("");
  const [tableData, setTableData] = useState<string[][]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handlePaste = async (e: React.ClipboardEvent) => {
    e.preventDefault();
    
    try {
      const items = e.clipboardData.items;
      let pastedData = '';
      
      // 優先處理HTML格式（保持表格結構）
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type === 'text/html') {
          const html = await new Promise<string>((resolve) => {
            item.getAsString(resolve);
          });
          pastedData = html;
          break;
        }
      }
      
      // 如果沒有HTML格式，使用純文字
      if (!pastedData) {
        pastedData = e.clipboardData.getData('text/plain');
      }
      
      setSheetData(pastedData);
      
      // 自動解析貼上的資料
      setTimeout(() => {
        if (pastedData.trim()) {
          parseSheetData();
        }
      }, 100);
      
    } catch (error) {
      toast({
        title: "貼上失敗",
        description: "無法讀取剪貼簿內容",
        variant: "destructive",
      });
    }
  };

  const parseSheetData = () => {
    if (!sheetData.trim()) {
      toast({
        title: "錯誤",
        description: "請輸入試算表資料",
        variant: "destructive",
      });
      return;
    }

    try {
      let rows: string[][] = [];
      
      // 檢查是否為HTML表格
      if (sheetData.includes('<table') || sheetData.includes('<tr')) {
        // 解析HTML表格
        const parser = new DOMParser();
        const doc = parser.parseFromString(sheetData, 'text/html');
        const table = doc.querySelector('table');
        
        if (table) {
          const tableRows = table.querySelectorAll('tr');
          rows = [];
          
          // 處理合併儲存格的表格
          const maxCols = Math.max(...Array.from(tableRows).map(row => {
            const cells = row.querySelectorAll('td, th');
            let colCount = 0;
            cells.forEach(cell => {
              colCount += parseInt(cell.getAttribute('colspan') || '1');
            });
            return colCount;
          }));
          
          tableRows.forEach(row => {
            const cells = row.querySelectorAll('td, th');
            const rowData: string[] = [];
            
            cells.forEach(cell => {
              const text = cell.textContent?.trim() || '';
              const colspan = parseInt(cell.getAttribute('colspan') || '1');
              
              // 添加主儲存格內容
              rowData.push(text);
              
              // 為合併的儲存格添加空白欄位
              for (let i = 1; i < colspan; i++) {
                rowData.push('');
              }
            });
            
            // 確保每行都有相同的欄位數
            while (rowData.length < maxCols) {
              rowData.push('');
            }
            
            rows.push(rowData);
          });
        } else {
          throw new Error('無效的HTML表格格式');
        }
      } else if (sheetData.includes('\t')) {
        // 解析TAB分隔的資料（Google試算表/Excel複製）
        rows = sheetData.trim().split('\n').map(row => 
          row.split('\t').map(cell => cell.trim())
        );
      } else if (sheetData.includes(',')) {
        // 解析CSV格式
        rows = sheetData.trim().split('\n').map(row => {
          // 處理CSV中的引號和逗號
          const cells: string[] = [];
          let currentCell = '';
          let inQuotes = false;
          
          for (let i = 0; i < row.length; i++) {
            const char = row[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              cells.push(currentCell.trim());
              currentCell = '';
            } else {
              currentCell += char;
            }
          }
          cells.push(currentCell.trim());
          return cells;
        });
      } else {
        // 解析空格分隔的資料
        rows = sheetData.trim().split('\n').map(row => 
          row.split(/\s+/).map(cell => cell.trim()).filter(cell => cell.length > 0)
        );
      }
      
      // 過濾空行
      rows = rows.filter(row => row.some(cell => cell.length > 0));
      
      setTableData(rows);
      
      toast({
        title: "成功",
        description: `試算表資料已解析完成 (${rows.length} 行 x ${rows[0]?.length || 0} 欄)`,
      });
    } catch (error) {
      toast({
        title: "錯誤",
        description: "無法解析試算表資料，請檢查格式是否正確",
        variant: "destructive",
      });
    }
  };

  const exportToJPG = async () => {
    if (tableData.length === 0) {
      toast({
        title: "錯誤",
        description: "請先解析試算表資料",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    
    // 顯示進度提示
    toast({
      title: "正在生成 JPG...",
      description: "請稍候，表格圖片生成中",
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒超時

      const response = await fetch('/api/export/sheet/jpg', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tableData }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorText;
        try {
          const responseText = await response.text();
          errorText = responseText || `HTTP ${response.status}`;
        } catch {
          errorText = `HTTP ${response.status}`;
        }
        throw new Error(`導出失敗 ${response.status}: ${errorText}`);
      }

      const contentType = response.headers.get('content-type');
      console.log('Response content type:', contentType);
      
      const blob = await response.blob();
      console.log('Blob received:', blob.size, 'bytes, type:', blob.type);
      
      // 檢查 blob 是否有效
      if (!blob || blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }
      
      // 更安全的下載方式
      const url = window.URL.createObjectURL(blob);
      const fileName = `sheet-export-${Date.now()}.jpg`;
      
      try {
        // 使用現代瀏覽器的下載API
        if (navigator.userAgent.includes('Chrome') && 'showSaveFilePicker' in window) {
          // Chrome的文件系統訪問API (如果支持)
          const fileHandle = await (window as any).showSaveFilePicker({
            suggestedName: fileName,
            types: [{
              description: 'JPEG images',
              accept: { 'image/jpeg': ['.jpg'] },
            }],
          }).catch(() => null);
          
          if (fileHandle) {
            const writable = await fileHandle.createWritable();
            await writable.write(blob);
            await writable.close();
            window.URL.revokeObjectURL(url);
            
            toast({
              title: "JPG 下載成功",
              description: `表格圖片已保存為 ${fileName}`,
            });
            return;
          }
        }
      } catch (e) {
        console.log('Modern download API not available, using fallback');
      }
      
      // 傳統下載方式（備用）
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = fileName;
      a.target = '_blank'; // 在部署環境中可能有幫助
      
      document.body.appendChild(a);
      
      // 使用用戶事件觸發下載
      a.click();
      
      // 清理（延遲更長時間確保下載完成）
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        if (document.body.contains(a)) {
          document.body.removeChild(a);
        }
      }, 1000);

      toast({
        title: "JPG 下載成功",
        description: `表格圖片 ${fileName} 已開始下載`,
      });
    } catch (error: any) {
      console.error('JPG export error:', error);
      console.error('Error details:', {
        name: error?.name,
        message: error?.message,
        stack: error?.stack
      });
      
      let errorMessage = "無法下載 JPG 檔案，請稍後再試";
      if (error?.name === 'AbortError') {
        errorMessage = "請求超時，請重試";
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "JPG 下載失敗",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const exportToExcel = async () => {
    if (tableData.length === 0) {
      toast({
        title: "錯誤",
        description: "請先解析試算表資料",
        variant: "destructive",
      });
      return;
    }

    try {
      const xlsx = await import('xlsx');
      const workbook = xlsx.utils.book_new();
      const worksheet = xlsx.utils.aoa_to_sheet(tableData);
      xlsx.utils.book_append_sheet(workbook, worksheet, '試算表資料');
      xlsx.writeFile(workbook, `sheet-data-${Date.now()}.xlsx`);
      
      toast({
        title: "成功",
        description: "Excel 檔案已下載",
      });
    } catch (error) {
      toast({
        title: "錯誤",
        description: "Excel 導出失敗",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-primary-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-2xl">✈</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">泰玩客 - 試算表工具</h1>
                <p className="text-gray-600">直接從 Google 試算表複製貼上資料，支援表格格式並導出為 JPG 或 Excel</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 輸入區域 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Table className="h-5 w-5" />
                  資料輸入
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="sheetUrl">Google 試算表連結 (選填)</Label>
                  <Input
                    id="sheetUrl"
                    placeholder="https://docs.google.com/spreadsheets/..."
                    value={sheetUrl}
                    onChange={(e) => setSheetUrl(e.target.value)}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    可貼上 Google 試算表連結作為參考
                  </p>
                </div>

                <div>
                  <Label htmlFor="sheetData">試算表資料</Label>
                  <Textarea
                    id="sheetData"
                    placeholder="請從 Google 試算表選取資料後直接複製貼上（Ctrl+C → Ctrl+V）..."
                    value={sheetData}
                    onChange={(e) => setSheetData(e.target.value)}
                    onPaste={handlePaste}
                    rows={12}
                    className="font-mono text-sm"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    支援格式：1) Google 試算表直接貼上 2) Excel 表格 3) CSV 格式 4) HTML 表格
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button onClick={parseSheetData} className="flex-1">
                    解析資料
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 預覽和導出 */}
            <Card>
              <CardHeader>
                <CardTitle>資料預覽與導出</CardTitle>
              </CardHeader>
              <CardContent>
                {tableData.length > 0 ? (
                  <div className="space-y-4">
                    <div className="border rounded-lg overflow-hidden">
                      <div className="max-h-64 overflow-auto">
                        <table className="w-full text-sm">
                          <tbody>
                            {tableData.map((row, rowIndex) => (
                              <tr key={rowIndex} className={rowIndex === 0 ? "bg-gray-50" : ""}>
                                {row.map((cell, cellIndex) => (
                                  <td
                                    key={cellIndex}
                                    className="border-r border-b px-2 py-1 text-xs"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="text-sm text-gray-600">
                      共 {tableData.length} 行，{tableData[0]?.length || 0} 欄
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={exportToJPG}
                        disabled={isProcessing}
                        className="flex-1"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        {isProcessing ? "處理中..." : "導出 JPG"}
                      </Button>
                      <Button
                        onClick={exportToExcel}
                        variant="outline"
                        className="flex-1"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        導出 Excel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Table className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>請先輸入並解析試算表資料</p>
                    <p className="text-sm mt-2">
                      從 Google 試算表複製資料後貼上左側輸入框
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 使用說明 */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>使用說明</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <h4 className="font-semibold mb-2">步驟 1: 複製 Google 試算表資料</h4>
                  <ul className="space-y-1 text-gray-600">
                    <li>• 開啟 Google 試算表</li>
                    <li>• 選取要導出的資料範圍</li>
                    <li>• 按 Ctrl+C 複製（保持表格格式）</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">步驟 2: 貼上並導出</h4>
                  <ul className="space-y-1 text-gray-600">
                    <li>• 在左側輸入框按 Ctrl+V 直接貼上</li>
                    <li>• 系統會自動解析表格格式</li>
                    <li>• 選擇 JPG 或 Excel 格式導出</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}