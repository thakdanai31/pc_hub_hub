import { CommonModule, CurrencyPipe } from "@angular/common";
import { Component, inject, signal, computed } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type {
  Brand,
  Category,
  ProductAttribute,
  ProductCard,
  ProductDetail,
} from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";

interface ProductFormModel {
  sku: string;
  name: string;
  description: string;
  price: number;
  stockQty: number;
  warrantyMonths: number;
  isActive: boolean;
  categoryId: string;
  brandId: string;
  attributesText: string;
}

function emptyProductForm(): ProductFormModel {
  return {
    sku: "",
    name: "",
    description: "",
    price: 0,
    stockQty: 0,
    warrantyMonths: 0,
    isActive: true,
    categoryId: "",
    brandId: "",
    attributesText: "",
  };
}

@Component({
  selector: "app-products-page",
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe],
  template: `
    <div class="space-y-10 animate-in fade-in duration-500">
      <!-- Header -->
      <header class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 class="text-3xl font-display font-bold text-white mb-2 tracking-tight">คลังสินค้าฮาร์ดแวร์</h2>
          <p class="text-slate-500 text-sm italic">ระบบจัดการ SKU และควบคุมการแสดงผลระดับพรีเมียม</p>
        </div>
        
        <div class="flex items-center gap-4">
          @if (selectedIds().size > 0) {
            <button 
              (click)="bulkDelete()" 
              class="bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 px-6 rounded-xl shadow-lg shadow-rose-900/20 transition-all flex items-center gap-2 scale-105"
            >
              🗑️ ลบที่เลือก ({{ selectedIds().size }})
            </button>
          }
          <button (click)="resetForm()" class="ghost-button border border-slate-800 text-[10px] font-bold uppercase tracking-widest px-6">
            ➕ เพิ่มสินค้าใหม่
          </button>
        </div>
      </header>

      <!-- Editor Section (Full Width) -->
      <div class="bg-slate-900/40 backdrop-blur-2xl border border-slate-800/50 rounded-[40px] p-8 lg:p-12 shadow-2xl relative overflow-hidden group">
        <!-- Background Glow -->
        <div class="absolute -top-24 -right-24 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full pointer-events-none group-hover:bg-blue-600/20 transition-all duration-700"></div>
        <div class="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none group-hover:bg-indigo-600/20 transition-all duration-700"></div>

        <div class="relative z-10">
          <h3 class="text-sm font-bold text-white mb-10 flex items-center gap-3 tracking-widest uppercase">
            <span class="w-10 h-10 bg-blue-600/20 text-blue-500 rounded-2xl flex items-center justify-center text-sm shadow-inner border border-blue-500/20">
              {{ editingProductId() ? '📝' : '🚀' }}
            </span>
            {{ editingProductId() ? 'แก้ไขข้อมูลพรีเมียม' : 'สร้าง SKU ใหม่ในระบบ' }}
          </h3>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-16">
            <!-- Left: Text Form -->
            <form class="space-y-8" (ngSubmit)="saveProduct()">
              <div class="grid grid-cols-2 gap-6">
                <div class="space-y-3">
                  <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">รหัสสินค้า (SKU)</label>
                  <input name="sku" [(ngModel)]="model.sku" [disabled]="!!editingProductId()" placeholder="CPU-INT-..." 
                         class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl h-14" />
                </div>
                <div class="space-y-3">
                  <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">ราคา (THB)</label>
                  <div class="relative">
                    <input type="number" name="price" [(ngModel)]="model.price" min="1" 
                           class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl h-14 pl-12 text-blue-400 font-bold" />
                    <span class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600 font-bold text-xs">฿</span>
                  </div>
                </div>
              </div>

              <div class="space-y-3">
                <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">ชื่อสินค้า / รุ่นฮาร์ดแวร์</label>
                <input name="name" [(ngModel)]="model.name" placeholder="เช่น Intel Core i9-14900K" 
                       class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl h-14" />
              </div>

              <div class="grid grid-cols-2 gap-6">
                <div class="space-y-3">
                  <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">หมวดหมู่</label>
                  <select name="categoryId" [(ngModel)]="model.categoryId" 
                          class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl h-14 appearance-none">
                    <option value="">เลือกหมวดหมู่</option>
                    @for (category of categories(); track category.id) {
                      <option [value]="category.id">{{ category.name }}</option>
                    }
                  </select>
                </div>
                <div class="space-y-3">
                  <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">ยี่ห้อ (Brand)</label>
                  <select name="brandId" [(ngModel)]="model.brandId" 
                          class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl h-14">
                    <option value="">เลือกยี่ห้อ</option>
                    @for (brand of brands(); track brand.id) {
                      <option [value]="brand.id">{{ brand.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-6">
                <div class="space-y-3">
                  <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">จำนวนสต็อก</label>
                  <input type="number" name="stockQty" [(ngModel)]="model.stockQty" min="0" 
                         class="bg-slate-950/50 border-slate-800 rounded-2xl h-14" />
                </div>
                <div class="space-y-3">
                  <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">ระยะประกัน (เดือน)</label>
                  <input type="number" name="warrantyMonths" [(ngModel)]="model.warrantyMonths" min="0" 
                         class="bg-slate-950/50 border-slate-800 rounded-2xl h-14" />
                </div>
              </div>

              <div class="space-y-3">
                <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">รายละเอียดสินค้า (Description)</label>
                <textarea name="description" [(ngModel)]="model.description" rows="3" placeholder="ระบุรายละเอียดทางเทคนิคหรือจุดเด่นของสินค้า..." 
                          class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl p-4 w-full resize-none"></textarea>
              </div>

              <div class="space-y-3">
                <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1">คุณสมบัติ (Specifications)</label>
                <textarea name="attributesText" [(ngModel)]="model.attributesText" rows="4" placeholder="Format -> ชื่อคุณสมบัติ: ค่าที่ระบุ (เช่น Color: Black)" 
                          class="bg-slate-950/50 border-slate-800 focus:border-blue-500/50 focus:ring-blue-500/20 rounded-2xl p-4 w-full font-mono text-xs resize-none"></textarea>
                <p class="text-[9px] text-slate-600 italic px-2">💡 ใส่หนึ่งรายการต่อหนึ่งบรรทัด โดยคั่นด้วยเครื่องหมาย ":"</p>
              </div>

              <div class="flex items-center gap-4 py-4 px-6 bg-slate-950/30 rounded-2xl border border-slate-800/50">
                <label class="flex items-center gap-4 cursor-pointer group/check">
                  <div class="relative flex items-center justify-center">
                    <input type="checkbox" name="isActive" [(ngModel)]="model.isActive" 
                           class="w-6 h-6 rounded-lg border-slate-700 bg-slate-800 text-blue-600 focus:ring-offset-slate-900 transition-all cursor-pointer" />
                  </div>
                  <span class="text-sm font-bold text-slate-400 group-hover/check:text-white transition-colors">เปิดแสดงผลในหน้าร้านทันที</span>
                </label>
              </div>

              <div class="pt-6">
                <button type="submit" [disabled]="isUploading()"
                        class="primary-button w-full !py-5 shadow-blue-900/40 font-bold uppercase tracking-[0.2em] text-sm relative overflow-hidden group/btn disabled:opacity-50">
                  <span class="relative z-10 flex items-center justify-center gap-3">
                    @if (isUploading()) {
                      <span class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      กำลังดำเนินการ...
                    } @else {
                      {{ editingProductId() ? '💾 บันทึกการเปลี่ยนแปลง' : '🚀 เพิ่มสินค้าลงคลัง' }}
                    }
                  </span>
                  <div class="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500"></div>
                </button>
              </div>
            </form>

            <!-- Right: Image Upload Section -->
            <div class="space-y-8">
              <div class="space-y-3">
                <label class="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 ml-1 flex justify-between items-center">
                  <span>ภาพประกอบสินค้า (Media Assets)</span>
                  <span class="text-blue-500 font-mono">{{ selectedFiles().length }}/5</span>
                </label>

                <!-- Drag & Drop Zone -->
                <div 
                  (dragover)="onDragOver($event)"
                  (dragleave)="onDragLeave($event)"
                  (drop)="onDrop($event)"
                  (click)="fileInput.click()"
                  class="image-upload-zone relative aspect-[16/9] lg:aspect-auto lg:h-[300px] rounded-[32px] flex flex-col items-center justify-center gap-4 cursor-pointer overflow-hidden group/upload"
                  [class.is-dragging]="isDragging()"
                >
                  <!-- Glass Layer -->
                  <div class="absolute inset-0 bg-slate-950/40 backdrop-blur-md group-hover/upload:bg-slate-900/40 transition-all duration-500"></div>
                  
                  <!-- Animated Border -->
                  <div class="absolute inset-0 border-2 border-dashed border-slate-800 group-hover/upload:border-blue-500/50 transition-all duration-500 m-2 rounded-[28px]"></div>

                  <div class="relative z-10 flex flex-col items-center text-center p-8">
                    <div class="w-16 h-16 bg-blue-600/10 text-blue-500 rounded-2xl flex items-center justify-center text-2xl mb-4 group-hover/upload:scale-110 group-hover/upload:rotate-6 transition-all duration-500">
                      📸
                    </div>
                    <p class="text-white font-bold text-lg mb-1">ลากและวางรูปภาพที่นี่</p>
                    <p class="text-slate-500 text-sm">หรือคลิกเพื่อเลือกไฟล์ (JPG, PNG, WebP)</p>
                  </div>

                  <input #fileInput type="file" multiple (change)="onFileSelected($event)" accept="image/*" class="hidden" />
                </div>
              </div>

              <!-- Preview List -->
              @if (selectedFiles().length > 0) {
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-in slide-in-from-bottom-4 duration-500">
                  @for (fileObj of selectedFiles(); track $index) {
                    <div class="preview-card group/card relative aspect-square rounded-2xl overflow-hidden border border-slate-800/50 bg-slate-950/50 shadow-xl transition-all hover:border-blue-500/30">
                      <img [src]="fileObj.preview" class="w-full h-full object-cover transition-transform duration-700 group-hover/card:scale-110" />
                      
                      <!-- Overlay Actions -->
                      <div class="absolute inset-0 bg-slate-950/60 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3">
                        <div class="flex justify-end">
                          <button (click)="removeFile($index); $event.stopPropagation()" class="w-8 h-8 bg-rose-600/20 text-rose-500 rounded-lg flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all">
                            🗑️
                          </button>
                        </div>
                        
                        <button (click)="setPrimary($index); $event.stopPropagation()" 
                                [class]="fileObj.isPrimary ? 'bg-blue-600 text-white' : 'bg-white/10 text-white hover:bg-white/20'"
                                class="w-full py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider backdrop-blur-md transition-all">
                          {{ fileObj.isPrimary ? '✨ รูปหลัก' : 'ตั้งเป็นรูปหลัก' }}
                        </button>
                      </div>

                      @if (fileObj.isPrimary) {
                        <div class="absolute top-3 left-3 w-6 h-6 bg-blue-600 text-white rounded-lg flex items-center justify-center text-[10px] shadow-lg shadow-blue-600/40 border border-blue-400/30">
                          ⭐
                        </div>
                      }
                    </div>
                  }
                </div>
              } @else {
                <div class="p-8 border border-slate-800/50 border-dashed rounded-[32px] text-center bg-slate-950/20">
                  <p class="text-slate-600 text-sm italic">ยังไม่มีการเลือกรูปภาพประกอบสินค้า</p>
                </div>
              }
            </div>
          </div>
        </div>
      </div>

      <!-- Products Table Section -->
      <div class="space-y-6">
        <h4 class="text-[11px] font-bold uppercase tracking-[0.3em] text-slate-500 flex items-center gap-4">
          <span>รายการสินค้าทั้งหมด</span>
          <div class="flex-1 h-px bg-slate-800"></div>
        </h4>

        <div class="bg-slate-900/40 backdrop-blur-xl border border-slate-800/50 rounded-[40px] overflow-hidden shadow-2xl relative">
          <div class="overflow-x-auto custom-scrollbar">
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                <tr>
                  <th class="px-8 py-6 w-10">
                    <input type="checkbox" (change)="toggleAll($event)" [checked]="allSelected()" class="w-5 h-5 rounded border-slate-700 bg-slate-800 text-blue-600" />
                  </th>
                  <th class="px-6 py-6 text-xs">ข้อมูลพรีเมียม SKU</th>
                  <th class="px-6 py-6 text-xs">สต็อกคงเหลือ</th>
                  <th class="px-6 py-6 text-xs">ราคาต่อหน่วย</th>
                  <th class="px-6 py-6 text-xs">การแสดงผล</th>
                  <th class="px-8 py-6 text-right text-xs">จัดการ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/40 text-slate-300">
                @for (product of products(); track product.id) {
                  <tr class="group hover:bg-slate-800/30 transition-all duration-300">
                    <td class="px-8 py-8">
                      <input type="checkbox" (change)="toggleSelection(product.id)" [checked]="selectedIds().has(product.id)" class="w-5 h-5 rounded border-slate-700 bg-slate-800 text-blue-600" />
                    </td>
                    <td class="px-6 py-8">
                      <div class="flex items-center gap-6">
                        <div class="w-14 h-14 rounded-2xl bg-slate-950/50 border border-slate-800/50 overflow-hidden flex-shrink-0">
                          @if (product.images.length > 0) {
                            <img [src]="product.images[0].imageUrl" class="w-full h-full object-cover" />
                          } @else {
                            <div class="w-full h-full flex items-center justify-center text-slate-700 text-xl font-bold bg-gradient-to-br from-slate-900 to-slate-950">
                              {{ product.name.charAt(0) }}
                            </div>
                          }
                        </div>
                        <div class="flex flex-col">
                          <span class="text-white font-bold text-[15px] mb-1.5 group-hover:text-blue-400 transition-colors duration-300">{{ product.name }}</span>
                          <div class="flex items-center gap-3">
                            <span class="px-2 py-0.5 bg-slate-950 text-slate-500 rounded text-[9px] font-mono border border-slate-800 uppercase tracking-wider">{{ product.sku }}</span>
                            <span class="text-[10px] text-slate-600 font-medium tracking-wide uppercase">{{ product.brand.name }}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-8">
                      <div class="flex flex-col gap-1.5">
                        <span class="text-white font-bold text-sm">{{ product.stockQty }} ชิ้น</span>
                        <div class="w-24 h-1 bg-slate-800 rounded-full overflow-hidden">
                          <div class="h-full rounded-full transition-all duration-1000" 
                               [style.width.%]="Math.min(100, product.stockQty * 2)"
                               [class]="product.stockQty > 5 ? 'bg-emerald-500' : 'bg-rose-500'"></div>
                        </div>
                      </div>
                    </td>
                    <td class="px-6 py-8 font-display font-bold text-white text-[15px] tracking-tight">
                      {{ priceOf(product.price) | currency:'THB':'symbol-narrow' }}
                    </td>
                    <td class="px-6 py-8">
                      @if (product.isActive) {
                        <div class="flex items-center gap-2 text-emerald-500">
                          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span class="text-[10px] font-bold uppercase tracking-widest">Live Online</span>
                        </div>
                      } @else {
                        <div class="flex items-center gap-2 text-slate-600">
                          <span class="w-2 h-2 rounded-full bg-slate-600"></span>
                          <span class="text-[10px] font-bold uppercase tracking-widest">Offline</span>
                        </div>
                      }
                    </td>
                    <td class="px-8 py-8 text-right">
                      <div class="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-4 group-hover:translate-x-0">
                        <button (click)="editProduct(product.id)" class="w-11 h-11 rounded-2xl bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center shadow-lg border border-blue-500/10" title="แก้ไขข้อมูล">
                          📝
                        </button>
                        @if (auth.isAdmin()) {
                          <button (click)="deleteProduct(product.id)" class="w-11 h-11 rounded-2xl bg-rose-600/10 text-rose-400 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center shadow-lg border border-rose-500/10" title="ลบถาวร">
                            🗑️
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
    
    .image-upload-zone.is-dragging {
      border-color: #3b82f6 !important;
      background: rgba(59, 130, 246, 0.05) !important;
      transform: scale(0.98);
    }

    input[type="number"]::-webkit-inner-spin-button,
    input[type="number"]::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
  `]
})
export class ProductsPageComponent {
  private readonly adminService = inject(AdminService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly products = signal<ProductCard[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly brands = signal<Brand[]>([]);
  protected readonly editingProductId = signal<string | null>(null);
  protected readonly selectedIds = signal<Set<string>>(new Set());
  
  // Image Upload State
  protected readonly selectedFiles = signal<{ file: File; preview: string; isPrimary: boolean }[]>([]);
  protected readonly isDragging = signal(false);
  protected readonly isUploading = signal(false);

  protected model = emptyProductForm();
  protected readonly Math = Math;

  protected readonly allSelected = computed(() => 
    this.products().length > 0 && this.selectedIds().size === this.products().length
  );

  constructor() {
    void this.loadMeta();
    void this.loadProducts();
  }

  // --- Image Upload Handlers ---

  protected onFileSelected(event: any): void {
    const files = event.target.files as FileList;
    this.processFiles(files);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files) this.processFiles(files);
  }

  private processFiles(files: FileList): void {
    const current = this.selectedFiles();
    if (current.length + files.length > 5) {
      this.toast.show("จำกัดรูปภาพสูงสุด 5 รูปต่อสินค้า", "info");
      return;
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selectedFiles.update(prev => [
          ...prev,
          { file, preview: e.target.result, isPrimary: prev.length === 0 }
        ]);
      };
      reader.readAsDataURL(file);
    }
  }

