import { CommonModule, CurrencyPipe, DatePipe } from "@angular/common";
import { Component, inject, signal, computed } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import type { OrderSummary, OrderStatus, OrderItem } from "../../core/models/domain.models";
import { CustomerService } from "../../core/services/customer.service";
import { ToastService } from "../../core/services/toast.service";
import {
  orderStatusLabel,
  orderStatusTone,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
} from "../../core/utils/status";

@Component({
  selector: "app-order-detail-page",
  standalone: true,
  imports: [CommonModule, CurrencyPipe, RouterLink, DatePipe, FormsModule],
  template: `
    <div class="space-y-10 animate-in fade-in duration-700 pb-20">
      
      <!-- Claim Modal Overlay -->
      @if (claimingItem()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 max-w-lg w-full shadow-2xl animate-in zoom-in-95">
            <h3 class="text-xl font-bold text-white mb-2">แบบฟอร์มแจ้งเคลมสินค้า</h3>
            <p class="text-sm text-slate-400 mb-6">สินค้า: <span class="text-blue-400">{{ claimingItem()?.productName }}</span></p>
            
            <div class="space-y-4">
              <label class="block text-sm font-bold text-slate-300">ระบุรายละเอียดปัญหาที่พบ</label>
              <textarea 
                [(ngModel)]="claimNote" 
                rows="4" 
                class="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-white outline-none focus:border-blue-500 transition-colors"
                placeholder="อธิบายอาการเสียอย่างละเอียด (อย่างน้อย 10 ตัวอักษร)..."
              ></textarea>
            </div>
            
            <div class="flex gap-4 mt-8">
              <button class="primary-button flex-1 !py-3" [disabled]="claimNote.length < 10 || submittingClaim()" (click)="submitClaim()">
                {{ submittingClaim() ? 'กำลังส่งข้อมูล...' : 'ส่งเรื่องเคลม' }}
              </button>
              <button class="ghost-button border border-slate-800 flex-1 !py-3" (click)="claimingItem.set(null)">ยกเลิก</button>
            </div>
          </div>
        </div>
      }

      @if (loading()) {
        <div class="flex flex-col items-center justify-center py-32 gap-6">
          <div class="w-14 h-14 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p class="text-sm font-bold uppercase tracking-[0.2em] text-slate-500 animate-pulse">กำลังดึงข้อมูลคำสั่งซื้อ...</p>
        </div>
      } @else if (!order()) {
        <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[40px] p-20 text-center shadow-xl">
          <div class="text-6xl mb-6">🔍</div>
          <h3 class="text-2xl font-bold text-white mb-2">ไม่พบคำสั่งซื้อ</h3>
          <p class="text-slate-500 mb-10">ขออภัย เราไม่พบข้อมูลคำสั่งซื้อที่คุณกำลังเรียกดูในระบบ</p>
          <a routerLink="/orders" class="primary-button !px-12">กลับไปที่รายการสั่งซื้อ</a>
        </div>
      } @else {
        <!-- Header Section -->
        <header class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div class="space-y-2">
            <div class="flex flex-wrap items-center gap-3">
              <span class="px-3 py-1 bg-blue-600/10 rounded-lg text-[10px] font-mono font-bold text-blue-400 border border-blue-500/20">
                #{{ order()!.orderNumber }}
              </span>
              <span class="badge" [class]="orderStatusTone(order()!.status)">
                {{ thaiStatus(order()!.status) }}
              </span>
            </div>
            <h1 class="text-4xl font-display font-bold text-white tracking-tight">รายละเอียดคำสั่งซื้อ</h1>
          </div>
          <a routerLink="/orders" class="ghost-button border border-slate-800 text-sm hover:border-slate-600">
            ← ย้อนกลับ
          </a>
        </header>

        <!-- Shopee-Style Stepper UI -->
        <div class="bg-slate-900/40 backdrop-blur-2xl border border-slate-800 rounded-[40px] p-8 md:p-12 shadow-2xl relative overflow-hidden">
          <div class="absolute inset-0 bg-gradient-to-br from-blue-600/5 to-transparent pointer-events-none"></div>
          
          <div class="relative z-10">
            <!-- Progress Line (Desktop) -->
            <div class="hidden md:block absolute top-[26px] left-[10%] right-[10%] h-[3px] bg-slate-800 z-0 rounded-full overflow-hidden">
              <div class="h-full bg-blue-500 transition-all duration-1000 shadow-[0_0_15px_rgba(59,130,246,0.6)]" 
                   [style.width]="progressWidth() + '%'"></div>
            </div>

            <div class="flex flex-col md:flex-row items-center justify-between gap-10 md:gap-4">
              @for (step of thaiTimeline; track step.label; let i = $index) {
                <div class="flex flex-col items-center gap-4 relative z-10 text-center group">
                  <!-- Icon Circle -->
                  <div class="w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all duration-700"
                       [ngClass]="{
                         'bg-blue-600 border-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]': i < currentStep(),
                         'bg-slate-950 border-blue-500 text-blue-400 ring-4 ring-blue-500/10 scale-110 shadow-[0_0_15px_rgba(37,99,235,0.2)]': i === currentStep(),
                         'bg-slate-950 border-slate-800 text-slate-600': i > currentStep()
                       }">
                    @if (i < currentStep()) {
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    } @else {
                      <span class="text-lg font-bold">{{ step.icon }}</span>
                    }
                  </div>
                  
                  <!-- Label & Desc -->
                  <div class="space-y-1">
                    <p class="text-xs font-bold uppercase tracking-widest transition-colors"
                       [ngClass]="i <= currentStep() ? 'text-white' : 'text-slate-600'">{{ step.label }}</p>
                    @if (getTimestamp(step.key)) {
                      <p class="text-[10px] font-bold text-blue-500">{{ getTimestamp(step.key) | date:'HH:mm' }} น.</p>
                      <p class="text-[9px] text-slate-500">{{ getTimestamp(step.key) | date:'d MMM y' }}</p>
                    } @else {
                      <p class="text-[9px] font-medium text-slate-600 leading-relaxed">{{ step.desc }}</p>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <!-- Left: Order Items Table -->
          <div class="lg:col-span-7 space-y-8">
            <section class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] overflow-hidden shadow-xl">
              <div class="p-8 border-b border-slate-800 bg-slate-950/30 flex justify-between items-center">
                <h3 class="text-sm font-bold text-white uppercase tracking-widest">รายการสินค้า</h3>
                <span class="px-3 py-1 bg-slate-800 rounded-lg text-[10px] font-bold text-slate-400">ทั้งหมด {{ order()!.items.length }} รายการ</span>
              </div>
              
              <div class="divide-y divide-slate-800/50">
                @for (item of order()!.items; track item.id) {
                  <div class="p-6 flex gap-6 hover:bg-slate-800/30 transition-all duration-300 group">
                    <div class="w-24 h-24 bg-slate-800 rounded-2xl overflow-hidden flex-shrink-0 border border-slate-700 shadow-lg group-hover:border-blue-500/50">
                      <img 
                        [src]="item.product?.images?.[0]?.imageUrl || 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=200&h=200&auto=format&fit=crop'" 
                        class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <div class="flex-1 min-w-0 flex flex-col justify-center">
                      <div class="flex justify-between items-start mb-2">
                        <h4 class="text-white font-bold group-hover:text-blue-400 transition-colors truncate pr-4">{{ item.productName }}</h4>
                        <strong class="text-lg font-display font-bold text-white">{{ priceOf(item.lineTotal) | currency:'THB':'symbol-narrow' }}</strong>
                      </div>
                      <div class="flex items-center gap-4 text-slate-500 mt-3">
                        <span class="text-[10px] font-bold uppercase tracking-tighter bg-slate-800 px-2 py-0.5 rounded">จำนวน: {{ item.quantity }}</span>
                        <span class="text-[10px] font-bold uppercase tracking-tighter">ราคาต่อหน่วย: {{ priceOf(item.unitPrice) | currency:'THB':'symbol-narrow' }}</span>
                        <span class="text-[10px] font-bold uppercase tracking-tighter text-blue-400">รับประกัน: {{ item.product?.warrantyMonths || 0 }} เดือน</span>                      </div>
                      
                      @if (order()!.status === 'DELIVERED') {
                        <div class="mt-4 text-right">
                           <button class="ghost-button !py-1.5 !px-4 text-[10px] border border-slate-700 hover:border-orange-500 hover:text-orange-500 transition-colors"
                                   (click)="openClaimModal(item)">
                             แจ้งเคลมสินค้า
                           </button>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>

              <!-- Price Summary -->
              <div class="p-8 bg-slate-950/50 border-t border-slate-800 space-y-4">
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500 font-medium">รวมการสั่งซื้อ</span>
                  <span class="text-white font-bold">{{ priceOf(order()!.subTotal) | currency:'THB':'symbol-narrow' }}</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500 font-medium">ค่าจัดส่ง</span>
                  <span class="text-emerald-500 font-bold">ฟรี</span>
                </div>
                <div class="flex justify-between items-end pt-4 border-t border-slate-800/50">
                  <div>
                    <span class="text-[10px] font-bold text-slate-600 uppercase tracking-tighter">ยอดรวมสุทธิ</span>
                    <p class="text-[10px] text-slate-500 font-medium">(รวมภาษีมูลค่าเพิ่มแล้ว)</p>
                  </div>
                  <strong class="text-4xl font-display font-bold text-blue-500 tracking-tighter shadow-blue-500/20">
                    {{ priceOf(order()!.grandTotal) | currency:'THB':'symbol-narrow' }}
                  </strong>
                </div>
              </div>
            </section>
          </div>

          <!-- Right: Shipping & Payment -->
          <div class="lg:col-span-5 space-y-8">
            <!-- Shipping Card -->
            <article class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-8 shadow-xl relative overflow-hidden">
              <div class="absolute -top-4 -right-4 w-20 h-20 bg-blue-600/10 rounded-full blur-2xl"></div>
              
              <h3 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-3">
                <span class="w-6 h-6 bg-blue-600/20 text-blue-500 rounded-lg flex items-center justify-center text-xs">📍</span>
                ที่อยู่จัดส่ง
              </h3>
              
              <div class="space-y-4">
                <div class="space-y-1">
                  <p class="text-lg font-bold text-white">{{ order()!.recipientName }}</p>
                  <p class="text-blue-400 font-mono font-bold text-sm tracking-widest">{{ order()!.recipientPhone }}</p>
                </div>
                <p class="text-slate-400 text-sm leading-relaxed">{{ order()!.shippingAddress }}</p>
                
                @if (order()!.trackingNumber) {
                  <div class="mt-6 p-5 bg-blue-600/10 border border-blue-500/20 rounded-2xl space-y-3">
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-bold text-blue-400 uppercase tracking-widest">ข้อมูลการขนส่ง</span>
                      <span class="px-2 py-0.5 bg-blue-500 text-white text-[8px] font-bold rounded uppercase">In Transit</span>
                    </div>
                    <div class="flex items-center justify-between gap-4">
                      <p class="text-xl font-display font-bold text-white tracking-widest truncate">{{ order()!.trackingNumber }}</p>
                      <button (click)="copyTracking()" class="flex-shrink-0 bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-lg transition-all active:scale-90">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                      </button>
                    </div>
                  </div>
                }
              </div>
            </article>

            <!-- Payment Card -->
            @if (order()!.payment) {
              <article class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-8 shadow-xl">
                <div class="flex justify-between items-start mb-8">
                  <h3 class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">ข้อมูลการชำระเงิน</h3>
                  <span class="badge" [class]="paymentStatusTone(order()!.payment!.status)">
                    {{ thaiPaymentStatus(order()!.payment!.status) }}
                  </span>
                </div>
                
                <div class="space-y-6">
                  <div class="flex justify-between items-center text-sm">
                    <span class="text-slate-400 font-medium">ช่องทางชำระเงิน</span>
                    <strong class="text-white uppercase">{{ paymentMethodLabel(order()!.payment!.method) }}</strong>
                  </div>

                  <!-- Uploaded Slip View -->
                  @if (order()!.payment!.slips.length) {
                    <div class="space-y-3">
                      <p class="text-[10px] font-bold text-slate-600 uppercase tracking-widest">หลักฐานการโอนเงิน</p>
                      <div class="relative group cursor-pointer overflow-hidden rounded-2xl border-2 border-slate-800 hover:border-blue-500 transition-all duration-500 shadow-2xl" (click)="openFullSlip()">
                        <img
                          class="w-full aspect-video object-cover group-hover:scale-105 transition-transform"
                          [src]="order()!.payment!.slips[0].imageUrl"
                          alt="สลิปโอนเงิน"
                        />
                        <div class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold text-white uppercase tracking-widest">
                          คลิกเพื่อดูรูปขยาย
                        </div>
                      </div>
                    </div>
                  }

                  <!-- Action: Upload Receipt -->
                  @if (canUploadSlip()) {
                    <div class="space-y-4 pt-4 border-t border-slate-800">
                      <p class="text-xs text-orange-500 font-bold uppercase tracking-widest flex items-center gap-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                        ต้องดำเนินการ: อัปโหลดสลิป
                      </p>
                      <div class="relative">
                        <input type="file" accept="image/*" (change)="selectFile(filePicker.files)" #filePicker class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                        <div class="w-full py-10 border-2 border-dashed border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-3 bg-slate-950/30 group hover:border-blue-500 transition-colors">
                          <span class="text-3xl">📸</span>
                          <span class="text-xs font-bold text-slate-500 group-hover:text-slate-300 transition-colors">
                            {{ selectedFile() ? selectedFile()?.name : 'เลือกรูปภาพสลิป' }}
                          </span>
                        </div>
                      </div>
                      <button type="button" class="primary-button w-full !py-4 shadow-blue-900/40" (click)="uploadSlip()" [disabled]="uploading() || !selectedFile()">
                        {{ uploading() ? "กำลังส่งข้อมูล..." : "ยืนยันการโอนเงิน" }}
                      </button>
                    </div>
                  }

                  @if (order()!.payment!.reviewNote) {
                    <div class="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl">
                      <p class="text-[10px] font-bold text-rose-500 uppercase mb-1">ข้อความจากระบบ</p>
                      <p class="text-xs text-slate-400 leading-relaxed">{{ order()!.payment!.reviewNote }}</p>
                    </div>
                  }
                </div>
              </article>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class OrderDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly customerService = inject(CustomerService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly uploading = signal(false);
  protected readonly order = signal<OrderSummary | null>(null);
  protected readonly selectedFile = signal<File | null>(null);
  
  protected readonly orderStatusTone = orderStatusTone;
  protected readonly paymentMethodLabel = paymentMethodLabel;
  protected readonly paymentStatusTone = paymentStatusTone;

  protected readonly thaiTimeline = [
    { key: 'createdAt', label: 'ที่ต้องชำระ', desc: 'สั่งซื้อสำเร็จ', icon: '📝' },
    { key: 'waitingVerify', label: 'ตรวจสอบ', desc: 'รอแอดมินเช็คสลิป', icon: '🔍' },
    { key: 'confirmedAt', label: 'ที่ต้องจัดส่ง', desc: 'กำลังเตรียมสินค้า', icon: '📦' },
    { key: 'shippedAt', label: 'ที่ต้องได้รับ', desc: 'อยู่ระหว่างจัดส่ง', icon: '🚚' },
    { key: 'deliveredAt', label: 'สำเร็จแล้ว', desc: 'พัสดุถูกส่งมอบแล้ว', icon: '✅' },
  ];

  protected readonly currentStep = computed(() => {
    const o = this.order();
    if (!o) return 0;
    
    switch (o.status) {
      case 'PENDING_PAYMENT': return 0;
      case 'WAITING_PAYMENT_REVIEW': return 1;
      case 'PAYMENT_REJECTED': return 0;
      case 'CONFIRMED': return 2;
      case 'PREPARING': return 2;
      case 'SHIPPED': return 3;
      case 'DELIVERED': return 4;
      case 'CANCELLED': return -1;
      default: return 0;
    }
  });

  protected readonly progressWidth = computed(() => {
    if (this.currentStep() < 0) return 0;
    return (this.currentStep() / (this.thaiTimeline.length - 1)) * 100;
  });

  constructor() {
    void this.loadOrder();
  }

  protected getTimestamp(key: string): string | null {
    const o = this.order();
    if (!o) return null;
    
    // Special handling for verification step
    if (key === 'waitingVerify') {
      return o.payment?.slips?.[0]?.uploadedAt || null;
    }
    
    return (o as any)[key] || null;
  }

  protected thaiStatus(status: OrderStatus): string {
    const map: Record<string, string> = {
      PENDING_PAYMENT: 'ที่ต้องชำระ',
      WAITING_PAYMENT_REVIEW: 'รอตรวจสอบสลิป',
      PAYMENT_REJECTED: 'สลิปไม่ถูกต้อง',
      CONFIRMED: 'เตรียมจัดส่ง',
      PREPARING: 'กำลังแพ็คสินค้า',
      SHIPPED: 'อยู่ระหว่างการจัดส่ง',
      DELIVERED: 'สำเร็จแล้ว',
      CANCELLED: 'ยกเลิกแล้ว'
    };
    return map[status] || status;
  }

  protected thaiPaymentStatus(status: string): string {
    const map: Record<string, string> = {
      AWAITING_SLIP: 'รอโอนเงิน',
      WAITING_REVIEW: 'รอตรวจสอบ',
      APPROVED: 'ชำระเงินสำเร็จ',
      REJECTED: 'ชำระเงินล้มเหลว',
      COD_PENDING: 'รอชำระปลายทาง',
      COD_PAID: 'ชำระเงินสำเร็จ',
      CANCELLED: 'ยกเลิกแล้ว'
    };
    return map[status] || status;
  }

  protected selectFile(files: FileList | null): void {
    this.selectedFile.set(files?.item(0) ?? null);
  }

  protected async copyTracking(): Promise<void> {
    const tracking = this.order()?.trackingNumber;
    if (tracking) {
      await navigator.clipboard.writeText(tracking);
      this.toast.show("คัดลอกเลขพัสดุแล้ว!", "success");
    }
  }

  protected openFullSlip(): void {
    const slipUrl = this.order()?.payment?.slips?.[0]?.imageUrl;
    if (slipUrl) {
      window.open(slipUrl, '_blank');
    }
  }

  protected canUploadSlip(): boolean {
    const order = this.order();
    const payment = order?.payment;
    return (order?.status === 'PENDING_PAYMENT' || order?.status === 'PAYMENT_REJECTED') && 
           payment?.method === 'PROMPTPAY_QR';
  }

  protected claimingItem = signal<OrderItem | null>(null);
  protected submittingClaim = signal(false);
  protected claimNote = "";

  protected openClaimModal(item: OrderItem): void {
    this.claimingItem.set(item);
    this.claimNote = "";
  }

  protected async submitClaim(): Promise<void> {
    const item = this.claimingItem();
    if (!item) return;

    this.submittingClaim.set(true);
    try {
      await firstValueFrom(this.customerService.createClaim({
        orderId: item.orderId,
        productId: item.productId,
        issueDescription: this.claimNote
      }));
      this.toast.show("ส่งเรื่องเคลมสำเร็จ เจ้าหน้าที่จะติดต่อกลับเร็วๆ นี้", "success");
      this.claimingItem.set(null);
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || "ไม่สามารถส่งเรื่องเคลมได้", "error");
    } finally {
      this.submittingClaim.set(false);
    }
  }

  protected async uploadSlip(): Promise<void> {
    const payment = this.order()?.payment;
    const file = this.selectedFile();
    
    if (!file) {
      this.toast.show("กรุณาเลือกไฟล์สลิปก่อนอัปโหลด", "error");
      return;
    }

    if (!payment) return;

    console.log('Uploading Slip for Payment ID:', payment.id, 'File:', file);
    console.log('Sending FormData with key: image');

    this.uploading.set(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      // We'll call a more generic post if needed or update the service, 
      // but for now let's ensure the component logic is what the user asked for.
      await firstValueFrom(this.customerService.uploadSlip(payment.id, file));
      
      this.toast.show("อัปโหลดสลิปเรียบร้อยแล้ว ระบบกำลังตรวจสอบ", "success");
      await this.loadOrder();
    } catch (error: any) {
      console.error("[uploadSlip] Error:", error);
      this.toast.show(error?.error?.error?.message || "เกิดข้อผิดพลาดในการอัปโหลดไฟล์", "error");
    } finally {
      this.uploading.set(false);
    }
  }

  protected priceOf(value: number | string): number {
    return Number(value);
  }

  private async loadOrder(): Promise<void> {
    const orderId = this.route.snapshot.paramMap.get("id");
    if (!orderId) return;

    this.loading.set(true);
    try {
      const order = await firstValueFrom(this.customerService.getMyOrder(orderId));
      console.log('[Customer] Loaded order details:', order);
      if (order.payment) {
        console.log('[Customer] Payment Slips:', order.payment.slips);
      }
      this.order.set(order);
    } catch {
      this.toast.show("ไม่สามารถโหลดข้อมูลคำสั่งซื้อได้", "error");
    } finally {
      this.loading.set(false);
    }
  }
}
