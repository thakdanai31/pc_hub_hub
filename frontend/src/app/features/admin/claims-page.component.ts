import { CommonModule } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import { AdminService } from "../../core/services/admin.service";
import { ToastService } from "../../core/services/toast.service";
import { claimStatusLabel, claimStatusTone } from "../../core/utils/status";
import type { Claim, ClaimStatus } from "../../core/models/domain.models";

@Component({
  selector: "app-admin-claims-page",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-10 animate-in fade-in duration-500">
      <header>
        <h2 class="text-3xl font-display font-bold text-white mb-2">จัดการการเคลมสินค้า</h2>
        <p class="text-slate-500 text-sm">ตรวจสอบและอัปเดตสถานะการรับประกันฮาร์ดแวร์ของลูกค้า</p>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <!-- รายการเคลม -->
        <div class="lg:col-span-7">
          @if (!claims().length) {
            <div class="bg-slate-900 border border-slate-800 rounded-[40px] p-20 text-center shadow-xl h-full flex flex-col justify-center">
              <div class="text-5xl mb-6 opacity-20">🛡️</div>
              <h3 class="text-xl font-bold text-white mb-2">ไม่มีรายการเคลมในระบบ</h3>
              <p class="text-slate-500 text-sm leading-relaxed">ขณะนี้ยังไม่มีลูกค้าส่งคำร้องเคลมสินค้าเข้ามาในระบบ</p>
            </div>
          } @else {
            <div class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl">
              <table class="w-full text-left border-collapse">
                <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
                  <tr>
                    <th class="px-8 py-5">ข้อมูลการเคลม</th>
                    <th class="px-8 py-5">ลูกค้า</th>
                    <th class="px-8 py-5 text-right">สถานะ</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/50">
                  @for (claim of claims(); track claim.id) {
                    <tr (click)="selectClaim(claim)" 
                        class="group hover:bg-slate-800/30 transition-all cursor-pointer"
                        [class.bg-blue-600/5]="selectedClaim()?.id === claim.id">
                      <td class="px-8 py-6">
                        <div class="flex flex-col">
                          <span class="text-white font-bold text-sm mb-1 group-hover:text-blue-400">{{ claim.product.name }}</span>
                          <span class="text-[10px] text-slate-500 font-mono">Order: #{{ claim.order.orderNumber }}</span>
                        </div>
                      </td>
                      <td class="px-8 py-6">
                        <span class="text-xs text-slate-400">{{ claim.user?.email }}</span>
                      </td>
                      <td class="px-8 py-6 text-right">
                        <span class="badge text-[9px]" [class]="claimStatusTone(claim.status)">
                          {{ claimStatusLabel(claim.status) }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- รายละเอียดและจัดการ -->
        <div class="lg:col-span-5">
          @if (!selectedClaim()) {
            <div class="h-full flex flex-col items-center justify-center bg-slate-900/20 backdrop-blur-sm rounded-[40px] border-2 border-slate-800 border-dashed p-20">
              <span class="text-5xl mb-6">🛡️</span>
              <p class="text-slate-500 font-bold uppercase text-[10px] tracking-widest text-center">เลือกรายการเคลมเพื่อตรวจสอบ</p>
            </div>
          } @else {
            <div class="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl space-y-8 sticky top-28 animate-in fade-in slide-in-from-right-4 duration-300">
              <header class="border-b border-slate-800 pb-6 flex justify-between items-start">
                <div>
                  <h3 class="text-xl font-bold text-white mb-1">{{ selectedClaim()!.product.name }}</h3>
                  <p class="text-xs text-slate-500">ออเดอร์: {{ selectedClaim()!.order.orderNumber }}</p>
                </div>
                <button (click)="selectedClaim.set(null)" class="text-slate-600 hover:text-white transition-colors text-xl">×</button>
              </header>

              <div class="space-y-4">
                <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">รายละเอียดปัญหาที่พบ</p>
                <div class="bg-slate-950 p-5 rounded-2xl border border-slate-800">
                  <p class="text-sm text-slate-300 leading-relaxed">{{ selectedClaim()!.issueDescription }}</p>
                </div>
              </div>

              <!-- การจัดการ -->
              <div class="space-y-4">
                <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest">อัปเดตสถานะและข้อความ</p>
                <textarea 
                  class="bg-slate-800 border border-slate-700 text-sm w-full p-4 rounded-2xl text-white outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                  rows="3" 
                  [(ngModel)]="adminNote" 
                  placeholder="ข้อความถึงลูกค้า (เช่น กำลังส่งเคลมศูนย์ใหญ่...)"></textarea>
                
                <div class="grid grid-cols-2 gap-3 pt-2">
                  <button (click)="updateStatus('IN_REVIEW')" class="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all text-xs">กำลังตรวจสอบ</button>
                  <button (click)="updateStatus('SENT_TO_MANUFACTURER')" class="bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition-all text-xs">ส่งเคลมศูนย์</button>
                  <button (click)="updateStatus('COMPLETED')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all text-xs">ส่งคืนลูกค้า</button>
                  <button (click)="updateStatus('REJECTED')" class="bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 rounded-xl transition-all text-xs">ปฏิเสธ</button>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AdminClaimsPageComponent {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly claims = signal<Claim[]>([]);
  protected readonly selectedClaim = signal<Claim | null>(null);
  protected adminNote = "";
  
  protected readonly claimStatusLabel = claimStatusLabel;
  protected readonly claimStatusTone = claimStatusTone;

  constructor() {
    void this.loadClaims();
  }

  protected selectClaim(claim: Claim): void {
    this.selectedClaim.set(claim);
    this.adminNote = claim.adminNote ?? "";
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async updateStatus(status: ClaimStatus): Promise<void> {
    const claim = this.selectedClaim();
    if (!claim) return;

    try {
      await firstValueFrom(
        this.adminService.updateClaimStatus(claim.id, status, this.adminNote)
      );
      this.toast.show(`อัปเดตสถานะเป็น ${claimStatusLabel(status)} เรียบร้อย`, "success");
      await this.loadClaims();
      // Keep selected but update its status
      this.selectedClaim.set({ ...claim, status, adminNote: this.adminNote });
    } catch {
      this.toast.show("เกิดข้อผิดพลาดในการอัปเดต", "error");
    }
  }

  protected async loadClaims(): Promise<void> {
    try {
      const result = await firstValueFrom(this.adminService.getAllClaims());
      this.claims.set(result);
    } catch {
      this.toast.show("ไม่สามารถโหลดรายการเคลมได้", "error");
    }
  }
}
