import { CommonModule } from "@angular/common";
import { Component, inject, signal, computed } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type { Brand } from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";

@Component({
  selector: "app-brands-page",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-10 animate-in fade-in duration-500">
      <header class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 class="text-3xl font-display font-bold text-white mb-2 tracking-tight">คลังยี่ห้อสินค้า</h2>
          <p class="text-slate-500 text-sm italic">จัดการรายชื่อผู้ผลิตและแบรนด์ฮาร์ดแวร์ชั้นนำ</p>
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
            ➕ เพิ่มยี่ห้อใหม่
          </button>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <!-- Editor -->
        <div class="lg:col-span-4">
          <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-8 shadow-xl sticky top-28 border-t-blue-500/30">
            <h3 class="text-sm font-bold text-white mb-8 flex items-center gap-3 tracking-widest uppercase">
              <span class="w-8 h-8 bg-blue-600/20 text-blue-500 rounded-lg flex items-center justify-center text-xs">🏢</span>
              {{ editingId() ? 'แก้ไขยี่ห้อสินค้า' : 'สร้างยี่ห้อใหม่' }}
            </h3>

            <form class="space-y-6" (ngSubmit)="saveBrand()">
              <div class="space-y-2">
                <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">ชื่อยี่ห้อ (Manufacturer)</label>
                <input name="name" [(ngModel)]="model.name" required placeholder="เช่น ASUS, MSI, NVIDIA" class="bg-slate-950 border-slate-800 text-white" />
              </div>

              <div class="space-y-2">
                <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">เว็บไซต์ทางการ</label>
                <input name="website" [(ngModel)]="model.website" placeholder="https://..." class="bg-slate-950 border-slate-800 text-blue-400 font-mono" />
              </div>

              <div class="space-y-2">
                <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">คำอธิบาย</label>
                <textarea name="description" [(ngModel)]="model.description" rows="4" placeholder="ข้อมูลเบื้องต้นเกี่ยวกับแบรนด์..." class="bg-slate-950 border-slate-800 text-slate-300"></textarea>
              </div>

              <div class="pt-4">
                <button type="submit" class="primary-button w-full !py-4 shadow-blue-900/40 font-bold uppercase tracking-widest">
                  {{ editingId() ? '💾 บันทึกการเปลี่ยนแปลง' : '🚀 เพิ่มลงระบบ' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Table -->
        <div class="lg:col-span-8">
          <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl relative">
            <div class="overflow-x-auto custom-scrollbar">
              <table class="w-full text-left border-collapse">
                <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  <tr>
                    <th class="px-8 py-5 w-10">
                      <input type="checkbox" (change)="toggleAll($event)" [checked]="allSelected()" class="w-4 h-4 rounded border-slate-700 bg-slate-800 text-blue-600" />
                    </th>
                    <th class="px-8 py-5">ยี่ห้อและเว็บไซต์</th>
                    <th class="px-8 py-5 text-right">จำนวนสินค้า</th>
                    <th class="px-8 py-5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/50 text-slate-300">
                  @for (brand of brands(); track brand.id) {
                    <tr class="group hover:bg-slate-800/30 transition-colors">
                      <td class="px-8 py-6">
                        <input type="checkbox" (change)="toggleSelection(brand.id)" [checked]="selectedIds().has(brand.id)" class="w-4 h-4 rounded border-slate-700 bg-slate-800 text-blue-600" />
                      </td>
                      <td class="px-8 py-6">
                        <div class="flex flex-col">
                          <span class="text-white font-bold text-sm mb-1 group-hover:text-blue-400 transition-colors">{{ brand.name }}</span>
                          <a [href]="brand.website" target="_blank" class="text-[10px] text-blue-500 hover:underline truncate max-w-xs">{{ brand.website || 'ไม่มีข้อมูลเว็บไซต์' }}</a>
                        </div>
                      </td>
                      <td class="px-8 py-6 text-right">
                        <span class="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-blue-400 text-[10px] font-bold uppercase tracking-tighter">
                          {{ brand._count?.products ?? 0 }} รายการ
                        </span>
                      </td>
                      <td class="px-8 py-6 text-right">
                        <div class="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button (click)="editBrand(brand)" class="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center shadow-inner">📝</button>
                          
                          @if (auth.isAdmin()) {
                            <button (click)="deleteBrand(brand.id)" class="w-9 h-9 rounded-xl bg-rose-600/10 text-rose-400 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center shadow-inner">🗑️</button>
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
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
  `]
})
export class BrandsPageComponent {
  private readonly adminService = inject(AdminService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly brands = signal<Brand[]>([]);
  protected readonly editingId = signal<string | null>(null);
  protected readonly selectedIds = signal<Set<string>>(new Set());
  
  protected model = { name: "", description: "", website: "" };

  protected readonly allSelected = computed(() => 
    this.brands().length > 0 && this.selectedIds().size === this.brands().length
  );

  constructor() {
    void this.loadBrands();
  }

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
      this.selectedIds.set(new Set(this.brands().map(b => b.id)));
    } else {
      this.selectedIds.set(new Set());
    }
  }

  protected editBrand(brand: Brand): void {
    this.editingId.set(brand.id);
    this.model.name = brand.name;
    this.model.description = brand.description ?? "";
    this.model.website = brand.website ?? "";
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected resetForm(): void {
    this.editingId.set(null);
    this.model = { name: "", description: "", website: "" };
  }

  protected async saveBrand(): Promise<void> {
    if (!this.model.name) return;

    try {
      const editingId = this.editingId();
      if (editingId) {
        await firstValueFrom(this.adminService.updateBrand(editingId, {
          name: this.model.name,
          description: this.model.description || null,
          website: this.model.website || null,
        }));
        this.toast.show("อัปเดตแบรนด์สินค้าเรียบร้อย", "success");
      } else {
        await firstValueFrom(this.adminService.createBrand({
          name: this.model.name,
          description: this.model.description || undefined,
          website: this.model.website || undefined,
        }));
        this.toast.show("เพิ่มยี่ห้อสินค้าใหม่สำเร็จ", "success");
      }

      this.resetForm();
      await this.loadBrands();
    } catch {
      this.toast.show("เกิดข้อผิดพลาดในการบันทึก", "error");
    }
  }

  protected async deleteBrand(brandId: string): Promise<void> {
    if (!window.confirm("ต้องการลบยี่ห้อนี้และสินค้าที่เกี่ยวข้อง (ถ้ามี) หรือไม่?")) return;

    try {
      await firstValueFrom(this.adminService.deleteBrand(brandId));
      this.toast.show("ลบยี่ห้อถาวรสำเร็จ", "success");
      await this.loadBrands();
    } catch {
      this.toast.show("ไม่สามารถลบได้ เนื่องจากมีการผูกข้อมูลกับสินค้าในระบบ", "error");
    }
  }

  protected async bulkDelete(): Promise<void> {
    const ids = Array.from(this.selectedIds());
    if (ids.length === 0) return;

    if (!window.confirm(`ลบยี่ห้อที่เลือกทั้งหมด ${ids.length} รายการ?`)) return;

    try {
      for (const id of ids) {
        await firstValueFrom(this.adminService.deleteBrand(id));
      }
      this.toast.show(`ลบสำเร็จ ${ids.length} รายการ`, "success");
      this.selectedIds.set(new Set());
      await this.loadBrands();
    } catch {
      this.toast.show("บางรายการไม่สามารถลบได้", "error");
    }
  }

  private async loadBrands(): Promise<void> {
    try {
      const result = await firstValueFrom(this.adminService.getBrands());
      this.brands.set(result);
    } catch {
      this.toast.show("เกิดข้อผิดพลาดในการโหลดข้อมูลแบรนด์", "error");
    }
  }
}
