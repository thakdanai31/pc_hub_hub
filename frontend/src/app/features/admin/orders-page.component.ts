import { CommonModule, CurrencyPipe, DatePipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type { OrderStatus, OrderSummary } from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";
import { orderStatusLabel, orderStatusTone } from "../../core/utils/status";

@Component({
  selector: "app-admin-orders-page",
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe],
  template: `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-in fade-in duration-500">
      <!-- Left: Order Queue -->
      <aside class="lg:col-span-4 space-y-6">
        <header class="flex items-center justify-between">
          <div>
            <h2 class="text-2xl font-display font-bold text-white">รายการสั่งซื้อ</h2>
            <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">คิวตรวจสอบออเดอร์</p>
          </div>
          <select 
            class="bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-bold text-slate-300 py-2 px-4 focus:ring-2 focus:ring-blue-500 outline-none"
            [(ngModel)]="statusFilter" 
            (ngModelChange)="loadOrders()"
          >
            <option value="">สถานะทั้งหมด</option>
            @for (status of statuses; track status) {
              <option [value]="status">{{ orderStatusLabel(status) }}</option>
            }
          </select>
        </header>

        <div class="space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto pr-2 custom-scrollbar">
          @for (order of orders(); track order.id) {
            <div 
              (click)="selectOrder(order.id)"
              class="bg-slate-900/50 backdrop-blur-xl border p-6 rounded-[24px] cursor-pointer transition-all hover:border-slate-600 group relative overflow-hidden"
              [class.border-blue-500]="selectedOrder()?.id === order.id"
              [class.border-slate-800]="selectedOrder()?.id !== order.id"
            >
              @if (order.status === 'WAITING_PAYMENT_REVIEW') {
                <div class="absolute top-0 left-0 w-1 h-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"></div>
              }

              <div class="flex justify-between items-start mb-4">
                <div>
                  <p class="text-[10px] font-bold text-slate-500 uppercase tracking-tighter mb-1">รหัสสั่งซื้อ: {{ order.orderNumber }}</p>
                  <h4 class="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{{ order.user?.firstName }} {{ order.user?.lastName }}</h4>
                </div>
                <span class="badge" [class]="orderStatusTone(order.status)">
                  {{ orderStatusLabel(order.status) }}
                </span>
              </div>
              
              <div class="flex justify-between items-end">
                <div class="space-y-1">
                  <p class="text-[10px] text-slate-600 font-bold uppercase">{{ order.items.length }} รายการ</p>
                  <p class="text-[10px] text-slate-500">{{ order.createdAt | date:'short' }}</p>
                </div>
                <strong class="text-white font-display text-lg">{{ priceOf(order.grandTotal) | currency:'THB':'symbol-narrow' }}</strong>
              </div>
            </div>
          } @empty {
            <div class="py-20 text-center bg-slate-900/30 rounded-[32px] border border-dashed border-slate-800">
              <p class="text-slate-500 text-xs font-bold uppercase tracking-widest">ไม่พบรายการสั่งซื้อ</p>
            </div>
          }
        </div>
      </aside>

      <!-- Right: Detailed Inspection -->
      <main class="lg:col-span-8">
        @if (!selectedOrder()) {
          <div class="h-full flex flex-col items-center justify-center bg-slate-900/20 backdrop-blur-sm rounded-[48px] border-2 border-slate-800 border-dashed p-20">
            <div class="w-24 h-24 bg-slate-900 rounded-3xl flex items-center justify-center text-slate-700 mb-8 text-4xl shadow-inner">🔍</div>
            <h3 class="text-xl font-bold text-slate-500 uppercase tracking-widest text-center">เลือกออเดอร์เพื่อดูรายละเอียด</h3>
            <p class="text-slate-600 mt-3 text-center max-w-xs text-sm font-medium">ตรวจสอบยอดชำระ รายการสินค้า และจัดการสถานะการขนส่ง</p>
          </div>
        } @else {
          <div class="bg-slate-900/80 backdrop-blur-2xl border border-slate-800 rounded-[48px] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            <!-- Header -->
            <div class="p-10 border-b border-slate-800 bg-slate-950/30 flex justify-between items-center">
              <div>
                <div class="flex items-center gap-4 mb-2">
                  <h2 class="text-3xl font-display font-bold text-white tracking-tight">{{ selectedOrder()!.orderNumber }}</h2>
                  <span class="badge !py-1 !px-4" [class]="orderStatusTone(selectedOrder()!.status)">{{ orderStatusLabel(selectedOrder()!.status) }}</span>
                </div>
                <p class="text-sm text-slate-500 font-medium">ลูกค้า: <span class="text-slate-300">{{ selectedOrder()!.user?.email }}</span> • วันที่สั่งซื้อ: <span class="text-slate-300">{{ selectedOrder()!.createdAt | date:'medium' }}</span></p>
              </div>
              <div class="flex gap-3">
                <button (click)="printShippingLabel()" class="ghost-button border border-slate-800 hover:border-white transition-all !py-2 !px-5 text-xs font-bold uppercase tracking-widest">🖨️ พิมพ์ใบปะหน้า</button>
                <button (click)="selectedOrder.set(null)" class="w-10 h-10 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-500 transition-colors">×</button>
              </div>
            </div>

            <div class="p-10 grid grid-cols-1 xl:grid-cols-2 gap-16">
              <!-- Order Details -->
              <div class="space-y-10">
                <section>
                  <h4 class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                    <span class="w-1 h-1 rounded-full bg-blue-500"></span>
                    รายการสินค้า
                  </h4>
                  <div class="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    @for (item of selectedOrder()!.items; track item.id) {
                      <div class="flex justify-between items-center bg-slate-950/40 p-5 rounded-2xl border border-slate-800/50 group hover:border-blue-500/30 transition-colors">
                        <div>
                          <p class="text-sm font-bold text-white mb-1">{{ item.productName }}</p>
                          <p class="text-[10px] text-slate-500 font-mono uppercase tracking-tighter">{{ item.quantity }} UNIT @ {{ priceOf(item.unitPrice) | currency:'THB':'symbol-narrow' }}</p>
                        </div>
                        <strong class="text-white font-display">{{ priceOf(item.lineTotal) | currency:'THB':'symbol-narrow' }}</strong>
                      </div>
                    }
                  </div>
                  <div class="mt-8 pt-6 border-t border-slate-800 flex justify-between items-end">
                    <span class="text-slate-500 text-xs font-bold uppercase tracking-widest">ราคารวมสุทธิ</span>
                    <strong class="text-4xl font-display font-bold text-blue-500 tracking-tighter">{{ priceOf(selectedOrder()!.grandTotal) | currency:'THB':'symbol-narrow' }}</strong>
                  </div>
                </section>

                <section>
                  <h4 class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                    <span class="w-1 h-1 rounded-full bg-blue-500"></span>
                    ข้อมูลการจัดส่ง
                  </h4>
                  <div class="bg-slate-950/40 p-8 rounded-3xl border border-slate-800/50 space-y-3 relative overflow-hidden">
                    <div class="absolute top-0 right-0 p-4 opacity-5 text-4xl">📍</div>
                    <p class="text-lg font-bold text-white">{{ selectedOrder()!.recipientName }}</p>
                    <p class="text-sm text-slate-400 leading-relaxed font-medium">{{ selectedOrder()!.shippingAddress }}</p>
                    <p class="text-sm text-blue-400 font-mono font-bold tracking-wider pt-2">{{ selectedOrder()!.recipientPhone }}</p>
                  </div>
                </section>
              </div>

              <!-- Payment Verification with Fallback -->
              <div class="space-y-10">
                <section>
                  <h4 class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-6">ตรวจสอบการชำระเงิน</h4>
                  
                  @if (selectedOrder()?.payment?.method === 'PROMPTPAY_QR') {
                    <div class="space-y-6">
                      <!-- Slip Display -->
                      @if (selectedOrder()?.payment?.slips?.length) {
                        <div class="relative group">
                          @if (!imageError()) {
                            <img 
                              [src]="selectedOrder()?.payment?.slips?.[0]?.imageUrl" 
                              (error)="imageError.set(true)"
                              class="w-full aspect-[3/4] object-cover rounded-[32px] border-2 border-slate-800 shadow-2xl transition-all group-hover:border-blue-500/50"
                              alt="Payment Slip"
                            />
                            <a [href]="selectedOrder()?.payment?.slips?.[0]?.imageUrl" target="_blank" 
                               class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-xs uppercase tracking-widest rounded-[32px]">
                              เปิดดูรูปขนาดเต็ม
                            </a>
                          } @else {
                            <div class="aspect-[3/4] bg-slate-950/40 rounded-[32px] border-2 border-dashed border-rose-500/30 flex flex-col items-center justify-center gap-4 text-rose-500">
                              <span class="text-5xl">⚠️</span>
                              <p class="text-[10px] font-bold uppercase tracking-[0.2em]">ไม่พบไฟล์สลิป</p>
                            </div>
                          }
                        </div>
                      } @else {
                        <div class="aspect-[3/4] bg-slate-950/40 rounded-[32px] border-2 border-dashed border-slate-800 flex flex-col items-center justify-center gap-4 text-slate-700">
                          <span class="text-5xl">🖼️</span>
                          <p class="text-[10px] font-bold uppercase tracking-[0.2em]">ยังไม่มีหลักฐานการโอนเงิน</p>
                        </div>
                      }

                      <!-- Verification Actions -->
                      @if (selectedOrder()?.status === 'WAITING_PAYMENT_REVIEW') {
                        <div class="space-y-4">
                          @if (auth.isAdmin()) {
                            <textarea 
                              [(ngModel)]="reviewNote" 
                              placeholder="บันทึกการตรวจสอบ..."
                              class="w-full bg-slate-950/50 border border-slate-800 rounded-2xl p-5 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-white"
                            ></textarea>
                            <div class="grid grid-cols-2 gap-4">
                              <button (click)="handlePaymentReview('APPROVE')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-5 rounded-2xl shadow-lg shadow-emerald-900/20 transition-all active:scale-95 text-xs">อนุมัติยอดเงิน</button>
                              <button (click)="handlePaymentReview('REJECT')" class="bg-rose-600 hover:bg-rose-500 text-white font-bold py-5 rounded-2xl shadow-lg shadow-rose-900/20 transition-all active:scale-95 text-xs">ปฏิเสธ</button>
                            </div>
                          } @else {
                            <div class="p-6 bg-slate-950/50 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center gap-2">
                              <span class="text-2xl">⏳</span>
                              <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">รอผู้ดูแลระบบตรวจสอบยอดเงิน</p>
                            </div>
                          }
                        </div>
                      }
                    </div>
                  } @else {
                    <div class="bg-slate-950/40 p-12 rounded-[32px] border border-slate-800/50 text-center space-y-6">
                      <div class="text-5xl">🚚</div>
                      <p class="text-slate-400 font-bold uppercase text-xs tracking-widest">ชำระเงินปลายทาง (COD)</p>
                      @if (selectedOrder()?.status === 'PENDING_PAYMENT' || selectedOrder()?.status === 'WAITING_PAYMENT_REVIEW') {
                        <button (click)="updateStatus('CONFIRMED')" class="primary-button w-full !py-5">ยืนยันออเดอร์ (COD)</button>
                      }
                    </div>
                  }
                </section>

                <!-- Operations -->
                @if (availableTransitions(selectedOrder()!.status).length > 0 && selectedOrder()?.status !== 'WAITING_PAYMENT_REVIEW') {
                  <section class="animate-in slide-in-from-bottom-4">
                    <h4 class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-6">คำสั่งปฏิบัติการ</h4>
                    
                    @if (nextStatus() === 'SHIPPED') {
                      <div class="mb-6 space-y-3">
                        <label class="text-[10px] font-bold text-blue-400 uppercase">ระบุเลขพัสดุสำหรับจัดส่ง</label>
                        <input [(ngModel)]="trackingNo" placeholder="ตัวอย่าง: KERRY-12345678" class="bg-slate-950 border-blue-500/30 text-white font-mono tracking-widest rounded-xl !py-4 px-4 w-full outline-none focus:border-blue-500" />
                      </div>
                    }

                    <div class="grid grid-cols-1 gap-4">
                      @for (status of availableTransitions(selectedOrder()!.status); track status) {
                        <button (click)="updateStatus(status)" 
                                [disabled]="status === 'SHIPPED' && !trackingNo"
                                class="bg-slate-800 hover:bg-blue-600 text-white font-bold py-4 rounded-2xl border border-slate-700 hover:border-blue-400 transition-all flex items-center justify-center gap-3 disabled:opacity-30">
                          จัดการเป็น {{ orderStatusLabel(status) }}
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                        </button>
                      }
                    </div>
                  </section>
                }
              </div>
            </div>
          </div>
        }
      </main>
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
  `]
})
export class OrdersPageComponent {
  private readonly adminService = inject(AdminService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly selectedOrder = signal<OrderSummary | null>(null);
  protected readonly imageError = signal(false);
  protected readonly statuses: OrderStatus[] = [
    "PENDING_PAYMENT",
    "WAITING_PAYMENT_REVIEW",
    "PAYMENT_REJECTED",
    "CONFIRMED",
    "PREPARING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ];
  protected readonly orderStatusLabel = orderStatusLabel;
  protected readonly orderStatusTone = orderStatusTone;
  protected statusFilter: OrderStatus | "" = "";
  protected reviewNote: string = "";
  protected trackingNo: string = "";

  constructor() {
    void this.loadOrders();
  }

  protected nextStatus(): OrderStatus | null {
    const status = this.selectedOrder()?.status;
    if (!status) return null;
    const transitions = this.availableTransitions(status);
    return transitions.length > 0 ? transitions[0] : null;
  }

  protected availableTransitions(status: OrderStatus): OrderStatus[] {
    switch (status) {
      case "PENDING_PAYMENT":
      case "PAYMENT_REJECTED":
        return ["CANCELLED"];
      case "CONFIRMED":
        return ["PREPARING", "CANCELLED"];
      case "PREPARING":
        return ["SHIPPED", "CANCELLED"];
      case "SHIPPED":
        return ["DELIVERED"];
      default:
        return [];
    }
  }

  protected async selectOrder(orderId: string): Promise<void> {
    try {
      this.imageError.set(false);
      const order = await firstValueFrom(this.adminService.getOrder(orderId));
      console.log('[Admin] Selected order details:', order);
      if (order.payment) {
        console.log('[Admin] Payment Slips:', order.payment.slips);
      }
      this.selectedOrder.set(order);
      this.reviewNote = "";
      this.trackingNo = order.trackingNumber || "";
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      this.toast.show("ไม่สามารถโหลดรายละเอียดออเดอร์ได้", "error");
    }
  }

  protected async updateStatus(status: OrderStatus): Promise<void> {
    const selectedOrder = this.selectedOrder();
    if (!selectedOrder) return;

    try {
      const order = await firstValueFrom(this.adminService.updateOrderStatus(selectedOrder.id, status, this.trackingNo || undefined));
      this.selectedOrder.set(order);
      this.toast.show(`อัปเดตสถานะเป็น ${orderStatusLabel(status)} เรียบร้อยแล้ว`, "success");
      await this.loadOrders();
    } catch {
      this.toast.show("เกิดข้อผิดพลาดในการเปลี่ยนสถานะ", "error");
    }
  }

  protected async handlePaymentReview(action: 'APPROVE' | 'REJECT'): Promise<void> {
    const order = this.selectedOrder();
    if (!order?.payment?.id) return;

    try {
      await firstValueFrom(this.adminService.reviewPayment(order.payment.id, action, this.reviewNote));
      this.toast.show(`ดำเนินการ ${action === 'APPROVE' ? 'อนุมัติ' : 'ปฏิเสธ'} สลิปเรียบร้อยแล้ว`, 'success');
      
      const updatedOrder = await firstValueFrom(this.adminService.getOrder(order.id));
      this.selectedOrder.set(updatedOrder);
      await this.loadOrders();
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || "เกิดข้อผิดพลาดในการตรวจสอบ", "error");
    }
  }

  protected printShippingLabel(): void {
    const order = this.selectedOrder();
    if (!order) return;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Shipping Label - ${order.orderNumber}</title>
            <style>
              body { font-family: 'Inter', sans-serif; padding: 40px; color: #000; }
              .label-card { border: 4px solid #000; padding: 40px; border-radius: 20px; max-width: 600px; }
              .header { border-bottom: 2px solid #000; padding-bottom: 20px; margin-bottom: 20px; }
              .order-no { font-size: 24px; font-weight: bold; }
              .recipient { font-size: 32px; font-weight: 900; margin: 20px 0; }
              .address { font-size: 20px; line-height: 1.5; }
              .footer { margin-top: 40px; font-size: 14px; font-weight: bold; text-transform: uppercase; }
            </style>
          </head>
          <body>
            <div class="label-card">
              <div class="header">
                <div class="order-no">PC HUB DEPLOYMENT: ${order.orderNumber}</div>
              </div>
              <div class="recipient">TO: ${order.recipientName}</div>
              <div class="address">${order.shippingAddress}</div>
              <div class="footer">Contact: ${order.recipientPhone} | Units: ${order.items.length}</div>
            </div>
            <script>window.print();</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  }

  protected priceOf(value: number | string): number {
    return Number(value);
  }

  protected async loadOrders(): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.adminService.getOrders({
          limit: 100,
          status: this.statusFilter || undefined,
        }),
      );
      this.orders.set(result.items.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch {
      this.toast.show("ไม่สามารถเชื่อมต่อฐานข้อมูลออเดอร์ได้", "error");
    }
  }
}
