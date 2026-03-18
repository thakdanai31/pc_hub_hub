import { CommonModule, CurrencyPipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { 
  FormBuilder, 
  FormGroup, 
  ReactiveFormsModule, 
  Validators 
} from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { CartService } from "../../core/services/cart.service";
import { OrderService } from "../../core/services/order.service";
import { CustomerService } from "../../core/services/customer.service";
import { ToastService } from "../../core/services/toast.service";
import { UserService } from "../../core/services/user.service";
import { Address, OrderSummary } from "../../core/models/domain.models";

// @ts-ignore
import generatePayload from 'promptpay-qr';
import * as QRCode from 'qrcode';

@Component({
  selector: "app-checkout-page",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, CurrencyPipe],
  template: `
    <div class="min-h-screen py-12">
      <!-- ตัวโหลดข้อมูล -->
      @if (submitting()) {
        <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex flex-col items-center justify-center gap-6">
          <div class="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <div class="text-center">
            <h2 class="text-2xl font-display font-bold text-white mb-2">
              {{ isUploading() ? 'กำลังอัปโหลดหลักฐาน...' : 'กำลังประมวลผลคำสั่งซื้อ...' }}
            </h2>
            <p class="text-slate-400">กรุณารอสักครู่ ระบบกำลังสื่อสารกับคลังอุปกรณ์</p>
          </div>
        </div>
      }

      <!-- สถานะชำระเงิน / สำเร็จ -->
      @if (success()) {
        <div class="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div class="text-center bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[40px] shadow-2xl p-10">
            <div class="w-16 h-16 bg-emerald-500/20 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-glow">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
            </div>
            <h1 class="text-3xl font-display font-bold text-white mb-2">บันทึกออเดอร์ #{{ createdOrder()?.orderNumber }} เรียบร้อย!</h1>
            <p class="text-slate-400">ระบบได้ล็อคสินค้าในสต็อกให้คุณแล้ว กรุณาชำระเงินเพื่อดำเนินการจัดส่ง</p>
          </div>

          <!-- ส่วนพร้อมเพย์ QR -->
          @if (createdOrder()?.payment?.method === 'PROMPTPAY_QR') {
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div class="bg-white rounded-[32px] p-8 text-center shadow-2xl">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">สแกนผ่านแอปธนาคารของคุณ</p>
                <div class="aspect-square w-full max-w-[240px] mx-auto bg-slate-50 rounded-2xl mb-6 flex items-center justify-center overflow-hidden border-4 border-slate-100 p-2">
                  @if (qrCodeDataUrl()) {
                    <img [src]="qrCodeDataUrl()" alt="PromptPay QR" class="w-full h-full" />
                  } @else {
                    <div class="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  }
                </div>
                <div class="space-y-1">
                  <span class="text-[10px] font-bold text-blue-600 uppercase tracking-tighter">ยอดเงินที่ต้องชำระ</span>
                  <div class="text-4xl font-display font-bold text-slate-900">
                    {{ createdOrder()?.grandTotal | currency:'THB':'symbol-narrow' }}
                  </div>
                </div>
              </div>

              <!-- อัปโหลดสลิป -->
              <div class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 space-y-6 shadow-2xl">
                <h3 class="text-xl font-bold text-white flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-blue-500"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  ยืนยันการโอนเงิน
                </h3>
                <div class="p-4 bg-blue-900/20 border border-blue-800/50 rounded-2xl">
                  <p class="text-xs text-blue-400 leading-relaxed font-medium">
                    โอนเงินไปยัง: <strong class="text-white uppercase">บจก. พีซี ฮับ โกลบอล</strong><br/>
                    เบอร์พร้อมเพย์: <strong class="text-white text-lg tracking-wider">092-592-3953</strong>
                  </p>
                </div>

                <div class="space-y-4">
                  <label class="block text-sm font-bold text-slate-400 uppercase tracking-widest">แนบหลักฐาน (PNG/JPG)</label>
                  <div class="relative group">
                    <input 
                      type="file" 
                      (change)="onFileSelected($event)"
                      accept="image/*"
                      class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div class="w-full py-10 border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center gap-2 group-hover:border-blue-500 transition-colors bg-slate-800/30">
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-slate-500 group-hover:text-blue-500"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                      <span class="text-sm font-bold text-slate-400 group-hover:text-slate-200">
                        {{ selectedFile ? selectedFile.name : 'กดเพื่อเลือกรูปภาพสลิป' }}
                      </span>
                    </div>
                  </div>
                </div>

                <button 
                  (click)="onConfirmPayment()"
                  [disabled]="!selectedFile || isUploading()"
                  class="primary-button w-full !py-4 flex items-center justify-center gap-3 font-bold"
                >
                  {{ isUploading() ? 'กำลังส่งข้อมูล...' : 'ส่งใบเสร็จโอนเงิน' }}
                </button>
              </div>
            </div>
          } @else {
            <!-- กรณีเลือกเก็บเงินปลายทาง -->
            <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-10 text-center space-y-6">
              <p class="text-slate-400">คุณได้เลือกชำระเงินแบบ **เก็บเงินปลายทาง** เจ้าหน้าที่จะติดต่อคุณเพื่อยืนยันที่อยู่จัดส่งก่อนทำการส่งมอบสินค้า</p>
              <div class="flex justify-center gap-4">
                <a routerLink="/orders" class="primary-button !px-10 font-bold">ดูสถานะสั่งซื้อ</a>
                <a routerLink="/" class="ghost-button border border-slate-800 !px-10 font-bold">กลับหน้าหลัก</a>
              </div>
            </div>
          }
        </div>
      } @else {
        <!-- หน้า Checkout หลัก -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <div class="space-y-8">
            <div>
              <h1 class="text-4xl font-display font-bold text-white mb-2 tracking-tight">ทำการสั่งซื้อ</h1>
              <p class="text-slate-500">กรุณาระบุตำแหน่งพิกัดสำหรับการจัดส่งฮาร์ดแวร์ของคุณ</p>
            </div>

            <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-8 space-y-8 shadow-xl">
              <div class="flex items-center justify-between border-b border-slate-800 pb-6">
                <h2 class="text-xl font-bold text-white flex items-center gap-3">
                  <span class="w-8 h-8 bg-blue-600/20 text-blue-500 rounded-lg flex items-center justify-center text-sm font-display">1</span>
                  ข้อมูลผู้รับและที่อยู่จัดส่ง
                </h2>
              </div>

              <form [formGroup]="checkoutForm" class="space-y-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="space-y-2">
                    <label>ชื่อผู้รับสินค้า</label>
                    <input formControlName="recipientName" placeholder="เช่น นายสมชาย ใจดี" />
                  </div>
                  <div class="space-y-2">
                    <label>เบอร์โทรศัพท์ติดต่อ</label>
                    <input formControlName="recipientPhone" placeholder="08xxxxxxxx" />
                  </div>
                </div>

                <div class="space-y-2">
                  <label>ที่อยู่ (เลขที่บ้าน, อาคาร, ซอย, ถนน)</label>
                  <input formControlName="line1" placeholder="ระบุรายละเอียดที่อยู่ให้ครบถ้วน" />
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div class="space-y-2">
                    <label>แขวง/ตำบล</label>
                    <input formControlName="subDistrict" placeholder="ตำบล" />
                  </div>
                  <div class="space-y-2">
                    <label>เขต/อำเภอ</label>
                    <input formControlName="district" placeholder="อำเภอ" />
                  </div>
                  <div class="space-y-2">
                    <label>จังหวัด</label>
                    <input formControlName="province" placeholder="จังหวัด" />
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="space-y-2">
                    <label>รหัสไปรษณีย์</label>
                    <input formControlName="postalCode" placeholder="10xxx" />
                  </div>
                  <div class="space-y-2">
                    <label>วิธีชำระเงิน</label>
                    <select formControlName="paymentMethod">
                      <option value="PROMPTPAY_QR">พร้อมเพย์ QR (สแกนเพื่อจ่าย)</option>
                      <option value="COD">เก็บเงินปลายทาง (COD)</option>
                    </select>
                  </div>
                </div>

                <div class="space-y-2">
                  <label>หมายเหตุเพิ่มเติม (ถ้ามี)</label>
                  <textarea formControlName="note" rows="3" placeholder="ระบุข้อมูลเพิ่มเติมให้พนักงานขนส่ง..."></textarea>
                </div>
              </form>
            </div>
          </div>

          <!-- สรุปรายการสินค้า -->
          <div class="lg:col-span-5">
            <div class="sticky top-28 bg-slate-900/80 backdrop-blur-2xl border border-slate-800 rounded-[40px] p-8 shadow-2xl space-y-8">
              <h2 class="text-xl font-bold text-white border-b border-slate-800 pb-6">สรุปรายการคำสั่งซื้อ</h2>
              
              <div class="space-y-6 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                @for (item of cartService.cart()?.items; track item.productId) {
                  <div class="flex gap-4 group">
                    <div class="w-16 h-16 bg-slate-800 rounded-xl overflow-hidden flex-shrink-0 border border-slate-700 shadow-lg">
                      <img [src]="item.product.images[0]?.imageUrl || 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=100&h=100&auto=format&fit=crop'" class="w-full h-full object-cover" />
                    </div>
                    <div class="flex-1 min-w-0 py-1">
                      <h4 class="text-sm font-bold text-white truncate">{{ item.product.name }}</h4>
                      <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">จำนวน {{ item.quantity }} x {{ priceOf(item.unitPrice) | currency:'THB':'symbol-narrow' }}</p>
                    </div>
                    <div class="text-right py-1">
                      <span class="text-sm font-display font-bold text-white">{{ (priceOf(item.unitPrice) * item.quantity) | currency:'THB':'symbol-narrow' }}</span>
                    </div>
                  </div>
                }
              </div>

              <div class="space-y-4 pt-6 border-t border-slate-800">
                
                <!-- Promo Code Box -->
                <div class="flex gap-2 mb-4">
                  <input 
                    type="text" 
                    [value]="discountCodeInput()"
                    (input)="discountCodeInput.set($any($event.target).value)"
                    placeholder="กรอกรหัสส่วนลด..." 
                    class="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-xl px-4 py-2 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all uppercase placeholder:normal-case"
                  />
                  <button 
                    type="button"
                    (click)="applyDiscount()"
                    class="px-4 py-2 bg-slate-800 hover:bg-blue-600 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap"
                  >
                    ใช้งาน
                  </button>
                </div>

                <div class="flex justify-between text-slate-400 text-sm">
                  <span>รวมการสั่งซื้อ</span>
                  <span class="font-display font-bold text-white">{{ cartService.subTotal() | currency:'THB':'symbol-narrow' }}</span>
                </div>
                
                @if (appliedDiscount() > 0) {
                  <div class="flex justify-between text-rose-400 text-sm">
                    <span>ส่วนลด ({{ activeDiscountCode() }})</span>
                    <span class="font-display font-bold">-{{ appliedDiscount() | currency:'THB':'symbol-narrow' }}</span>
                  </div>
                }

                <div class="flex justify-between text-slate-400 text-sm">
                  <span>ค่าจัดส่ง</span>
                  <span class="text-emerald-500 font-bold uppercase text-xs tracking-widest">ฟรี</span>
                </div>

                <div class="flex justify-between text-slate-500 text-xs pt-2">
                  <span>ภาษีมูลค่าเพิ่ม (7% รวมในยอดสุทธิ)</span>
                  <span>{{ calculateVat() | currency:'THB':'symbol-narrow' }}</span>
                </div>

                <div class="flex justify-between items-end pt-4 border-t border-slate-800/50">
                  <span class="text-lg font-bold text-white tracking-tight">ยอดรวมสุทธิ</span>
                  <span class="text-3xl font-display font-bold text-blue-500">{{ calculateGrandTotal() | currency:'THB':'symbol-narrow' }}</span>
                </div>
              </div>

              <button 
                (click)="onPlaceOrder()"
                [disabled]="checkoutForm.invalid || submitting() || cartService.itemCount() === 0"
                class="primary-button w-full !py-4 !text-lg flex items-center justify-center gap-3 font-bold shadow-blue-900/40"
              >
                @if (submitting()) {
                  <span class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  กำลังสั่งซื้อ...
                } @else {
                  ยืนยันการสั่งซื้อ
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                }
              </button>

              <p class="text-[10px] text-center text-slate-500 uppercase font-bold tracking-[0.1em]">
                การกดปุ่มสั่งซื้อ แสดงว่าคุณยอมรับข้อตกลงและเงื่อนไขของร้านค้า
              </p>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
  `]
})
export class CheckoutPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly cartService = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly customerService = inject(CustomerService);
  private readonly userService = inject(UserService);

  protected readonly submitting = signal(false);
  protected readonly isUploading = signal(false);
  protected readonly success = signal(false);
  protected readonly createdOrder = signal<OrderSummary | null>(null);
  protected readonly qrCodeDataUrl = signal<string | null>(null);
  
  protected readonly discountCodeInput = signal('');
  protected readonly activeDiscountCode = signal<string | null>(null);
  protected readonly appliedDiscount = signal(0);
  
  selectedFile: File | null = null;
  readonly shopPhone = '0925923953';

  checkoutForm: FormGroup = this.fb.group({
    recipientName: ['', [Validators.required]],
    recipientPhone: ['', [Validators.required, Validators.pattern(/^[0-9]{9,10}$/)]],
    line1: ['', [Validators.required]],
    subDistrict: ['', [Validators.required]],
    district: ['', [Validators.required]],
    province: ['', [Validators.required]],
    postalCode: ['', [Validators.required, Validators.pattern(/^[0-9]{5}$/)]],
    paymentMethod: ['PROMPTPAY_QR', [Validators.required]],
    note: ['']
  });

  constructor() {
    void this.loadDefaultAddress();
  }

  private async loadDefaultAddress(): Promise<void> {
    try {
      const addresses = await firstValueFrom(this.userService.getAddresses());
      const def = addresses.find(a => a.isDefault) || addresses[0];
      if (def) {
        this.checkoutForm.patchValue({
          recipientName: def.recipientName,
          recipientPhone: def.recipientPhone,
          line1: def.line1,
          subDistrict: def.subDistrict,
          district: def.district,
          province: def.province,
          postalCode: def.postalCode
        });
      }
    } catch {}
  }

  applyDiscount(): void {
    const code = this.discountCodeInput().trim().toUpperCase();
    if (!code) return;

    this.customerService.validateCoupon(code).subscribe({
      next: (res) => {
        const sub = this.cartService.subTotal();
        const discountAmount = sub * (res.discountPct / 100);
        this.appliedDiscount.set(discountAmount);
        this.activeDiscountCode.set(res.code);
        this.toast.show(`ใช้โค้ดส่วนลด ${res.discountPct}% สำเร็จ`, 'success');
      },
      error: (err) => {
        this.appliedDiscount.set(0);
        this.activeDiscountCode.set(null);
        this.toast.show(err.error?.error?.message || 'โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุ', 'error');
      }
    });
  }

  calculateGrandTotal(): number {
    return this.cartService.subTotal() - this.appliedDiscount();
  }

  calculateVat(): number {
    const grand = this.calculateGrandTotal();
    return grand - (grand / 1.07);
  }

  async onPlaceOrder(): Promise<void> {
    if (this.checkoutForm.invalid) return;

    this.submitting.set(true);
    try {
      const addresses = await firstValueFrom(this.userService.getAddresses());
      let addressId = addresses[0]?.id;

      if (!addressId) {
        const newAddr = await firstValueFrom(this.userService.createAddress(this.checkoutForm.value));
        addressId = newAddr.id;
      }

      const payload: any = {
        addressId,
        paymentMethod: this.checkoutForm.get('paymentMethod')?.value,
        note: this.checkoutForm.get('note')?.value,
        grandTotal: this.calculateGrandTotal()
      };

      if (this.activeDiscountCode()) {
        payload.discountCode = this.activeDiscountCode();
      }

      const order = await firstValueFrom(this.orderService.checkout(payload));

      this.createdOrder.set(order);
      
      if (order.payment?.method === 'PROMPTPAY_QR') {
        await this.generatePromptPayQR(order.grandTotal);
      }

      this.success.set(true);
      this.cartService.refreshCart(); 
      this.toast.show('สั่งซื้อสินค้าเรียบร้อยแล้ว', 'success');
      
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || 'เกิดข้อผิดพลาดในการสั่งซื้อ', 'error');
    } finally {
      this.submitting.set(false);
    }
  }

  private async generatePromptPayQR(amount: number | string): Promise<void> {
    try {
      const cleanAmount = parseFloat(amount.toString().replace(/,/g, ''));
      const payload = generatePayload(this.shopPhone, { amount: cleanAmount });
      const dataUrl = await QRCode.toDataURL(payload, {
        margin: 2,
        scale: 10,
        color: { dark: '#0f172a', light: '#ffffff' }
      });
      this.qrCodeDataUrl.set(dataUrl);
    } catch (err) {
      this.toast.show('ไม่สามารถสร้าง QR Code ได้ กรุณาโอนเงินด้วยตนเอง', 'error');
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  async onConfirmPayment(): Promise<void> {
    const order = this.createdOrder();
    if (!order?.payment?.id || !this.selectedFile) return;

    this.isUploading.set(true);
    this.submitting.set(true); 
    try {
      await firstValueFrom(this.customerService.uploadSlip(order.payment.id, this.selectedFile));
      this.toast.show('อัปโหลดสลิปเรียบร้อย ระบบกำลังตรวจสอบสลิปของคุณ', 'success');
      await this.router.navigate(['/orders', order.id]);
    } catch {
      this.toast.show('อัปโหลดสลิปล้มเหลว กรุณาลองใหม่ในหน้าประวัติการสั่งซื้อ', 'error');
    } finally {
      this.isUploading.set(false);
      this.submitting.set(false);
    }
  }

  priceOf(val: string | number): number {
    return Number(val);
  }
}