  protected removeFile(index: number): void {
    this.selectedFiles.update(prev => {
      const next = [...prev];
      const removed = next.splice(index, 1)[0];
      if (removed.isPrimary && next.length > 0) {
        next[0].isPrimary = true;
      }
      return next;
    });
  }

  protected setPrimary(index: number): void {
    this.selectedFiles.update(prev => 
      prev.map((f, i) => ({ ...f, isPrimary: i === index }))
    );
  }

  // --- CRUD Operations ---

  protected toggleSelection(id: string): void {
    this.selectedIds.update(set => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected toggleAll(event: any): void {
    if (event.target.checked) {
      this.selectedIds.set(new Set(this.products().map(p => p.id)));
    } else {
      this.selectedIds.set(new Set());
    }
  }

  protected async editProduct(productId: string): Promise<void> {
    try {
      const product = await firstValueFrom(this.adminService.getProduct(productId));
      this.fillForm(product);
      this.editingProductId.set(productId);
      this.selectedFiles.set([]); // Clear selected files when editing (images already exist in DB)
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      this.toast.show("ขออภัย ไม่สามารถดึงข้อมูลสินค้าได้", "error");
    }
  }

  protected resetForm(): void {
    this.editingProductId.set(null);
    this.model = emptyProductForm();
    this.selectedFiles.set([]);
  }

  protected async saveProduct(): Promise<void> {
    if (!this.model.name || !this.model.sku) {
      this.toast.show("กรุณาระบุชื่อสินค้าและ SKU", "error");
      return;
    }

    if (this.model.price <= 0) {
      this.toast.show("กรุณาระบุราคาที่มากกว่า 0 บาท", "error");
      return;
    }

    if (!this.model.categoryId || !this.model.brandId) {
      this.toast.show("กรุณาเลือกหมวดหมู่และยี่ห้อ", "info");
      return;
    }

    this.isUploading.set(true);

    try {
      const attributes = this.parseAttributes(this.model.attributesText);
      const editingProductId = this.editingProductId();
      let productId = editingProductId;

      const payload = {
        name: this.model.name,
        sku: this.model.sku,
        description: this.model.description,
        price: Number(this.model.price),
        stockQty: Number(this.model.stockQty),
        warrantyMonths: Number(this.model.warrantyMonths),
        isActive: this.model.isActive,
        categoryId: this.model.categoryId,
        brandId: this.model.brandId,
      };

      if (editingProductId) {
        await firstValueFrom(this.adminService.updateProduct(editingProductId, payload));
        await firstValueFrom(this.adminService.updateProductAttributes(editingProductId, attributes));
        this.toast.show("อัปเดตข้อมูลสินค้าสำเร็จ", "success");
      } else {
        const product = await firstValueFrom(this.adminService.createProduct({
          ...payload,
          attributes,
        }));
        productId = product.id;
        this.toast.show("บันทึกข้อมูลสินค้าเรียบร้อย กำลังเริ่มอัปโหลดรูปภาพ...", "success");
      }

      // --- Upload Images ---
      if (productId && this.selectedFiles().length > 0) {
        console.log(`[Frontend] Starting image upload for product: ${productId}`);
        const files = this.selectedFiles();
        for (const [index, item] of files.entries()) {
          try {
            console.log(`[Frontend] Uploading image ${index + 1}/${files.length}...`);
            await firstValueFrom(this.adminService.uploadProductImage(productId, item.file, item.isPrimary));
          } catch (err) {
            console.error(`Failed to upload image ${index + 1}:`, err);
            this.toast.show(`อัปโหลดรูปภาพที่ ${index + 1} ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง`, "error");
            this.isUploading.set(false);
            return; // Stop and keep form open if upload fails
          }
        }
        this.toast.show("อัปโหลดรูปภาพครบทุกรายการสำเร็จ ✨", "success");
      }

      this.resetForm();
      await this.loadProducts();
    } catch (err) {
      console.error("Save product failed:", err);
      this.toast.show("เกิดข้อผิดพลาดทางเทคนิคในการบันทึกข้อมูล", "error");
    } finally {
      this.isUploading.set(false);
    }
  }

  protected async toggleActive(product: ProductCard): Promise<void> {
    try {
      await firstValueFrom(this.adminService.updateProduct(product.id, { isActive: !product.isActive }));
      this.toast.show(`เปลี่ยนสถานะเป็น ${!product.isActive ? 'เปิด' : 'ปิด'} การแสดงผลเรียบร้อย`, "success");
      await this.loadProducts();
    } catch {
      this.toast.show("ไม่สามารถเปลี่ยนสถานะสินค้าได้", "error");
    }
  }

  protected async deleteProduct(productId: string): Promise<void> {
    if (!window.confirm("คำเตือน: คุณกำลังจะลบสินค้านี้ออกจากฐานข้อมูลอย่างถาวร ยืนยันหรือไม่?")) return;

    try {
      await firstValueFrom(this.adminService.deleteProduct(productId));
      this.toast.show("ลบสินค้าถาวรเรียบร้อย", "success");
      await this.loadProducts();
    } catch {
      this.toast.show("ไม่สามารถลบสินค้าได้ เนื่องจากมีการผูกกับออเดอร์ในระบบ", "error");
    }
  }

  protected async bulkDelete(): Promise<void> {
    const ids = Array.from(this.selectedIds());
    if (ids.length === 0) return;

    if (!window.confirm(`ยืนยันการลบรายการที่เลือกทั้งหมด ${ids.length} รายการ? (เฉพาะผู้ดูแลระบบ)`)) return;

    try {
      // สำหรับความเรียบง่าย จะวนลูปลบ (ในระบบจริงควรมี Bulk API)
      for (const id of ids) {
        await firstValueFrom(this.adminService.deleteProduct(id));
      }
      this.toast.show(`ลบสำเร็จทั้งหมด ${ids.length} รายการ`, "success");
      this.selectedIds.set(new Set());
      await this.loadProducts();
    } catch {
      this.toast.show("บางรายการไม่สามารถลบได้", "error");
    }
  }

  protected priceOf(value: number | string): number {
    return Number(value);
  }

  private parseAttributes(rawText: string): ProductAttribute[] {
    const attributes: ProductAttribute[] = [];
    const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        attributes.push({ name: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() });
      }
    }
    return attributes;
  }

  private fillForm(product: ProductDetail): void {
    this.model = {
      sku: product.sku,
      name: product.name,
      description: product.description ?? "",
      price: Number(product.price),
      stockQty: product.stockQty,
      warrantyMonths: product.warrantyMonths,
      isActive: product.isActive,
      categoryId: product.category.id,
      brandId: product.brand.id,
      attributesText: product.attributes.map(a => `${a.name}:${a.value}`).join("\n"),
    };
  }

  private async loadMeta(): Promise<void> {
    try {
      const [categories, brands] = await Promise.all([
        firstValueFrom(this.adminService.getCategories()),
        firstValueFrom(this.adminService.getBrands()),
      ]);
      this.categories.set(categories);
      this.brands.set(brands);
    } catch {
      this.toast.show("ไม่สามารถเชื่อมต่อข้อมูลแบรนด์/หมวดหมู่", "error");
    }
  }

  private async loadProducts(): Promise<void> {
    try {
      const result = await firstValueFrom(this.adminService.getProducts({ limit: 100 }));
      this.products.set(result.items);
    } catch {
      this.toast.show("คลังสินค้าออฟไลน์", "error");
    }
  }
}
