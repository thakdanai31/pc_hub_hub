import { CommonModule } from "@angular/common";
import { Component, computed, inject } from "@angular/core";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from "../../core/services/auth.service";
import { CartService } from "../../core/services/cart.service";
import { CartDrawerComponent } from "../../shared/components/cart-drawer.component";

@Component({
  selector: "app-customer-layout",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, CartDrawerComponent],
  template: `
    <div class="min-h-screen bg-slate-950 text-slate-300 font-sans flex flex-col">
      <app-cart-drawer />

      <header class="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 h-20 flex items-center justify-between px-6 md:px-12">
        <a routerLink="/" class="flex items-center gap-3 group">
          <div class="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/20 group-hover:rotate-6 transition-transform">
            P
          </div>
          <div class="flex flex-col">
            <span class="text-white font-display font-bold text-lg leading-none tracking-tight">PC HUB</span>
            <span class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">ฮาร์ดแวร์ระดับพรีเมียม</span>
          </div>
        </a>
<!-- Centered Navigation -->
<nav class="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
  <a routerLink="/" routerLinkActive="text-blue-500" [routerLinkActiveOptions]="exactOptions" class="font-semibold hover:text-white transition-colors">รายการสินค้า</a>

  @if (auth.isAuthenticated()) {
    <a routerLink="/orders" routerLinkActive="text-blue-500" class="font-semibold hover:text-white transition-colors">คำสั่งซื้อของฉัน</a>
    @if (!auth.isAdmin()) {
      <a routerLink="/claims" routerLinkActive="text-blue-500" class="font-semibold hover:text-white transition-colors text-emerald-400">ประวัติการเคลม</a>
    }
  }
  @if (auth.isStaff()) {
    <a routerLink="/admin" routerLinkActive="text-blue-500" class="font-semibold hover:text-white transition-colors text-orange-500">แผงจัดการระบบ</a>
  }

  <a routerLink="/pc-builder" routerLinkActive="text-blue-500" class="font-semibold hover:text-white transition-colors">จัดสเปกคอมพิวเตอร์</a>
</nav>

        <div class="flex items-center gap-4">
          <button (click)="cartService.toggleDrawer(true)" class="w-11 h-11 bg-slate-900 border border-slate-800 rounded-full flex items-center justify-center text-slate-300 hover:border-blue-500 hover:text-blue-500 transition-all relative group">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
            @if (cartService.itemCount() > 0) {
              <span class="absolute -top-1 -right-1 bg-orange-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-slate-950 group-hover:scale-110 transition-transform">
                {{ cartService.itemCount() }}
              </span>
            }
          </button>

          <div class="hidden sm:block h-6 w-[1px] bg-slate-800 mx-2"></div>

          @if (auth.isAuthenticated()) {
            <div class="hidden lg:flex flex-col items-end mr-2">
              <span class="text-sm font-bold text-white">{{ displayName() }}</span>
              <span class="text-[10px] font-bold text-blue-500 uppercase">{{ auth.user()?.role }}</span>
            </div>
            <button type="button" class="bg-slate-800 hover:bg-rose-600 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors" (click)="logout()">
              ออกจากระบบ
            </button>
          } @else {
            <div class="flex items-center gap-3">
              <a routerLink="/login" class="text-sm font-bold text-slate-400 hover:text-white transition-colors">เข้าสู่ระบบ</a>
              <a routerLink="/register" class="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold py-2.5 px-5 rounded-xl shadow-lg shadow-blue-900/20 transition-all active:scale-95">สมัครสมาชิก</a>
            </div>
          }
        </div>
      </header>

      <main class="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
        <router-outlet />
      </main>

      <footer class="bg-slate-900 border-t border-slate-800 py-16 mt-20">
        <div class="max-w-7xl mx-auto px-6 md:px-12">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div class="col-span-1 md:col-span-2">
              <div class="flex items-center gap-3 mb-6">
                <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">P</div>
                <span class="text-white font-display font-bold text-xl tracking-tight">PC HUB</span>
              </div>
              <p class="text-slate-400 max-w-sm leading-relaxed mb-6">
                ศูนย์รวมอุปกรณ์คอมพิวเตอร์และฮาร์ดแวร์ระดับพรีเมียม สำหรับเกมเมอร์และมืออาชีพ มั่นใจด้วยระบบสต็อกสินค้าที่แม่นยำที่สุด
              </p>
            </div>
            <div>
              <h4 class="text-white font-bold mb-6 uppercase text-xs tracking-widest">สินค้า</h4>
              <ul class="space-y-4 text-sm text-slate-500 font-bold">
                <li><a href="#" class="hover:text-blue-400 transition-colors">โปรเซสเซอร์ (CPU)</a></li>
                <li><a href="#" class="hover:text-blue-400 transition-colors">การ์ดจอ (GPU)</a></li>
                <li><a href="#" class="hover:text-blue-400 transition-colors">เมนบอร์ด</a></li>
                <li><a href="#" class="hover:text-blue-400 transition-colors">หน่วยความจำ</a></li>
              </ul>
            </div>
            <div>
              <h4 class="text-white font-bold mb-6 uppercase text-xs tracking-widest">ช่วยเหลือ</h4>
              <ul class="space-y-4 text-sm text-slate-500 font-bold">
                <li><a href="#" class="hover:text-blue-400 transition-colors">ศูนย์ช่วยเหลือ</a></li>
                <li><a href="#" class="hover:text-blue-400 transition-colors">ติดตามพัสดุ</a></li>
                <li><a href="#" class="hover:text-blue-400 transition-colors">นโยบายการคืนสินค้า</a></li>
                <li><a href="#" class="hover:text-blue-400 transition-colors">ติดต่อเรา</a></li>
              </ul>
            </div>
          </div>
          <div class="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
            <p>© 2024 PC HUB GLOBAL. สงวนลิขสิทธิ์ตามกฎหมาย</p>
            <div class="flex gap-8">
              <span>Angular 21</span>
              <span>Node + Prisma</span>
              <span>Tailwind CSS</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class CustomerLayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  protected readonly exactOptions = { exact: true };
  protected readonly displayName = computed(() => {
    const user = this.auth.user();
    if (!user) return "ลูกค้าทั่วไป";
    return [user.firstName, user.lastName].filter(Boolean).join(" ");
  });

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl("/");
  }
}
