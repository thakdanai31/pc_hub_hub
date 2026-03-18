import { CommonModule } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from "../../core/services/auth.service";

@Component({
  selector: "app-admin-layout",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="flex min-h-screen bg-slate-950 font-sans text-slate-300">
      
      <!-- Mobile Sidebar Overlay -->
      @if (isSidebarOpen) {
        <div 
          class="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm md:hidden"
          (click)="toggleSidebar()"
        ></div>
      }

      <!-- Sidebar แอดมินแบบพรีเมียม -->
      <aside 
        class="fixed md:sticky top-0 left-0 z-50 h-[100dvh] w-72 bg-slate-900 border-r border-slate-800 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out md:translate-x-0"
        [class.-translate-x-full]="!isSidebarOpen"
      >
        <!-- โลโก้ร้าน -->
        <div class="p-8 border-b border-slate-800">
          <a routerLink="/" class="flex items-center gap-3 group">
            <div class="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-orange-500/20 group-hover:rotate-6 transition-transform">
              P
            </div>
            <div class="flex flex-col">
              <span class="text-white font-display font-bold text-lg leading-none tracking-tight">PC HUB</span>
              <span class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">ระบบจัดการหลังบ้าน</span>
            </div>
          </a>
        </div>

        <!-- เมนูนำทาง -->
        <nav class="flex-1 p-6 space-y-2 overflow-y-auto custom-scrollbar" (click)="isSidebarOpen = false">
          <p class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em] px-4 mb-4">ระบบหลัก</p>
          
          @if (auth.isAdmin()) {
            <a routerLink="/admin" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" [routerLinkActiveOptions]="exactOptions" 
               class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
              <span class="text-lg">📊</span> แผงควบคุม
            </a>
          }
          
          <a routerLink="/admin/products" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
             class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
            <span class="text-lg">📦</span> จัดการสินค้า
          </a>

          <a routerLink="/admin/orders" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
             class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
            <span class="text-lg">📝</span> รายการสั่งซื้อ
          </a>

          <a routerLink="/admin/payments" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
             class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
            <span class="text-lg">💳</span> การชำระเงิน
          </a>

          <a routerLink="/admin/inventory" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
             class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
            <span class="text-lg">🏭</span> คลังสินค้า
          </a>

          <a routerLink="/admin/claims" routerLinkActive="bg-emerald-600/10 text-emerald-400 border-emerald-500/50" 
             class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
            <span class="text-lg">🛡️</span> การจัดการเคลม
          </a>

          <a routerLink="/admin/coupons" routerLinkActive="bg-rose-600/10 text-rose-400 border-rose-500/50" 
             class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
            <span class="text-lg">🎟️</span> จัดการส่วนลด
          </a>

          <div class="pt-6">
            <p class="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em] px-4 mb-4">ตั้งค่าข้อมูล</p>
            <a routerLink="/admin/categories" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
               class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
              หมวดหมู่สินค้า
            </a>
            <a routerLink="/admin/brands" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
               class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
              ยี่ห้อสินค้า
            </a>
            @if (auth.isAdmin()) {
              <a routerLink="/admin/users" routerLinkActive="bg-blue-600/10 text-blue-400 border-blue-500/50" 
                 class="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent hover:bg-slate-800 hover:text-white transition-all text-sm font-bold">
                จัดการสมาชิก
              </a>
            }
          </div>
        </nav>

        <!-- ส่วนล่างของ Sidebar -->
        <div class="p-6 border-t border-slate-800 bg-slate-900/50">
          <div class="bg-slate-800/50 rounded-2xl p-4 border border-slate-700/50">
            <div class="flex items-center gap-3 mb-4">
              <div class="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                {{ auth.user()?.firstName?.[0] }}
              </div>
              <div class="min-w-0">
                <p class="text-sm font-bold text-white truncate">{{ displayName() }}</p>
                <p class="text-[10px] text-blue-500 font-bold uppercase tracking-tighter">{{ auth.user()?.role }}</p>
              </div>
            </div>
            <button (click)="logout()" class="w-full py-2 bg-slate-700 hover:bg-rose-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2">
              <span>🚪</span> ออกจากระบบ
            </button>
          </div>
        </div>
      </aside>

      <!-- พื้นที่เนื้อหาหลัก -->
      <main class="flex-1 flex flex-col h-[100dvh] overflow-y-auto custom-scrollbar bg-slate-950 w-full overflow-x-hidden">
        <!-- แถบด้านบน -->
        <header class="h-20 bg-slate-900/50 backdrop-blur-md border-b border-slate-800 px-6 md:px-10 flex items-center justify-between sticky top-0 z-30">
          <div class="flex items-center gap-4">
            <button 
              (click)="toggleSidebar()"
              class="md:hidden p-2 -ml-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
            </button>
            <div>
              <h1 class="text-lg md:text-xl font-display font-bold text-white">{{ pageTitle() }}</h1>
              <p class="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">แผงควบคุมระบบ</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <a routerLink="/" class="text-xs font-bold text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 px-4 py-2 rounded-lg transition-all">
              ไปหน้าร้านค้า
            </a>
          </div>
        </header>

        <!-- เนื้อหาภายในหน้า -->
        <div class="p-10 max-w-7xl">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
  `]
})
export class AdminLayoutComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  isSidebarOpen: boolean = false;
  
  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }
  
  protected readonly exactOptions = { exact: true };
  protected readonly displayName = computed(() => {
    const user = this.auth.user();
    if (!user) return "พนักงาน";
    return [user.firstName, user.lastName].filter(Boolean).join(" ");
  });

  protected readonly pageTitle = computed(() => {
    const url = this.router.url;
    if (url.includes("/products")) return "จัดการสินค้า";
    if (url.includes("/categories")) return "จัดการหมวดหมู่";
    if (url.includes("/brands")) return "จัดการยี่ห้อ";
    if (url.includes("/orders")) return "รายการสั่งซื้อ";
    if (url.includes("/payments")) return "ตรวจสอบการชำระเงิน";
    if (url.includes("/inventory")) return "จัดการสต็อกอุปกรณ์";
    if (url.includes("/users")) return "จัดการสมาชิก";
    return "ภาพรวมระบบ";
  });

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl("/");
  }
}
