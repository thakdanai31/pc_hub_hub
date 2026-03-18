import { CommonModule, DatePipe } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { CustomerService } from "../../core/services/customer.service";
import { ToastService } from "../../core/services/toast.service";
import { claimStatusLabel, claimStatusTone } from "../../core/utils/status";
import type { Claim } from "../../core/models/domain.models";

@Component({
  selector: "app-claims-page",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-10 animate-in fade-in duration-700 pb-20">
      <header>
        <h1 class="text-4xl font-display font-bold text-white mb-2">ประวัติการเคลมสินค้า</h1>
        <p class="text-slate-500">ติดตามสถานะการรับประกันและการส่งซ่อมฮาร์ดแวร์ของคุณ</p>
      </header>

      @if (loading()) {
        <div class="flex flex-col items-center justify-center py-20 gap-4 opacity-50">
          <div class="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p class="text-sm font-bold uppercase tracking-widest">กำลังดึงข้อมูลการเคลม...</p>
        </div>
      } @else if (!claims().length) {
        <div class="bg-slate-900 border border-slate-800 rounded-[40px] p-20 text-center shadow-xl">
          <div class="text-5xl mb-6 opacity-20">🛡️</div>
          <h3 class="text-xl font-bold text-white mb-2">ไม่พบประวัติการเคลม</h3>
          <p class="text-slate-500">ฮาร์ดแวร์ของคุณทั้งหมดทำงานได้อย่างสมบูรณ์แบบในขณะนี้</p>
        </div>
      } @else {
        <div class="grid grid-cols-1 gap-6">
          @for (claim of claims(); track claim.id) {
            <article class="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[32px] p-8 hover:border-slate-700 transition-all shadow-lg group">
              <div class="flex flex-col lg:flex-row justify-between gap-8">
                <div class="space-y-4 flex-1">
                  <div class="flex items-center gap-4">
                    <span class="px-3 py-1 bg-slate-800 rounded-lg text-[10px] font-mono font-bold text-slate-400 border border-slate-700">
                      แจ้งเคลมเมื่อ: {{ claim.createdAt | date: 'mediumDate' }}
                    </span>
                    <span class="badge" [class]="claimStatusTone(claim.status)">
                      {{ claimStatusLabel(claim.status) }}
                    </span>
                  </div>
                  
                  <div>
                    <h2 class="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">
                      {{ claim.product.name }}
                    </h2>
                    <p class="text-xs text-slate-500 font-mono">อ้างอิงออเดอร์: #{{ claim.order.orderNumber }}</p>
                  </div>

                  <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800/50">
                    <p class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">รายละเอียดปัญหา</p>
                    <p class="text-sm text-slate-300 leading-relaxed">{{ claim.issueDescription }}</p>
                  </div>
                </div>

                @if (claim.adminNote) {
                  <div class="lg:w-72 bg-blue-900/10 border border-blue-800/30 p-6 rounded-3xl flex flex-col justify-center">
                    <span class="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                      <span class="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                      ข้อความจากเจ้าหน้าที่
                    </span>
                    <p class="text-sm text-slate-300 leading-relaxed italic">"{{ claim.adminNote }}"</p>
                  </div>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class ClaimsPageComponent {
  private readonly customerService = inject(CustomerService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly claims = signal<Claim[]>([]);
  protected readonly claimStatusLabel = claimStatusLabel;
  protected readonly claimStatusTone = claimStatusTone;

  constructor() {
    void this.loadClaims();
  }

  protected async loadClaims(): Promise<void> {
    this.loading.set(true);
    try {
      const result = await firstValueFrom(this.customerService.getMyClaims());
      this.claims.set(result);
    } catch {
      this.toast.show("ไม่สามารถดึงข้อมูลการเคลมได้", "error");
    } finally {
      this.loading.set(false);
    }
  }
}
