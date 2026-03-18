import { CommonModule, CurrencyPipe, DatePipe } from "@angular/common";
import { Component, inject, signal, computed } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import type { OrderStatus, OrderSummary } from "../../core/models/domain.models";
import { CustomerService } from "../../core/services/customer.service";
import { ToastService } from "../../core/services/toast.service";
import { orderStatusLabel, orderStatusTone } from "../../core/utils/status";

@Component({
  selector: "app-orders-page",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CurrencyPipe, DatePipe],
  template: `
    <div class="space-y-10">
      <header class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 class="text-4xl font-display font-bold text-white mb-2">รายการสั่งซื้อของฉัน</h1>
          <p class="text-slate-500">ติดตามสถานะการจัดส่งและประวัติการสั่งซื้อของคุณ</p>
        </div>
        
        <!-- Spend Summary (VIP View) -->
        <div class="bg-blue-600/10 border border-blue-500/20 rounded-2xl p-4 flex items-center gap-6">
          <div class="flex flex-col">
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">ยอดรวมการลงทุนทั้งหมด</span>
            <strong class="text-2xl font-display font-bold text-white">{{ totalSpent() | currency:'THB':'symbol-narrow' }}</strong>
          </div>
          <div class="w-[1px] h-10 bg-slate-800"></div>
          <div class="flex flex-col">
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">จำนวนรายการ</span>
            <strong class="text-2xl font-display font-bold text-blue-400">{{ orders().length }}</strong>
          </div>
        </div>

        <div class="w-full md:w-auto">
          <label class="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">กรองตามสถานะ</label>
          <select 
            class="bg-slate-900 border border-slate-800 rounded-xl text-sm font-bold text-slate-300 py-2.5 px-4 w-full md:w-64 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            name="status" [(ngModel)]="statusFilter" (ngModelChange)="loadOrders()"
          >
            <option value="">ประวัติทั้งหมด</option>
            @for (status of statuses; track status) {
              <option [value]="status">{{ orderStatusLabel(status) }}</option>
            }
          </select>
        </div>
      </header>

      @if (loading()) {
        <div class="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
          <div class="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p class="text-sm font-bold uppercase tracking-widest">กำลังดึงข้อมูลประวัติการสั่งซื้อ...</p>
        </div>
      } @else if (!orders().length) {
        <div class="bg-slate-900 border border-slate-800 rounded-[40px] p-20 text-center shadow-xl">
          <div class="text-5xl mb-6 opacity-20">📦</div>
          <h3 class="text-xl font-bold text-white mb-2">ไม่พบรายการสั่งซื้อของคุณ</h3>
          <p class="text-slate-500 mb-8 max-w-xs mx-auto text-sm leading-relaxed">คุณยังไม่มีรายการสั่งซื้อในขณะนี้ ลองเลือกชมสินค้าเพื่อเริ่มสร้างคอมพิวเตอร์ในฝันของคุณ</p>
          <a routerLink="/" class="primary-button inline-flex items-center gap-3 !px-10 font-bold">
            เลือกชมสินค้า
          </a>
        </div>
      } @else {
        <div class="grid grid-cols-1 gap-6">
          @for (order of orders(); track order.id) {
            <article class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 hover:border-slate-700 transition-all group shadow-lg hover:shadow-2xl">
              <div class="flex flex-col lg:flex-row justify-between gap-8">
                <!-- Order Identity -->
                <div class="space-y-4 flex-1">
                  <div class="flex items-center gap-4">
                    <span class="px-3 py-1 bg-slate-800 rounded-lg text-[10px] font-mono font-bold text-blue-400 border border-slate-700">
                      {{ order.orderNumber }}
                    </span>
                    <span class="badge" [class]="orderStatusTone(order.status)">
                      {{ orderStatusLabel(order.status) }}
                    </span>
                  </div>
                  <h2 class="text-2xl font-display font-bold text-white group-hover:text-blue-400 transition-colors">
                    การจัดส่งถึงคุณ {{ order.recipientName }}
                  </h2>
                  <div class="flex flex-wrap gap-y-2 gap-x-6 text-sm text-slate-500 font-medium">
                    <div class="flex items-center gap-2">
                      <span class="text-slate-700 italic">สั่งซื้อเมื่อ</span>
                      <span class="text-slate-300">{{ order.createdAt | date: 'mediumDate' }}</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="text-slate-700 italic">จำนวนสินค้า</span>
                      <span class="text-slate-300">{{ order.items.length }} รายการ</span>
                    </div>
                  </div>
                </div>

                <!-- Price & Action -->
                <div class="flex flex-col lg:items-end justify-between gap-6 border-t lg:border-t-0 lg:border-l border-slate-800 pt-6 lg:pt-0 lg:pl-12 min-w-[240px]">
                  <div class="space-y-1">
                    <span class="text-[10px] font-bold text-slate-600 uppercase tracking-tighter">ยอดรวมการลงทุน</span>
                    <div class="text-3xl font-display font-bold text-white tracking-tight">
                      {{ priceOf(order.grandTotal) | currency: "THB" : "symbol-narrow" }}
                    </div>
                  </div>
                  
                  <div class="flex gap-3">
                    <a [routerLink]="['/orders', order.id]" class="ghost-button border border-slate-800 hover:border-blue-500 hover:text-white !py-2.5 !px-6 text-xs font-bold uppercase tracking-widest">
                      ดูรายละเอียด
                    </a>
                    @if (order.status === 'PENDING_PAYMENT') {
                      <a [routerLink]="['/orders', order.id]" class="bg-orange-600 hover:bg-orange-500 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-orange-900/20 text-xs uppercase tracking-widest transition-all animate-pulse">
                        ดำเนินการชำระเงิน
                      </a>
                    }
                  </div>
                </div>
              </div>

              <!-- Product Thumbnails -->
              <div class="mt-8 flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                @for (item of order.items; track item.id) {
                  <div class="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 p-1 flex-shrink-0" [title]="item.productName">
                    <img 
                      [src]="item.product?.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=100&h=100&auto=format&fit=crop'" 
                      class="w-full h-full object-cover rounded-md opacity-60 hover:opacity-100 transition-opacity"
                    />
                  </div>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { height: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
  `]
})
export class OrdersPageComponent {
  private readonly customerService = inject(CustomerService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly totalSpent = computed(() => {
    return this.orders().reduce((sum, o) => sum + this.priceOf(o.grandTotal), 0);
  });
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
  protected statusFilter = "";
  protected readonly orderStatusLabel = orderStatusLabel;
  protected readonly orderStatusTone = orderStatusTone;

  constructor() {
    void this.loadOrders();
  }

  protected async loadOrders(): Promise<void> {
    this.loading.set(true);
    try {
      const result = await firstValueFrom(
        this.customerService.getMyOrders({
          limit: 20,
          status: this.statusFilter || undefined,
        }),
      );
      this.orders.set(result.items);
    } catch {
      this.toast.show("ไม่สามารถเข้าถึงประวัติการสั่งซื้อได้", "error");
    } finally {
      this.loading.set(false);
    }
  }

  protected priceOf(value: number | string): number {
    return Number(value);
  }
}
