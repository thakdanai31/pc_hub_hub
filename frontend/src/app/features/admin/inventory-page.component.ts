import { CommonModule, DatePipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type {
  InventoryTransaction,
  InventoryTransactionType,
  ProductCard,
} from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import Swal from 'sweetalert2';

@Component({
  selector: "app-inventory-page",
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  template: `
    <div class="space-y-10">
      <header>
        <h2 class="text-3xl font-display font-bold text-white mb-2">จัดการคลังสินค้า</h2>
        <p class="text-slate-500 text-sm">ติดตามการเคลื่อนไหวของสต็อกและจัดการการเพิ่มสินค้าด้วยตนเอง</p>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <!-- Stock Action -->
        <div class="lg:col-span-4">
          <div class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 shadow-xl sticky top-28">
            <h3 class="text-lg font-bold text-white mb-8 flex items-center gap-3">
              <span class="w-8 h-8 bg-emerald-600/20 text-emerald-500 rounded-lg flex items-center justify-center text-xs">GO</span>
              จัดการสต็อกด้วยตนเอง
            </h3>

            <form class="space-y-6" (ngSubmit)="createTransaction()">
              <div class="space-y-2">
                <label>สินค้าที่เลือก</label>
                <select name="productId" [(ngModel)]="model.productId" required>
                  <option value="">เลือกรหัสสินค้า</option>
                  @for (product of products(); track product.id) {
                    <option [value]="product.id">{{ product.name }}</option>
                  }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                  <label>รูปแบบการจัดการ</label>
                  <select name="type" [(ngModel)]="model.type">
                    @for (type of movementTypes; track type) {
                      <option [value]="type">{{ protocolMap[type] }}</option>
                    }
                  </select>
                </div>
                <div class="space-y-2">
                  <label>จำนวน</label>
                  <input type="number" name="quantity" [(ngModel)]="model.quantity" min="1" required />
                </div>
              </div>

              <div class="space-y-2">
                <label>หมายเหตุการดำเนินการ</label>
                <textarea name="note" [(ngModel)]="model.note" rows="3" placeholder="ระบุเหตุผล..."></textarea>
              </div>

              <div class="pt-4">
                <button type="submit" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold w-full py-4 rounded-2xl shadow-lg shadow-emerald-900/20 transition-all active:scale-95">
                  ยืนยันดำเนินการ
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Transaction Journal -->
        <div class="lg:col-span-8 space-y-10">
          <!-- Low Stock Alert -->
          @if (lowStock().length > 0) {
            <div class="bg-rose-500/5 border border-rose-500/20 rounded-[32px] p-8">
              <div class="flex items-center justify-between mb-6">
                <h3 class="text-rose-500 font-bold flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                  แจ้งเตือนสินค้าใกล้หมด
                </h3>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                @for (product of lowStock(); track product.id) {
                  <div class="bg-slate-900/50 border border-slate-800 p-4 rounded-2xl flex justify-between items-center">
                    <div>
                      <p class="text-white text-sm font-bold">{{ product.name }}</p>
                      <p class="text-[10px] text-slate-500 font-mono">{{ product.sku }}</p>
                    </div>
                    <span class="text-rose-500 font-display font-bold text-xl">{{ product.stockQty }}</span>
                  </div>
                }
              </div>
            </div>
          }

          <!-- Journal Table -->
          <div class="bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl">
            <div class="p-8 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
              <h3 class="text-white font-bold uppercase text-xs tracking-widest">ประวัติการเคลื่อนไหวสต็อก</h3>
              <span class="text-[10px] font-bold text-slate-500">{{ transactions().length }} รายการที่บันทึกแล้ว</span>
            </div>
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                <tr>
                  <th class="px-8 py-5">วันที่/เวลา</th>
                  <th class="px-8 py-5">รหัสสินค้า/SKU</th>
                  <th class="px-8 py-5">ประเภท</th>
                  <th class="px-8 py-5 text-right">ยอดเปลี่ยนแปลง</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/50">
                @for (tx of transactions(); track tx.id) {
                  <tr class="group hover:bg-slate-800/30 transition-colors">
                    <td class="px-8 py-6">
                      <div class="flex flex-col">
                        <span class="text-white text-sm">{{ tx.createdAt | date:'shortTime' }}</span>
                        <span class="text-[10px] text-slate-500">{{ tx.createdAt | date:'mediumDate' }}</span>
                      </div>
                    </td>
                    <td class="px-8 py-6">
                      <div class="flex flex-col">
                        <span class="text-white font-bold text-sm group-hover:text-blue-400 transition-colors">{{ tx.product.name }}</span>
                        <p class="text-[10px] text-slate-500 italic">{{ tx.note || 'ซิงค์ระบบภายใน' }}</p>
                      </div>
                    </td>
                    <td class="px-8 py-6">
                      <span class="px-2 py-1 rounded-md text-[10px] font-bold border" 
                            [ngClass]="{
                              'bg-emerald-500/10 text-emerald-500 border-emerald-500/20': tx.type.includes('IN') || tx.type === 'RESTOCK',
                              'bg-rose-500/10 text-rose-500 border-rose-500/20': tx.type.includes('OUT') || tx.type === 'SALE'
                            }">
                        {{ protocolMap[tx.type] || tx.type }}
                      </span>
                    </td>
                    <td class="px-8 py-6 text-right">
                      <strong class="text-white font-display text-lg">{{ tx.quantity > 0 ? '+' : '' }}{{ tx.quantity }}</strong>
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
})
export class InventoryPageComponent {
  private readonly adminService = inject(AdminService);

  protected readonly protocolMap: Record<string, string> = {
    RESTOCK: 'เติมสินค้า',
    ADJUSTMENT_IN: 'ปรับสต็อกเข้า',
    ADJUSTMENT_OUT: 'ปรับสต็อกออก',
    RETURN_IN: 'รับคืนสินค้า',
    RETURN_OUT: 'ส่งคืนสินค้า',
    SALE: 'ขายออก',
    'INTERNAL SYNC': 'ซิงค์ระบบภายใน'
  };

  private get swalConfig() {
    return {
      background: '#1e293b',
      color: '#ffffff',
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#475569',
      customClass: {
        popup: 'border border-slate-800 rounded-2xl',
        confirmButton: 'rounded-xl px-6 py-2.5 font-bold',
        cancelButton: 'rounded-xl px-6 py-2.5 font-bold'
      }
    };
  }

  protected readonly products = signal<ProductCard[]>([]);
  protected readonly lowStock = signal<Array<Pick<ProductCard, "id" | "sku" | "name" | "stockQty">>>([]);
  protected readonly transactions = signal<InventoryTransaction[]>([]);
  protected readonly movementTypes: Exclude<InventoryTransactionType, "SALE">[] = [
    "RESTOCK",
    "ADJUSTMENT_IN",
    "ADJUSTMENT_OUT",
    "RETURN_IN",
    "RETURN_OUT",
  ];
  protected readonly model: {
    productId: string;
    type: Exclude<InventoryTransactionType, "SALE">;
    quantity: number;
    note: string;
  } = {
    productId: "",
    type: "RESTOCK",
    quantity: 1,
    note: "",
  };

  constructor() {
    void this.loadInventoryData();
  }

  protected async createTransaction(): Promise<void> {
    if (!this.model.productId) return;
    
    try {
      await firstValueFrom(
        this.adminService.createInventoryTransaction({
          productId: this.model.productId,
          type: this.model.type,
          quantity: this.model.quantity,
          note: this.model.note || undefined,
        }),
      );
      Swal.fire({
        ...this.swalConfig,
        icon: 'success',
        title: 'สำเร็จ',
        text: 'ดำเนินการจัดการสต็อกสำเร็จ',
        timer: 2000,
        showConfirmButton: false
      });
      this.model.productId = "";
      this.model.type = "RESTOCK";
      this.model.quantity = 1;
      this.model.note = "";
      await this.loadInventoryData();
    } catch {
      Swal.fire({
        ...this.swalConfig,
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถทำรายการได้'
      });
    }
  }

  private async loadInventoryData(): Promise<void> {
    try {
      const [products, transactions, lowStock] = await Promise.all([
        firstValueFrom(
          this.adminService.getProducts({
            limit: 100,
            sortBy: "name",
            sortOrder: "asc",
          }),
        ),
        firstValueFrom(this.adminService.getInventory({ limit: 50 })),
        firstValueFrom(this.adminService.getLowStock(10)),
      ]);

      this.products.set(products.items);
      this.transactions.set(transactions.items);
      this.lowStock.set(lowStock);
    } catch {
      Swal.fire({
        ...this.swalConfig,
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถโหลดประวัติคลังสินค้าได้'
      });
    }
  }
}
