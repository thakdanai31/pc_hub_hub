import { CommonModule, CurrencyPipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type {
  PaymentDetail,
  PaymentMethod,
  PaymentStatus,
} from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";
import {
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
} from "../../core/utils/status";

@Component({
  selector: "app-payments-page",
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
  template: `
    <div class="space-y-10 animate-in fade-in duration-500">
      <header class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 class="text-3xl font-display font-bold text-white mb-2">ตรวจสอบการชำระเงิน</h2>
          <p class="text-slate-500 text-sm">ตรวจสอบสลิปโอนเงินและอนุมัติการสั่งซื้อฮาร์ดแวร์</p>
        </div>
        
        <div class="flex flex-wrap gap-4 w-full md:w-auto">
          <select class="bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-bold text-slate-300 py-2.5 px-4 focus:ring-2 focus:ring-blue-500 outline-none" 
                  [(ngModel)]="statusFilter" (ngModelChange)="loadPayments()">
            <option value="">สถานะทั้งหมด</option>
            @for (status of statuses; track status) {
              <option [value]="status">{{ paymentStatusLabel(status) }}</option>
            }
          </select>
          <select class="bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-bold text-slate-300 py-2.5 px-4 focus:ring-2 focus:ring-blue-500 outline-none"
                  [(ngModel)]="methodFilter" (ngModelChange)="loadPayments()">
            <option value="">ทุกช่องทาง</option>
            <option value="PROMPTPAY_QR">พร้อมเพย์ QR</option>
            <option value="COD">เก็บเงินปลายทาง</option>
          </select>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <!-- รายการธุรกรรม -->
        <div class="lg:col-span-7">
          <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl">
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                <tr>
                  <th class="px-8 py-5">รหัสสั่งซื้อ / ลูกค้า</th>
                  <th class="px-8 py-5">ช่องทาง</th>
                  <th class="px-8 py-5">ยอดชำระ</th>
                  <th class="px-8 py-5 text-right">สถานะ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/50">
                @for (payment of payments(); track payment.id) {
                  <tr (click)="selectPayment(payment.id)" 
                      class="group hover:bg-slate-800/30 transition-all cursor-pointer"
                      [class.bg-blue-600/5]="selectedPayment()?.id === payment.id">
                    <td class="px-8 py-6">
                      <div class="flex flex-col">
                        <span class="text-white font-bold text-sm mb-1 group-hover:text-blue-400">{{ payment.order.orderNumber }}</span>
                        <span class="text-[10px] text-slate-500 font-mono">{{ payment.order.user?.email }}</span>
                      </div>
                    </td>
                    <td class="px-8 py-6">
                      <span class="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{{ paymentMethodLabel(payment.method) }}</span>
                    </td>
                    <td class="px-8 py-6">
                      <strong class="text-white text-sm">{{ priceOf(payment.amount) | currency:'THB':'symbol-narrow' }}</strong>
                    </td>
                    <td class="px-8 py-6 text-right">
                      <span class="badge text-[9px]" [class]="paymentStatusTone(payment.status)">
                        {{ paymentStatusLabel(payment.status) }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- รายละเอียดและการตรวจสอบ -->
        <div class="lg:col-span-5">
          @if (!selectedPayment()) {
            <div class="h-full flex flex-col items-center justify-center bg-slate-900/20 backdrop-blur-sm rounded-[40px] border-2 border-slate-800 border-dashed p-20">
              <span class="text-5xl mb-6">💳</span>
              <p class="text-slate-500 font-bold uppercase text-[10px] tracking-widest text-center">เลือกรายการเพื่อตรวจสอบสลิป</p>
            </div>
          } @else {
            <div class="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl space-y-8 sticky top-28 animate-in fade-in slide-in-from-right-4 duration-300">
              <header class="border-b border-slate-800 pb-6 flex justify-between items-start">
                <div>
                  <h3 class="text-xl font-bold text-white mb-1">{{ selectedPayment()!.order.orderNumber }}</h3>
                  <p class="text-xs text-slate-500">{{ selectedPayment()!.order.user?.email }}</p>
                </div>
                <button (click)="selectedPayment.set(null)" class="text-slate-600 hover:text-white transition-colors text-xl">×</button>
              </header>

              <!-- Slip Display with Fallback -->
              <div class="space-y-4">
                <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">หลักฐานการโอนเงิน</p>
                @if (selectedPayment()!.slips.length) {
                  <div class="relative group">
                    @if (!imageError()) {
                      <img 
                        [src]="selectedPayment()?.slips?.[0]?.imageUrl || ''" 
                        (error)="imageError.set(true)"
                        class="w-full aspect-[3/4] object-cover rounded-3xl border-2 border-slate-800 shadow-2xl transition-all group-hover:border-blue-500/50" 
                      />
                      <a [href]="selectedPayment()?.slips?.[0]?.imageUrl || '#'" target="_blank" 
                         class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-[10px] uppercase tracking-widest rounded-3xl">
                        ดูรูปภาพขนาดเต็ม
                      </a>
                    } @else {
                      <div class="aspect-[3/4] bg-slate-950/50 rounded-3xl border-2 border-dashed border-rose-500/30 flex flex-col items-center justify-center gap-4 text-rose-500">
                        <span class="text-5xl">⚠️</span>
                        <p class="text-[10px] font-bold uppercase tracking-widest">ไม่พบไฟล์รูปภาพสลิป</p>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="aspect-video bg-slate-950/40 rounded-3xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center gap-3 text-slate-700">
                    <span class="text-4xl">📥</span>
                    <p class="text-[10px] font-bold uppercase">รอการอัปโหลดสลิป</p>
                  </div>
                }
              </div>

              <!-- Actions -->
              <div class="space-y-4">
                @if (selectedPayment()!.status === "WAITING_REVIEW" || selectedPayment()!.status === "COD_PENDING") {
                  @if (auth.isAdmin()) {
                    <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">บันทึกการตรวจสอบ</label>
                    <textarea class="bg-slate-950 border-slate-800 text-sm w-full p-4 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" rows="3" [(ngModel)]="reviewNote" placeholder="ระบุเหตุผลกรณีปฏิเสธ หรือบันทึกเพิ่มเติม..."></textarea>
                    
                    <div class="grid grid-cols-1 gap-3 pt-2">
                      @if (selectedPayment()!.status === "WAITING_REVIEW") {
                        <button (click)="reviewPayment('APPROVE')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-900/20 transition-all active:scale-95">อนุมัติการชำระเงิน</button>
                        <button (click)="reviewPayment('REJECT')" class="bg-rose-600/10 text-rose-500 border border-rose-500/20 hover:bg-rose-600 hover:text-white font-bold py-4 rounded-2xl transition-all active:scale-95">ปฏิเสธ</button>
                      }

                      @if (selectedPayment()!.status === "COD_PENDING") {
                        <button (click)="markCodPaid()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-900/20 transition-all active:scale-95">ได้รับเงินแล้ว (COD)</button>
                      }
                    </div>
                  } @else {
                    <div class="p-6 bg-slate-950/50 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center gap-2">
                      <span class="text-2xl">⏳</span>
                      <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">รอผู้ดูแลระบบตรวจสอบยอดเงิน</p>
                    </div>
                  }
                } @else {
                  @if (selectedPayment()?.reviewNote) {
                    <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">บันทึกจากผู้ดูแลระบบ</label>
                    <div class="p-4 bg-slate-950/50 rounded-2xl border border-slate-800">
                      <p class="text-sm text-slate-300">{{ selectedPayment()!.reviewNote }}</p>
                    </div>
                  }
                }
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class PaymentsPageComponent {
  private readonly adminService = inject(AdminService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly payments = signal<PaymentDetail[]>([]);
  protected readonly selectedPayment = signal<PaymentDetail | null>(null);
  protected readonly imageError = signal(false);
  protected readonly statuses: PaymentStatus[] = [
    "AWAITING_SLIP",
    "WAITING_REVIEW",
    "APPROVED",
    "REJECTED",
    "COD_PENDING",
    "COD_PAID",
    "CANCELLED",
  ];
  protected statusFilter: PaymentStatus | "" = "";
  protected methodFilter: PaymentMethod | "" = "";
  protected reviewNote = "";
  protected readonly paymentMethodLabel = paymentMethodLabel;
  protected readonly paymentStatusLabel = paymentStatusLabel;
  protected readonly paymentStatusTone = paymentStatusTone;

  constructor() {
    void this.loadPayments();
  }

  protected async selectPayment(paymentId: string): Promise<void> {
    try {
      this.imageError.set(false);
      const payment = await firstValueFrom(this.adminService.getPayment(paymentId));
      this.selectedPayment.set(payment);
      this.reviewNote = payment.reviewNote ?? "";
      
      console.log('[Admin] Slip Image URL:', payment.slips?.[0]?.imageUrl);
      
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      this.toast.show("ไม่สามารถโหลดรายละเอียดการเงินได้", "error");
    }
  }

  protected async reviewPayment(action: "APPROVE" | "REJECT"): Promise<void> {
    const payment = this.selectedPayment();
    if (!payment) return;

    try {
      const updated = await firstValueFrom(
        this.adminService.reviewPayment(payment.id, action, this.reviewNote || undefined),
      );
      this.selectedPayment.set(updated);
      this.toast.show(`ดำเนินการ ${action === 'APPROVE' ? 'อนุมัติ' : 'ปฏิเสธ'} เรียบร้อยแล้ว`, "success");
      await this.loadPayments();
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || "เกิดข้อผิดพลาดในการตรวจสอบ", "error");
    }
  }

  protected async markCodPaid(): Promise<void> {
    const payment = this.selectedPayment();
    if (!payment) return;

    try {
      const updated = await firstValueFrom(
        this.adminService.markCodPaid(payment.id, this.reviewNote || undefined),
      );
      this.selectedPayment.set(updated);
      this.toast.show("อัปเดตสถานะ COD เรียบร้อยแล้ว", "success");
      await this.loadPayments();
    } catch {
      this.toast.show("ไม่สามารถอัปเดตสถานะได้", "error");
    }
  }

  protected priceOf(value: number | string): number {
    return Number(value);
  }

  protected async loadPayments(): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.adminService.getPayments({
          limit: 100,
          status: this.statusFilter || undefined,
          method: this.methodFilter || undefined,
        }),
      );
      this.payments.set(result.items.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch {
      this.toast.show("ไม่สามารถโหลดข้อมูลการชำระเงินได้", "error");
    }
  }
}
