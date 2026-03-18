import { Component, inject } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe],
  template: `
    <!-- Overlay -->
    @if (cartService.isDrawerOpen()) {
      <div 
        class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[998] transition-opacity"
        (click)="cartService.toggleDrawer(false)"
      ></div>
    }

    <!-- Drawer -->
    <aside 
      class="fixed right-0 top-0 h-full w-full max-w-md bg-slate-900 border-l border-slate-800 z-[999] shadow-2xl transition-transform duration-300 transform"
      [class.translate-x-0]="cartService.isDrawerOpen()"
      [class.translate-x-full]="!cartService.isDrawerOpen()"
    >
      <div class="flex flex-col h-full">
        <!-- Header -->
        <div class="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div class="flex items-center gap-3">
            <h2 class="text-xl font-display font-bold text-white tracking-tight">ตะกร้าสินค้า</h2>
            <span class="badge badge-info">{{ cartService.itemCount() }} ชิ้น</span>
          </div>
          <button 
            (click)="cartService.toggleDrawer(false)"
            class="w-10 h-10 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <!-- Items List -->
        <div class="flex-1 overflow-y-auto p-6 space-y-6">
          @if (cartService.cart()?.items?.length) {
            @for (item of cartService.cart()?.items; track item.productId) {
              <div class="flex gap-4 group">
                <div class="w-20 h-20 bg-slate-800 rounded-xl overflow-hidden flex-shrink-0 border border-slate-700">
                  <img 
                    [src]="getPrimaryImage(item.product) || 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=100&h=100&auto=format&fit=crop'" 
                    class="w-full h-full object-cover"
                  />
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex justify-between items-start mb-1">
                    <h4 class="text-sm font-bold text-white truncate pr-2">{{ item.product?.name || 'ไม่พบชื่อสินค้า' }}</h4>
                    <button 
                      (click)="cartService.removeItem(item.productId)"
                      class="text-slate-500 hover:text-rose-500 transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                    </button>
                  </div>
                  <p class="text-[10px] text-slate-500 mb-3 font-bold uppercase tracking-widest">{{ item.product?.brand?.name || 'ไม่ระบุแบรนด์' }}</p>
                  
                  <div class="flex items-center justify-between">
                    <div class="flex items-center bg-slate-800 rounded-lg p-1 border border-slate-700">
                      <button 
                        (click)="cartService.updateQuantity(item.productId, item.quantity - 1)"
                        class="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white"
                      >-</button>
                      <span class="w-8 text-center text-xs font-bold text-white">{{ item.quantity }}</span>
                      <button 
                        (click)="cartService.updateQuantity(item.productId, item.quantity + 1)"
                        class="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-white"
                      >+</button>
                    </div>
                    <span class="text-sm font-display font-bold text-blue-400">
                      {{ (priceOf(item.unitPrice) * item.quantity) | currency:'THB':'symbol-narrow' }}
                    </span>
                  </div>
                </div>
              </div>
            }
          } @else {
            <div class="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
              <div class="text-6xl">🛒</div>
              <p class="text-slate-400 font-medium italic">ตะกร้าสินค้าของคุณว่างเปล่า</p>
              <button 
                (click)="cartService.toggleDrawer(false)"
                class="text-blue-500 font-bold hover:underline text-sm"
              >ไปเลือกดูสินค้า</button>
            </div>
          }
        </div>

        <!-- Footer -->
        @if (cartService.cart()?.items?.length) {
          <div class="p-6 bg-slate-900 border-t border-slate-800 space-y-4 shadow-[0_-20px_50px_rgba(0,0,0,0.3)]">
            <div class="flex items-center justify-between">
              <span class="text-slate-400 font-medium">ยอดรวม (โดยประมาณ)</span>
              <span class="text-2xl font-display font-bold text-white">
                {{ cartService.subTotal() | currency:'THB':'symbol-narrow' }}
              </span>
            </div>
            <p class="text-[10px] text-slate-500 leading-relaxed uppercase tracking-widest font-bold">
              ค่าจัดส่งและภาษีจะคำนวณในขั้นตอนชำระเงิน
            </p>
            <div class="grid grid-cols-1 gap-3 pt-2">
              <a 
                routerLink="/checkout" 
                (click)="cartService.toggleDrawer(false)"
                class="primary-button text-center flex items-center justify-center gap-3 font-bold"
              >
                ไปที่หน้าชำระเงิน
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </a>
              <button 
                (click)="cartService.toggleDrawer(false)"
                class="ghost-button border border-slate-800 text-xs font-bold uppercase tracking-widest"
              >เลือกซื้อสินค้าต่อ</button>
            </div>
          </div>
        }
      </div>
    </aside>
  `,
})
export class CartDrawerComponent {
  protected readonly cartService = inject(CartService);

  getPrimaryImage(product: any): string | null {
    if (!product?.images?.length) return null;
    const primary = product.images.find((img: any) => img.isPrimary);
    return primary?.imageUrl || product.images[0]?.imageUrl || null;
  }

  priceOf(val: string | number): number {
    return Number(val);
  }
}
