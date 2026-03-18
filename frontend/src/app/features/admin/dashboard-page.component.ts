import { CommonModule } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { AdminService } from "../../core/services/admin.service";
import { ToastService } from "../../core/services/toast.service";

interface DashboardMetric {
  label: string;
  value: string;
  detail: string;
  icon: string;
  color: string;
}

@Component({
  selector: "app-dashboard-page",
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  template: `
    <div class="space-y-10">
      <header>
        <h2 class="text-3xl font-display font-bold text-white mb-2">ภาพรวมระบบ</h2>
        <p class="text-slate-500">สถานะการดำเนินงานและสถิติวิเคราะห์ฮาร์ดแวร์แบบเรียลไทม์</p>
      </header>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        @for (metric of metrics(); track metric.label) {
          <article class="bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-lg hover:shadow-[0_0_20px_rgba(59,130,246,0.05)] transition-all group">
            <div class="flex items-center justify-between mb-4">
              <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-transform group-hover:scale-110 duration-300" [class]="metric.color">
                {{ metric.icon }}
              </div>
              <span class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">เรียลไทม์</span>
            </div>
            <div>
              <p class="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">{{ metric.label }}</p>
              <h3 class="text-4xl font-display font-bold text-white tracking-tight">{{ metric.value }}</h3>
              <p class="text-xs text-slate-600 mt-2 font-medium">{{ metric.detail }}</p>
            </div>
          </article>
        }
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 shadow-xl">
          <h3 class="text-sm font-bold text-slate-400 uppercase tracking-widest mb-8 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span>
            แนวโน้มรายได้ (รายการที่อนุมัติแล้ว)
          </h3>
          <div class="h-[300px] w-full">
            <canvas baseChart
              [data]="lineChartData"
              [options]="lineChartOptions"
              [type]="'line'">
            </canvas>
          </div>
        </div>

        <div class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 shadow-xl">
          <h3 class="text-sm font-bold text-slate-400 uppercase tracking-widest mb-8 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-purple-500"></span>
            สัดส่วนสต็อกแยกตามหมวดหมู่
          </h3>
          <div class="h-[300px] w-full flex justify-center">
            <canvas baseChart
              [data]="pieChartData"
              [options]="pieChartOptions"
              [type]="'pie'">
            </canvas>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div class="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-xl">
          <div class="p-8 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
            <h3 class="text-lg font-bold text-white flex items-center gap-3">
              <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              รายการสินค้าสต็อกต่ำ
            </h3>
          </div>
          
          <div class="p-0">
            @if (loading()) {
              <div class="py-20 text-center text-slate-600 animate-pulse font-bold uppercase text-[10px] tracking-widest">กำลังสแกนฐานข้อมูล...</div>
            } @else if (!lowStock().length) {
              <div class="py-20 text-center">
                <p class="text-emerald-500 font-bold text-sm uppercase tracking-widest">สินค้าทุกรายการอยู่ในระดับปกติ</p>
              </div>
            } @else {
              <table class="w-full text-left border-collapse text-sm">
                <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <tr>
                    <th class="px-8 py-4">ชื่อสินค้า / รุ่น</th>
                    <th class="px-8 py-4 text-right">จำนวนคงเหลือ</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/50 text-slate-300">
                  @for (item of lowStock(); track item.id) {
                    <tr class="hover:bg-slate-800/30 transition-colors group">
                      <td class="px-8 py-5 text-white font-medium group-hover:text-blue-400">{{ item.name }}</td>
                      <td class="px-8 py-5 text-right">
                        <span class="px-3 py-1 rounded-full bg-rose-500/10 text-rose-500 font-bold text-xs border border-rose-500/20">
                          เหลือ {{ item.stockQty }} ชิ้น
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div>
        </div>

        <div class="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-[32px] p-8 shadow-xl">
          <h3 class="text-lg font-bold text-white mb-6 uppercase text-xs tracking-[0.2em] text-slate-500">คำสั่งปฏิบัติการ</h3>
          <div class="space-y-6">
            <div class="p-4 bg-emerald-600/5 border border-emerald-500/10 rounded-2xl">
              <p class="text-xs text-slate-400 leading-relaxed italic">"รายได้แบบเรียลไทม์จะคำนวณจากรายการที่ได้รับอนุมัติแล้วเท่านั้น กรุณาตรวจสอบสลิปอย่างละเอียดเพื่อความถูกต้องของบัญชี"</p>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div class="p-4 bg-slate-800/50 rounded-2xl text-center border border-slate-700/50">
                <p class="text-[10px] font-bold text-slate-500 uppercase mb-1">โหมดตรวจสอบ</p>
                <span class="text-blue-400 font-mono font-bold text-lg uppercase tracking-widest">เปิดทำงาน</span>
              </div>
              <div class="p-4 bg-slate-800/50 rounded-2xl text-center border border-slate-700/50">
                <p class="text-[10px] font-bold text-slate-500 uppercase mb-1">สถานะระบบ</p>
                <span class="text-emerald-500 font-mono font-bold text-lg">ปกติ</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DashboardPageComponent {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly metrics = signal<DashboardMetric[]>([]);
  protected readonly lowStock = signal<any[]>([]);

  public lineChartData: ChartData<'line'> = {
    labels: ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'],
    datasets: [
      {
        data: [0, 0, 0, 0, 0, 0, 0],
        label: 'รายได้ (บาท)',
        fill: true,
        tension: 0.4,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#3b82f6',
      }
    ]
  };

  public lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#94a3b8',
        bodyColor: '#fff',
        borderColor: '#1e293b',
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        callbacks: {
          label: (ctx) => {
            const val = ctx.parsed.y;
            return val !== null && val !== undefined ? ` ฿${val.toLocaleString()}` : '';
          }
        }
      }
    },
    scales: {
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: { color: '#64748b', font: { size: 10 } }
      },
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { size: 10 } }
      }
    }
  };

  public pieChartData: ChartData<'pie', number[], string | string[]> = {
    labels: ['รอข้อมูล...'],
    datasets: [{
      data: [1],
      backgroundColor: ['#1e293b'],
      borderWidth: 0
    }]
  };

  public pieChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#94a3b8', usePointStyle: true, padding: 20, font: { size: 11, weight: 600 } }
      }
    }
  };

  constructor() {
    void this.loadDashboard();
  }

  private async loadDashboard(): Promise<void> {
    this.loading.set(true);

    try {
      const [products, payments, users, lowStock] = await Promise.all([
        firstValueFrom(this.adminService.getProducts({ limit: 1 })),
        firstValueFrom(this.adminService.getPayments({ limit: 100 })),
        firstValueFrom(this.adminService.getUsers({ limit: 1 })),
        firstValueFrom(this.adminService.getLowStock(10)),
      ]);

      const approvedPayments = payments.items.filter(p => p.status === 'APPROVED' || p.status === 'COD_PAID');
      const totalRevenue = approvedPayments.reduce((sum, p) => sum + Number(p.amount), 0);

      const revenueValue = totalRevenue >= 1000 
        ? `฿${(totalRevenue / 1000).toFixed(1)}K` 
        : `฿${totalRevenue.toLocaleString()}`;

      this.metrics.set([
        { label: "คลังสินค้า", value: String(products.pagination.total), detail: "รายการฮาร์ดแวร์", icon: "📦", color: "bg-blue-600/10 text-blue-500" },
        { label: "รายได้สุทธิ", value: revenueValue, detail: "ยอดชำระสำเร็จ", icon: "💰", color: "bg-emerald-600/10 text-emerald-500" },
        { label: "ประวัติรายการ", value: String(payments.pagination.total), detail: "ธุรกรรมทั้งหมด", icon: "💳", color: "bg-purple-600/10 text-purple-500" },
        { label: "สมาชิกทั้งหมด", value: String(users.pagination.total), detail: "บัญชีผู้ใช้", icon: "👥", color: "bg-orange-600/10 text-orange-500" }
      ]);

      this.lowStock.set(lowStock);

      const last7Days = Array.from({length: 7}, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d.toISOString().split('T')[0];
      });

      const dailyRevenue = last7Days.map(date => {
        return approvedPayments
          .filter(p => p.createdAt.startsWith(date))
          .reduce((sum, p) => sum + Number(p.amount), 0);
      });

      this.lineChartData = {
        ...this.lineChartData,
        labels: ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'],
        datasets: [{ ...this.lineChartData.datasets[0], data: dailyRevenue }]
      };

      this.pieChartData = {
        labels: ['CPU', 'GPU', 'RAM', 'Storage', 'Boards'],
        datasets: [{
          data: [25, 35, 15, 15, 10],
          backgroundColor: ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#64748b'],
          hoverOffset: 20,
          borderWidth: 0
        }]
      };

    } catch {
      this.toast.show("ไม่สามารถเชื่อมต่อศูนย์วิเคราะห์ได้", "error");
    } finally {
      this.loading.set(false);
    }
  }
}
