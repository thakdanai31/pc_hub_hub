import { CommonModule } from "@angular/common";
import { Component, inject, signal, computed } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type { Category } from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";

@Component({
  selector: "app-categories-page",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-10 animate-in fade-in duration-500">
      <header class="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 class="text-3xl font-display font-bold text-white mb-2 tracking-tight">คลังหมวดหมู่สินค้า</h2>
          <p class="text-slate-500 text-sm italic">จัดระเบียบโครงสร้างฮาร์ดแวร์และ SKU</p>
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
            ➕ เพิ่มหมวดหมู่ใหม่
          </button>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <!-- Editor -->
        <div class="lg:col-span-4">
          <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-8 shadow-xl sticky top-28 border-t-blue-500/30">
            <h3 class="text-sm font-bold text-white mb-8 flex items-center gap-3 tracking-widest uppercase">
              <span class="w-8 h-8 bg-blue-600/20 text-blue-500 rounded-lg flex items-center justify-center text-xs">🏷️</span>
              {{ editingId() ? 'แก้ไขหมวดหมู่' : 'สร้างหมวดหมู่ใหม่' }}
            </h3>

            <form class="space-y-6" (ngSubmit)="saveCategory()">
              <div class="space-y-2">
                <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">ชื่อหมวดหมู่</label>
                <input name="name" [(ngModel)]="model.name" required placeholder="เช่น การ์ดจอ (GPU)" class="bg-slate-950 border-slate-800 text-white" />
              </div>

              <div class="space-y-2">
                <label class="text-[10px] uppercase tracking-widest text-slate-500 font-bold">คำอธิบาย</label>
                <textarea name="description" [(ngModel)]="model.description" rows="4" placeholder="รายละเอียดของหมวดหมู่สินค้า..." class="bg-slate-950 border-slate-800 text-slate-300"></textarea>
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
                    <th class="px-8 py-5">ชื่อหมวดหมู่และคำอธิบาย</th>
                    <th class="px-8 py-5">จำนวนสินค้า</th>
                    <th class="px-8 py-5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/50 text-slate-300">
                  @for (cat of categories(); track cat.id) {
                    <tr class="group hover:bg-slate-800/30 transition-colors">
                      <td class="px-8 py-6">
                        <input type="checkbox" (change)="toggleSelection(cat.id)" [checked]="selectedIds().has(cat.id)" class="w-4 h-4 rounded border-slate-700 bg-slate-800 text-blue-600" />
                      </td>
                      <td class="px-8 py-6">
                        <div class="flex flex-col">
                          <span class="text-white font-bold text-sm mb-1 group-hover:text-blue-400 transition-colors">{{ cat.name }}</span>
                          <p class="text-xs text-slate-500 line-clamp-1 italic">{{ cat.description || 'ไม่มีข้อมูลคำอธิบาย' }}</p>
                        </div>
                      </td>
                      <td class="px-8 py-6">
                        <span class="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-blue-400 text-[10px] font-bold uppercase">
                          {{ cat._count?.products ?? 0 }} รายการ
                        </span>
                      </td>
                      <td class="px-8 py-6 text-right">
                        <div class="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button (click)="editCategory(cat)" class="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center shadow-inner">📝</button>
                          
                          @if (auth.isAdmin()) {
                            <button (click)="deleteCategory(cat.id)" class="w-9 h-9 rounded-xl bg-rose-600/10 text-rose-400 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center shadow-inner">🗑️</button>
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
export class CategoriesPageComponent {
  private readonly adminService = inject(AdminService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly editingId = signal<string | null>(null);
  protected readonly selectedIds = signal<Set<string>>(new Set());
  
  protected model = { name: "", description: "" };

  protected readonly allSelected = computed(() => 
    this.categories().length > 0 && this.selectedIds().size === this.categories().length
  );

  constructor() {
    void this.loadCategories();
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
      this.selectedIds.set(new Set(this.categories().map(c => c.id)));
    } else {
      this.selectedIds.set(new Set());
    }
  }

  protected editCategory(category: Category): void {
    this.editingId.set(category.id);
    this.model.name = category.name;
    this.model.description = category.description ?? "";
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected resetForm(): void {
    this.editingId.set(null);
    this.model = { name: "", description: "" };
  }

  protected async saveCategory(): Promise<void> {
    if (!this.model.name) return;

    try {
      const editingId = this.editingId();
      if (editingId) {
        await firstValueFrom(this.adminService.updateCategory(editingId, {
          name: this.model.name,
          description: this.model.description || null,
        }));
        this.toast.show("อัปเดตหมวดหมู่สำเร็จ", "success");
      } else {
        await firstValueFrom(this.adminService.createCategory({
          name: this.model.name,
          description: this.model.description || undefined,
        }));
        this.toast.show("สร้างหมวดหมู่ใหม่เรียบร้อย", "success");
      }

      this.resetForm();
      await this.loadCategories();
    } catch {
      this.toast.show("เกิดข้อผิดพลาดในการบันทึก", "error");
    }
  }

  protected async deleteCategory(categoryId: string): Promise<void> {
    if (!window.confirm("คุณกำลังจะลบหมวดหมู่และสินค้าทั้งหมดในหมวดนี้ (ถ้ามี) ยืนยันการลบถาวร?")) return;

    try {
      await firstValueFrom(this.adminService.deleteCategory(categoryId));
      this.toast.show("ลบหมวดหมู่ถาวรสำเร็จ", "success");
      await this.loadCategories();
    } catch {
      this.toast.show("ไม่สามารถลบได้ เนื่องจากมีสินค้าใช้งานหมวดหมู่นี้อยู่", "error");
    }
  }

  protected async bulkDelete(): Promise<void> {
    const ids = Array.from(this.selectedIds());
    if (ids.length === 0) return;

    if (!window.confirm(`ลบหมวดหมู่ที่เลือกทั้งหมด ${ids.length} รายการถาวร?`)) return;

    try {
      for (const id of ids) {
        await firstValueFrom(this.adminService.deleteCategory(id));
      }
      this.toast.show(`ลบสำเร็จ ${ids.length} รายการ`, "success");
      this.selectedIds.set(new Set());
      await this.loadCategories();
    } catch {
      this.toast.show("บางรายการไม่สามารถลบได้", "error");
    }
  }

  private async loadCategories(): Promise<void> {
    try {
      const categories = await firstValueFrom(this.adminService.getCategories());
      this.categories.set(categories);
    } catch {
      this.toast.show("เกิดข้อผิดพลาดในการโหลดข้อมูล", "error");
    }
  }
}
