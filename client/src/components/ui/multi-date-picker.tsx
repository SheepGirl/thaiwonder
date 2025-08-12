import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar, X, Plus } from "lucide-react";

interface MultiDatePickerProps {
  value: string[];
  onChange: (dates: string[]) => void;
  placeholder?: string;
}

export function MultiDatePicker({ value = [], onChange, placeholder = "選擇用車日期" }: MultiDatePickerProps) {
  const [inputDate, setInputDate] = useState("");

  const addDate = () => {
    if (inputDate && !value.includes(inputDate)) {
      const newDates = [...value, inputDate].sort();
      onChange(newDates);
      setInputDate("");
    }
  };

  const removeDate = (dateToRemove: string) => {
    const newDates = value.filter(date => date !== dateToRemove);
    onChange(newDates);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addDate();
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-TW', {
      month: '2-digit',
      day: '2-digit',
      weekday: 'short'
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          type="date"
          value={inputDate}
          onChange={(e) => setInputDate(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button 
          type="button"
          onClick={addDate}
          disabled={!inputDate || value.includes(inputDate)}
          size="sm"
          variant="outline"
        >
          <Plus className="h-4 w-4" />
          新增
        </Button>
      </div>

      {value.length > 0 && (
        <Card>
          <CardContent className="p-3">
            <div className="flex flex-wrap gap-2">
              {value.map((date) => (
                <Badge 
                  key={date} 
                  variant="secondary" 
                  className="flex items-center gap-1 px-2 py-1"
                >
                  <Calendar className="h-3 w-3" />
                  {formatDateDisplay(date)}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground ml-1"
                    onClick={() => removeDate(date)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
            <div className="text-xs text-muted-foreground mt-2">
              已選擇 {value.length} 個用車日期
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}