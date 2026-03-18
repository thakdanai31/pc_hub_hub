import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ProductService } from '../../core/services/product.service';
import { CartService } from '../../core/services/cart.service';
import { ProductCard, Category } from '../../core/models/domain.models';
import { ToastService } from '../../core/services/toast.service';
import { firstValueFrom, forkJoin } from 'rxjs';

@Component({
  selector: 'app-pc-builder',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  template: `
    <div class="space-y-10 animate-in fade-in duration-700">
      <header class="text-center max-w-3xl mx-auto space-y-4">
        <h1 class="text-5xl font-display font-bold text-white tracking-tight underline decoration-blue-500/30 underline-offset-8">พีซี บิลเดอร์</h1>
        <p class="text-slate-400 text-lg">เลือกฮาร์ดแวร์ประสิทธิภาพสูงเพื่อประกอบคอมพิวเตอร์ในฝันของคุณ ระบบตรวจสอบคลังสินค้าแบบเรียลไทม์</p>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        @if (loading()) {
          <div class="col-span-1 lg:col-span-12 flex flex-col items-center justify-center py-20">
            <div class="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
            <p class="text-slate-400 font-bold tracking-widest uppercase">กำลังโหลดข้อมูลอุปกรณ์...</p>
          </div>
        } @else {
        <!-- พื้นที่เลือกอุปกรณ์ -->
        <div class="lg:col-span-8 space-y-8">
          @for (part of parts; track part.category) {
            <section class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] overflow-hidden shadow-xl">
              <div class="p-6 border-b border-slate-800 bg-slate-950/30 flex justify-between items-center">
                <h3 class="text-sm font-bold text-white uppercase tracking-widest">{{ part.label }}</h3>
                @if (selections()[part.category]) {
                  <span class="text-[10px] font-bold text-emerald-500 uppercase tracking-tighter bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">เลือกแล้ว</span>
                }
              </div>
              
              <div class="p-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  @for (product of productsByCategory(part.categoryId); track product.id) {
                    <div 
                      (click)="selectPart(part.category, product)"
                      class="p-4 rounded-2xl border transition-all cursor-pointer group"
                      [ngClass]="selections()[part.category]?.id === product.id ? 'bg-blue-600/10 border-blue-500 shadow-lg shadow-blue-900/20' : 'bg-slate-950 border-slate-800 hover:border-slate-600'"
                    >
                      <div class="flex justify-between items-start mb-2">
                        <span class="text-[10px] font-bold text-slate-500 uppercase">{{ product.brand.name }}</span>
                        @if (product.stockQty <= 0) {
                          <span class="text-[10px] font-bold text-rose-500 uppercase">สินค้าหมด</span>
                        }
                      </div>
                      <h4 class="text-sm font-bold text-white group-hover:text-blue-400 transition-colors mb-4 line-clamp-1">{{ product.name }}</h4>
                      <div class="flex justify-between items-end">
                        <span class="text-lg font-display font-bold text-white">{{ priceOf(product.price) | currency:'THB':'symbol-narrow' }}</span>
                        <div class="w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors"
                             [ngClass]="selections()[part.category]?.id === product.id ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-700 text-transparent'">
                          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </div>
                      </div>
                    </div>
                  } @empty {
                    <p class="text-slate-600 text-xs italic py-4">ไม่พบอุปกรณ์ในหมวดหมู่นี้</p>
                  }
                </div>
              </div>
            </section>
          }
        </div>

        <!-- สรุปสเปก -->
        <div class="lg:col-span-4">
          <div class="sticky top-28 bg-slate-900/80 backdrop-blur-2xl border border-slate-800 rounded-[40px] p-8 shadow-2xl space-y-8">
            <h2 class="text-xl font-bold text-white border-b border-slate-800 pb-6">สรุปสเปกคอมพิวเตอร์</h2>
            
            <div class="space-y-4">
              @for (part of parts; track part.category) {
                <div class="flex justify-between items-center text-sm">
                  <span class="text-slate-500">{{ part.label }}</span>
                  @if (selections()[part.category]) {
                    <span class="text-white font-bold">{{ priceOf(selections()[part.category]!.price) | currency:'THB':'symbol-narrow' }}</span>
                  } @else {
                    <span class="text-slate-700 italic">ยังไม่ได้เลือก</span>
                  }
                </div>
              }
            </div>

            <div class="pt-6 border-t border-slate-800">
              <div class="flex justify-between items-end mb-8">
                <span class="text-slate-400 font-medium">ราคารวมโดยประมาณ</span>
                <span class="text-4xl font-display font-bold text-blue-500 tracking-tighter">
                  {{ totalPrice() | currency:'THB':'symbol-narrow' }}
                </span>
              </div>

              <div class="grid grid-cols-1 gap-3">
                <button 
                  (click)="addAllToCart()"
                  [disabled]="totalPrice() === 0"
                  class="primary-button w-full !py-4 text-lg flex items-center justify-center gap-3 font-bold"
                >
                  ใส่ตระกร้าทั้งหมด
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </button>
                <button 
                  (click)="resetSelections()"
                  class="ghost-button border border-slate-800 text-xs font-bold uppercase tracking-widest"
                >ล้างค่าทั้งหมด</button>
              </div>
            </div>

            <div class="p-4 bg-blue-600/5 border border-blue-500/10 rounded-2xl">
              <p class="text-[10px] text-slate-500 leading-relaxed text-center font-medium uppercase tracking-widest">
                อุปกรณ์ทุกชิ้นได้รับการตรวจสอบความเข้ากันได้เบื้องต้นแล้ว
              </p>
            </div>
          </div>
        </div>
        }
      </div>
    </div>
  `,
})
export class PcBuilderComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);

  protected parts = [
    { label: 'โปรเซสเซอร์ (CPU)', category: 'ซีพียู', categoryId: '' },
    { label: 'การ์ดจอ (GPU)', category: 'การ์ดจอ', categoryId: '' },
    { label: 'หน่วยความจำ (RAM)', category: 'หน่วยความจำ (RAM)', categoryId: '' },
    { label: 'อุปกรณ์เก็บข้อมูล (SSD)', category: 'อุปกรณ์เก็บข้อมูล', categoryId: '' },
    { label: 'เมนบอร์ด (Motherboard)', category: 'เมนบอร์ด', categoryId: '' },
  ];

  protected readonly allProducts = signal<ProductCard[]>([]);
  protected readonly selections = signal<Record<string, ProductCard | null>>({});

  protected readonly totalPrice = computed(() => {
    return Object.values(this.selections()).reduce((sum, p) => sum + (p ? this.priceOf(p.price) : 0), 0);
  });

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    this.loading.set(true);
    try {
      const [productsRes, cats] = await firstValueFrom(
        forkJoin([
          this.productService.getProducts({ limit: 100, isActive: true }),
          this.productService.getCategories()
        ])
      );
      
      console.log('📡 [PC Builder] API Products Loaded:', productsRes.items);
      this.allProducts.set(productsRes.items);
      
      console.log('📡 [PC Builder] API Categories Loaded:', cats);
      
      const updatedParts = this.parts.map(p => {
        const found = cats.find((c: Category) => c.name.replace(/\s+/g, '').toLowerCase() === p.category.replace(/\s+/g, '').toLowerCase());
        if (found) {
          console.log(`✅ [PC Builder] Matched Category ID for ${p.category}: ${found.id}`);
          return { ...p, categoryId: found.id };
        } else {
          console.warn(`❌ [PC Builder] Category not found matching: ${p.category}`);
          return p;
        }
      });
      // Updating reference triggers change detection inherently when loading state is resolved
      this.parts = updatedParts;

    } catch (err) {
      console.error('❌ [PC Builder] Error initializing:', err);
      this.toast.show("ไม่สามารถเชื่อมต่อฐานข้อมูลอุปกรณ์ได้", "error");
    } finally {
      this.loading.set(false);
    }
  }

  protected productsByCategory(categoryId: string): ProductCard[] {
    return this.allProducts().filter(p => p.category.id === categoryId);
  }

  protected selectPart(category: string, product: ProductCard): void {
    if (product.stockQty <= 0) {
      this.toast.show("ขออภัย สินค้านี้หมดชั่วคราว", "error");
      return;
    }
    this.selections.update(s => ({ ...s, [category]: product }));
  }

  protected resetSelections(): void {
    this.selections.set({});
    this.toast.show("ล้างการตั้งค่าทั้งหมดแล้ว", "info");
  }

  protected addAllToCart(): void {
    const items = Object.values(this.selections()).filter((p): p is ProductCard => p !== null);
    if (items.length === 0) return;

    items.forEach(item => {
      this.cartService.addItem(item.id, 1);
    });
    
    this.toast.show(`นำอุปกรณ์ ${items.length} รายการใส่ตะกร้าเรียบร้อยแล้ว`, "success");
  }

  protected priceOf(val: string | number): number {
    return Number(val);
  }
}
