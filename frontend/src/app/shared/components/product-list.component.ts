import { Component, inject, signal, input, effect, untracked } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { CartService } from '../../core/services/cart.service';
import { ProductCard } from '../../core/models/domain.models';
import { ToastService } from '../../core/services/toast.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe],
  template: `
    <div class="product-grid-container">
      @if (loading()) {
        <div class="flex flex-col items-center justify-center py-24 gap-4">
          <div class="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p class="text-slate-400 font-medium animate-pulse text-sm uppercase tracking-widest">กำลังเข้าถึงคลังอุปกรณ์...</p>
        </div>
      } 
      
      @else if (products().length === 0) {
        <div class="bg-slate-900/50 border border-slate-800 rounded-[32px] p-24 text-center">
          <p class="text-slate-500 text-lg">ขณะนี้ไม่มีสินค้าในคลัง กรุณาลองใหม่ภายหลัง</p>
        </div>
      }

      @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          @for (product of products(); track product.id) {
            <article class="bg-slate-900/50 backdrop-blur-xl rounded-[32px] border border-slate-800 p-6 hover:border-blue-500/50 transition-all duration-300 group flex flex-col h-full hover:shadow-[0_20px_50px_rgba(37,99,235,0.1)]">
              <div class="relative aspect-square rounded-[24px] overflow-hidden mb-6 bg-slate-800">
                <img 
                  [src]="product.images[0]?.imageUrl || 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?q=80&w=400&h=400&auto=format&fit=crop'" 
                  [alt]="product.name"
                  class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-90 group-hover:opacity-100"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent opacity-40 group-hover:opacity-20 transition-opacity"></div>
                
                <span class="absolute top-4 left-4 bg-slate-950/80 backdrop-blur-md px-4 py-1.5 rounded-full text-[10px] font-bold text-slate-100 uppercase tracking-widest border border-slate-700 shadow-xl">
                  {{ product.category.name }}
                </span>
              </div>

              <div class="flex flex-col flex-1">
                <div class="flex items-center justify-between mb-4">
                  <span class="text-[11px] font-bold text-orange-500 uppercase tracking-widest">{{ product.brand.name }}</span>
                  <div class="flex items-center gap-2">
                    <div class="w-1.5 h-1.5 rounded-full" [ngClass]="product.stockQty > 0 ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-rose-500'"></div>
                    <span class="text-[10px] font-bold text-slate-400">
                      {{ product.stockQty > 0 ? 'พร้อมส่ง ' + product.stockQty + ' ชิ้น' : 'สินค้าหมด' }}
                    </span>
                  </div>
                </div>

                <h3 class="font-display font-bold text-xl text-white leading-snug mb-4 group-hover:text-blue-400 transition-colors line-clamp-2">
                  <a [routerLink]="['/products', product.slug]">{{ product.name }}</a>
                </h3>

                <div class="mt-auto pt-6 border-t border-slate-800 flex items-center justify-between">
                  <div class="flex flex-col">
                    <span class="text-[10px] font-bold text-slate-500 uppercase tracking-tighter mb-1">ราคาต่อหน่วย</span>
                    <span class="text-2xl font-display font-bold text-white tracking-tight">
                      {{ priceOf(product.price) | currency:'THB':'symbol-narrow' }}
                    </span>
                  </div>

                  <button 
                    type="button" 
                    class="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-900/40 hover:bg-blue-500 hover:scale-110 active:scale-95 transition-all duration-300 disabled:bg-slate-800 disabled:text-slate-600 disabled:shadow-none"
                    [disabled]="product.stockQty <= 0"
                    (click)="onAddToCart(product)"
                    title="ใส่ตะกร้า"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class ProductListComponent {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly toast = inject(ToastService);

  categoryId = input<string>('');
  brandId = input<string>('');
  searchTerm = input<string>('');

  products = signal<ProductCard[]>([]);
  loading = signal<boolean>(true);

  constructor() {
    effect(() => {
      const cat = this.categoryId();
      const brand = this.brandId();
      const search = this.searchTerm();
      
      untracked(() => {
        this.loadProducts(cat, brand, search);
      });
    });
  }

  loadProducts(categoryId?: string, brandId?: string, search?: string): void {
    this.loading.set(true);
    this.productService.getProducts({ 
      limit: 12, 
      isActive: true,
      categoryId: categoryId || undefined,
      brandId: brandId || undefined,
      search: search || undefined
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.products.set(response.items);
        },
        error: () => {
          this.toast.show('เกิดข้อผิดพลาดในการเชื่อมต่อคลังอุปกรณ์', 'error');
        }
      });
  }

  onAddToCart(product: ProductCard): void {
    this.cartService.addItem(product.id, 1);
  }

  priceOf(value: string | number): number {
    return Number(value);
  }
}
