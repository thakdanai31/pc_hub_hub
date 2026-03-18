import { Component, OnInit, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { AdminService } from "../../core/services/admin.service";
import type { Coupon } from "../../core/models/domain.models";
import { finalize } from "rxjs/operators";
import Swal from 'sweetalert2';

@Component({
  selector: "app-coupons-page",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-white tracking-tight">การจัดการคูปองส่วนลด</h1>
          <p class="text-slate-400 text-sm mt-1">สร้าง แก้ไข และระงับสิทธิโค้ดส่วนลดของระบบ</p>
        </div>
        <button 
          (click)="showCreateModal.set(true)"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20"
        >
          + สร้างโค้ดใหม่
        </button>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="flex justify-center py-12">
          <div class="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      }

      <!-- Coupons Table -->
      @if (!loading()) {
        <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm text-slate-300">
              <thead class="bg-slate-800/50 text-slate-400 text-xs uppercase font-semibold">
                <tr>
                  <th class="px-6 py-4 rounded-tl-2xl whitespace-nowrap">โค้ดส่วนลด</th>
                  <th class="px-6 py-4 whitespace-nowrap">เปอร์เซ็นต์ส่วนลด (%)</th>
                  <th class="px-6 py-4 whitespace-nowrap">วันหมดอายุ</th>
                  <th class="px-6 py-4 whitespace-nowrap">สถานะ</th>
                  <th class="px-6 py-4 text-right rounded-tr-2xl whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 border-t border-slate-800">
                @for (coupon of coupons(); track coupon.id) {
                  <tr class="hover:bg-slate-800/30 transition-colors">
                    <td class="px-6 py-4 font-bold text-blue-400 whitespace-nowrap">{{ coupon.code }}</td>
                    <td class="px-6 py-4 text-rose-400 font-medium whitespace-nowrap">{{ coupon.discountPct }}%</td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      {{ coupon.expiryDate | date:'medium' }}
                      @if (isExpired(coupon.expiryDate)) {
                        <span class="ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 uppercase">หมดอายุแล้ว</span>
                      }
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      <button 
                        (click)="toggleStatus(coupon)"
                        class="px-3 py-1 rounded-full text-xs font-bold transition-colors w-24 text-center"
                        [ngClass]="coupon.isActive ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'"
                      >
                        {{ coupon.isActive ? 'ใช้งานอยู่' : 'ปิดใช้งาน' }}
                      </button>
                    </td>
                    <td class="px-6 py-4 text-right whitespace-nowrap">
                      <button 
                        (click)="deleteCoupon(coupon.id)"
                        class="text-rose-400 hover:text-rose-300 font-medium transition-colors text-xs hover:underline"
                      >
                        ลบ
                      </button>
                    </td>
                  </tr>
                }
                @if (coupons().length === 0) {
                  <tr>
                    <td colspan="5" class="px-6 py-12 text-center text-slate-500">
                      ไม่พบข้อมูลคูปองส่วนลดในระบบ
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- Create Modal -->
      @if (showCreateModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" (click)="showCreateModal.set(false)"></div>
          <div class="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden ring-1 ring-white/10">
            <div class="p-6">
              <h3 class="text-xl font-bold text-white mb-6">สร้างโค้ดส่วนลดใหม่</h3>
              
              <form (ngSubmit)="onSubmit()" class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-slate-400 mb-1">รหัสโค้ด (เช่น PCHUB20)</label>
                  <input 
                    type="text" 
                    [(ngModel)]="formData.code" 
                    name="code"
                    required
                    class="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 uppercase"
                  />
                </div>
                
                <div>
                  <label class="block text-sm font-medium text-slate-400 mb-1">ส่วนลด (%)</label>
                  <input 
                    type="number" 
                    [(ngModel)]="formData.discountPct" 
                    name="discountPct"
                    min="1" max="100"
                    required
                    class="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label class="block text-sm font-medium text-slate-400 mb-1">วัน/เวลา หมดอายุ</label>
                  <input 
                    type="datetime-local" 
                    [(ngModel)]="formData.expiryDate" 
                    name="expiryDate"
                    required
                    class="w-full bg-slate-950 border border-slate-800 text-white text-sm rounded-xl px-4 py-3 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 [color-scheme:dark]"
                  />
                </div>

                <div class="flex gap-3 pt-4 border-t border-slate-800 mt-6 md:flex-row flex-col">
                  <button 
                    type="button" 
                    (click)="showCreateModal.set(false)"
                    class="flex-1 w-full px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-bold rounded-xl transition-colors order-2 md:order-1"
                  >
                    ยกเลิก
                  </button>
                  <button 
                    type="submit" 
                    [disabled]="submitting()"
                    class="flex-1 w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50 order-1 md:order-2"
                  >
                    {{ submitting() ? 'กำลังบันทึก...' : 'สร้างโค้ด' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class CouponsPageComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  protected readonly coupons = signal<Coupon[]>([]);
  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly showCreateModal = signal(false);

  protected formData = {
    code: '',
    discountPct: 10,
    expiryDate: ''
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

  ngOnInit() {
    this.loadCoupons();
  }

  loadCoupons() {
    this.loading.set(true);
    this.adminService.getCoupons()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (data: Coupon[]) => this.coupons.set(data),
        error: (err: { error?: { error?: { message?: string } } }) => {
          Swal.fire({
            ...this.swalConfig,
            icon: 'error',
            title: 'ข้อผิดพลาด',
            text: err.error?.error?.message ?? 'ไม่สามารถโหลดข้อมูลคูปองได้'
          });
        }
      });
  }

  isExpired(dateStr: string): boolean {
    return new Date() > new Date(dateStr);
  }

  toggleStatus(coupon: Coupon) {
    const nextStatus = !coupon.isActive;
    this.adminService.toggleCoupon(coupon.id, nextStatus).subscribe({
      next: (updated: Coupon) => {
        this.coupons.update(list => list.map(c => c.id === updated.id ? updated : c));
        Swal.fire({
          ...this.swalConfig,
          icon: 'success',
          title: 'สำเร็จ',
          text: `อัปเดตสถานะโค้ด ${updated.code} เรียบร้อยแล้ว`,
          timer: 2000,
          showConfirmButton: false
        });
      },
      error: (err: { error?: { error?: { message?: string } } }) => {
        Swal.fire({
          ...this.swalConfig,
          icon: 'error',
          title: 'ข้อผิดพลาด',
          text: err.error?.error?.message ?? 'อัปเดตสถานะล้มเหลว'
        });
      }
    });
  }

  deleteCoupon(id: string) {
    Swal.fire({
      ...this.swalConfig,
      title: 'คุณแน่ใจหรือไม่?',
      text: "การลบคูปองจะไม่สามารถกู้คืนได้!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบทิ้ง',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#e11d48'
    }).then((result) => {
      if (result.isConfirmed) {
        this.adminService.deleteCoupon(id).subscribe({
          next: () => {
            this.coupons.update(list => list.filter(c => c.id !== id));
            Swal.fire({
              ...this.swalConfig,
              icon: 'success',
              title: 'ลบสำเร็จ',
              text: 'ลบโค้ดส่วนลดเรียบร้อยแล้ว',
              timer: 2000,
              showConfirmButton: false
            });
          },
          error: (err: { error?: { error?: { message?: string } } }) => {
             Swal.fire({
              ...this.swalConfig,
              icon: 'error',
              title: 'ข้อผิดพลาด',
              text: err.error?.error?.message ?? 'ลบคูปองล้มเหลว'
            });
          }
        });
      }
    });
  }

  onSubmit() {
    if (!this.formData.code || !this.formData.expiryDate) {
      Swal.fire({
        ...this.swalConfig,
        icon: 'warning',
        title: 'ข้อมูลไม่ครบ',
        text: 'กรุณากรอกข้อมูลให้ครบถ้วน'
      });
      return;
    }

    this.submitting.set(true);
    const payload = {
      code: this.formData.code.toUpperCase(),
      discountPct: this.formData.discountPct,
      expiryDate: new Date(this.formData.expiryDate).toISOString()
    };

    this.adminService.createCoupon(payload)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (newCoupon: Coupon) => {
          this.coupons.update(list => [newCoupon, ...list]);
          this.showCreateModal.set(false);
          Swal.fire({
            ...this.swalConfig,
            icon: 'success',
            title: 'สำเร็จ!',
            text: 'สร้างโค้ดส่วนลดเรียบร้อยแล้ว',
            timer: 2000,
            showConfirmButton: false
          });
          // Reset
          this.formData = {
            code: '',
            discountPct: 10,
            expiryDate: ''
          };
        },
        error: (err: { error?: { error?: { message?: string } } }) => {
          Swal.fire({
            ...this.swalConfig,
            icon: 'error',
            title: 'เกิดข้อผิดพลาด',
            text: err.error?.error?.message ?? 'การสร้างโค้ดล้มเหลว (โค้ดอาจซ้ำ หรือข้อมูลไม่ถูกต้อง)'
          });
        }
      });
  }
}
