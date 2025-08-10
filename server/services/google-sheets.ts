import { google } from "googleapis";
import { storage } from "../storage";
import type { Order, Trip } from "@shared/schema";

class GoogleSheetsService {
  private sheets: any;
  private auth: any;

  constructor() {
    this.initializeAuth();
  }

  private async initializeAuth() {
    try {
      // Use service account credentials from environment variables
      const credentials = {
        type: "service_account",
        project_id: process.env.GOOGLE_PROJECT_ID,
        private_key_id: process.env.GOOGLE_PRIVATE_KEY_ID,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        client_id: process.env.GOOGLE_CLIENT_ID,
        auth_uri: "https://accounts.google.com/o/oauth2/auth",
        token_uri: "https://oauth2.googleapis.com/token",
        auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
        client_x509_cert_url: process.env.GOOGLE_CLIENT_X509_CERT_URL
      };

      this.auth = new google.auth.GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });

      this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    } catch (error) {
      console.error('Google Sheets authentication failed:', error);
    }
  }

  async syncOrders(): Promise<{ message: string; ordersCount: number }> {
    if (!this.sheets) {
      throw new Error('Google Sheets not initialized');
    }

    const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
    if (!spreadsheetId) {
      throw new Error('Google Spreadsheet ID not configured');
    }

    try {
      const orders = await storage.getAllOrders();
      
      // Prepare data for sheets
      const values = [
        ['訂單編號', '客戶姓名', '聯絡電話', '電子郵件', '人數', '行程名稱', '行程代碼', '出發日期', '回程日期', '成本', '售價', '利潤', '利潤率', '狀態', '建立時間']
      ];

      orders.forEach(order => {
        values.push([
          order.id,
          order.customerName,
          order.customerPhone,
          order.customerEmail,
          order.passengerCount.toString(),
          order.tripName,
          order.tripCode,
          order.startDate,
          order.endDate,
          order.costPrice,
          order.sellingPrice,
          order.profit,
          order.profitMargin,
          order.status,
          order.createdAt?.toISOString() || ''
        ]);
      });

      // Clear existing data and update with new data
      await this.sheets.spreadsheets.values.clear({
        spreadsheetId,
        range: 'A:O'
      });

      await this.sheets.spreadsheets.values.update({
        spreadsheetId,
        range: 'A1',
        valueInputOption: 'RAW',
        requestBody: {
          values
        }
      });

      return {
        message: 'Orders synced successfully',
        ordersCount: orders.length
      };
    } catch (error) {
      console.error('Google Sheets sync error:', error);
      throw error;
    }
  }

  async readTripsFromSheet(): Promise<Trip[]> {
    if (!this.sheets) {
      throw new Error('Google Sheets not initialized');
    }

    const spreadsheetId = process.env.GOOGLE_TRIPS_SPREADSHEET_ID;
    if (!spreadsheetId) {
      throw new Error('Google Trips Spreadsheet ID not configured');
    }

    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId,
        range: 'A2:G' // Skip header row
      });

      const rows = response.data.values || [];
      return rows.map((row: string[], index: number) => ({
        id: (index + 1).toString(),
        name: row[0] || '',
        code: row[1] || '',
        baseCost: row[2] || '0',
        basePrice: row[3] || '0',
        duration: parseInt(row[4]) || 0,
        destination: row[5] || ''
      }));
    } catch (error) {
      console.error('Error reading trips from sheet:', error);
      throw error;
    }
  }
}

export const googleSheetsService = new GoogleSheetsService();
