import { CommonModule } from "@angular/common";
import { Component, inject, signal, OnInit, OnDestroy } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { Subject, firstValueFrom } from "rxjs";
import { debounceTime, distinctUntilChanged } from "rxjs/operators";
import type { Brand, Category } from "../../core/models/domain.models";
import { CatalogService } from "../../core/services/catalog.service";
import { ProductListComponent } from "../../shared/components/product-list.component";

@Component({
  selector: "app-catalog-page",
  standalone: true,
  imports: [CommonModule, FormsModule, ProductListComponent, RouterLink],
  template: `
    <style>
      .hide-scrollbar {
        -ms-overflow-style: none;  /* IE and Edge */
        scrollbar-width: none;  /* Firefox */
      }
      .hide-scrollbar::-webkit-scrollbar {
        display: none; /* Chrome, Safari and Opera */
      }
    </style>
    <!-- Hero Section -->
    <section class="relative overflow-hidden bg-slate-950 py-24 sm:py-32 rounded-[40px] mb-12 border border-slate-900 shadow-2xl">
      <div class="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-slate-950 to-orange-900/10 pointer-events-none"></div>
      
      <div class="relative z-10 px-8 text-center max-w-4xl mx-auto">
        <span class="inline-block px-4 py-1.5 mb-6 text-xs font-bold tracking-widest text-blue-400 uppercase bg-blue-900/30 border border-blue-800/50 rounded-full">
          ร้านค้าออนไลน์ PC HUB
        </span>
        <h1 class="text-5xl md:text-7xl font-display font-bold text-white mb-8 leading-[1.1]">
          ฮาร์ดแวร์ระดับพรีเมียม <br/>
          <span class="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">สร้างมาเพื่อประสิทธิภาพสูงสุด</span>
        </h1>
        <p class="text-lg md:text-xl text-slate-400 leading-relaxed max-w-2xl mx-auto mb-10">
          จุดหมายปลายทางสำหรับผู้ที่หลงใหลในคอมพิวเตอร์ ระบบคลังสินค้าที่แม่นยำรวมกับอุปกรณ์เกมมิ่งประสิทธิภาพสูง
        </p>
        <div class="flex flex-wrap justify-center gap-4">
          <a routerLink="/catalog" class="primary-button !px-10 cursor-pointer font-bold">เลือกชมรายการสินค้า</a>
          <a routerLink="/pc-builder" class="ghost-button !px-10 border border-slate-800 cursor-pointer font-bold">จัดสเปกคอมพิวเตอร์</a>
        </div>
      </div>

      <!-- สถิติร้านค้า -->
      <div class="relative z-10 mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 px-8 border-t border-slate-900 pt-12">
        <div class="text-center">
          <strong class="block text-3xl font-display text-white mb-1">{{ categories().length }}+</strong>
          <span class="text-xs font-bold text-slate-500 uppercase tracking-widest">หมวดหมู่สินค้า</span>
        </div>
        <div class="text-center">
          <strong class="block text-3xl font-display text-white mb-1">{{ brands().length }}+</strong>
          <span class="text-xs font-bold text-slate-500 uppercase tracking-widest">ยี่ห้อชั้นนำ</span>
        </div>
        <div class="text-center">
          <strong class="block text-3xl font-display text-white mb-1">100%</strong>
          <span class="text-xs font-bold text-slate-500 uppercase tracking-widest">สต็อกแม่นยำ</span>
        </div>
        <div class="text-center">
          <strong class="block text-3xl font-display text-white mb-1">24/7</strong>
          <span class="text-xs font-bold text-slate-500 uppercase tracking-widest">บริการช่วยเหลือ</span>
        </div>
      </div>
    </section>

    <!-- รายการสินค้า -->
    <section id="products" class="space-y-10">
      <header class="flex flex-col gap-6 border-b border-slate-900 pb-8">
        <div>
          <h2 class="text-3xl font-display font-bold text-white">สินค้ามาใหม่ล่าสุด</h2>
          <p class="text-slate-500 text-sm mt-1">อุปกรณ์ประสิทธิภาพสูงสำหรับการประกอบคอมพิวเตอร์เครื่องถัดไปของคุณ</p>
        </div>

        <!-- ตัวกรองสินค้า -->
        <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-slate-900/40 p-4 rounded-3xl border border-slate-800">
          
          <!-- Search Bar -->
          <div class="relative w-full md:w-80">
            <svg class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input 
              type="text" 
              placeholder="ค้นหาชื่อสินค้า หรือ SKU..." 
              (input)="searchSubject.next($any($event.target).value)"
              class="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-2xl pl-11 pr-4 py-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-600"
            />
          </div>

          <div class="flex flex-col sm:flex-row gap-4 items-center w-full md:w-auto">
            <!-- Brand Dropdown -->
            <div class="relative w-full sm:w-48">
              <select 
                (change)="selectedBrandId.set($any($event.target).value)"
                class="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-2xl pl-4 pr-10 py-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all appearance-none cursor-pointer"
              >
                <option value="">ทุกแบรนด์</option>
                @for (brand of brands(); track brand.id) {
                  <option [value]="brand.id">{{ brand.name }}</option>
                }
              </select>
              <div class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Category Chips -->
        <div class="flex flex-nowrap gap-3 mt-4 pb-4 overflow-x-auto hide-scrollbar">
          <button 
            (click)="selectCategory('')" 
            class="px-5 py-2 rounded-full text-xs font-bold transition-all border flex-shrink-0 whitespace-nowrap"
            [ngClass]="selectedCategoryId() === '' ? 'bg-blue-600 text-white border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'"
          >
            ทั้งหมด
          </button>
          
          @for (category of categories(); track category.id) {
            <button 
              (click)="selectCategory(category.id)" 
              class="px-5 py-2 rounded-full text-xs font-bold transition-all border flex-shrink-0 whitespace-nowrap"
              [ngClass]="selectedCategoryId() === category.id ? 'bg-blue-600 text-white border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'"
             >
              {{ category.name }}
            </button>
          }
        </div>
      </header>

      <app-product-list 
        [categoryId]="selectedCategoryId()"
        [brandId]="selectedBrandId()"
        [searchTerm]="searchTerm()"
      ></app-product-list>
    </section>
  `,
})
export class CatalogPageComponent implements OnInit, OnDestroy {
  private readonly catalogService = inject(CatalogService);
  
  protected readonly categories = signal<Category[]>([]);
  protected readonly brands = signal<Brand[]>([]);

  // Filter States
  protected readonly selectedCategoryId = signal<string>('');
  protected readonly selectedBrandId = signal<string>('');
  protected readonly searchTerm = signal<string>('');

  protected readonly searchSubject = new Subject<string>();

  ngOnInit() {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(term => {
      this.searchTerm.set(term);
    });
    
    void this.loadMeta();
  }

  ngOnDestroy() {
    this.searchSubject.complete();
  }

  selectCategory(categoryId: string) {
    this.selectedCategoryId.set(categoryId);
  }

  private async loadMeta(): Promise<void> {
    const [categories, brands] = await Promise.all([
      firstValueFrom(this.catalogService.getCategories()),
      firstValueFrom(this.catalogService.getBrands()),
    ]);

    this.categories.set(categories);
    this.brands.set(brands);
  }
}
