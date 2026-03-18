import { CommonModule } from "@angular/common";
import { Component, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";

@Component({
  selector: "app-login-page",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-700">
      <div class="max-w-md w-full space-y-8 bg-slate-900 border border-slate-800 p-10 rounded-3xl shadow-2xl relative overflow-hidden">
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-blue-600/10 rounded-full blur-3xl"></div>
        
        <div class="text-center relative z-10">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white font-bold text-3xl mb-6 shadow-lg shadow-blue-500/20">P</div>
          <h2 class="text-3xl font-display font-bold text-white tracking-tight">ยินดีต้อนรับกลับมา</h2>
          <p class="mt-2 text-sm text-slate-400">เข้าสู่ระบบเพื่อจัดการคลังฮาร์ดแวร์ของคุณ</p>
        </div>

        <form class="mt-8 space-y-6 relative z-10" (ngSubmit)="onSubmit()">
          <div class="space-y-5">
            <div>
              <label for="email" class="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">อีเมลผู้ใช้งาน</label>
              <input 
                id="email" name="email" type="email" autocomplete="email" required 
                [(ngModel)]="email" placeholder="name@pchub.com"
                class="bg-slate-950 border-slate-800 focus:border-blue-500 transition-all"
              />
            </div>
            <div>
              <div class="flex items-center justify-between mb-2">
                <label for="password" class="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-0">รหัสผ่าน</label>
                <a href="#" class="text-[10px] font-bold text-blue-500 hover:text-blue-400 uppercase tracking-tighter">ลืมรหัสผ่าน?</a>
              </div>
              <input 
                id="password" name="password" type="password" autocomplete="current-password" required 
                [(ngModel)]="password" placeholder="••••••••"
                class="bg-slate-950 border-slate-800 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          <div>
            <button 
              type="submit" 
              class="primary-button w-full !py-4 font-bold uppercase tracking-widest shadow-blue-900/40 transition-all active:scale-95" 
              [disabled]="loading()"
            >
              {{ loading() ? 'กำลังยืนยันตัวตน...' : 'เข้าสู่ระบบ' }}
            </button>
          </div>
        </form>

        <div class="text-center pt-6 border-t border-slate-800 relative z-10">
          <p class="text-sm text-slate-500">
            ยังไม่มีบัญชีผู้ใช้งาน? 
            <a routerLink="/register" class="font-bold text-blue-500 hover:text-blue-400">สร้างบัญชีใหม่</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginPageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected email = "";
  protected password = "";
  protected loading = signal(false);

  ngOnInit(): void {
    // ล้างเซสชันเก่าทิ้งเพื่อป้องกันปัญหา Token ค้าง
    this.auth.clearSession();
  }

  protected async onSubmit(): Promise<void> {
    if (!this.email || !this.password) return;

    this.loading.set(true);
    try {
      await this.auth.login({ email: this.email, password: this.password });
      this.toast.show("ยินดีต้อนรับเข้าสู่ระบบ", "success");
      await this.router.navigateByUrl("/");
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || "อีเมลหรือรหัสผ่านไม่ถูกต้อง", "error");
    } finally {
      this.loading.set(false);
    }
  }
}
