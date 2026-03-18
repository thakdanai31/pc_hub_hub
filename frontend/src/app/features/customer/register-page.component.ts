import { CommonModule } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { AbstractControl, ReactiveFormsModule, FormBuilder, ValidationErrors, Validators } from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";

@Component({
  selector: "app-register-page",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div class="max-w-xl w-full space-y-8 bg-slate-900 border border-slate-800 p-10 rounded-3xl shadow-2xl">
        <div class="text-center">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white font-bold text-3xl mb-4 shadow-lg shadow-blue-500/20">P</div>
          <h2 class="text-3xl font-display font-bold text-white tracking-tight">Create Account</h2>
          <p class="mt-2 text-sm text-slate-400">Join PC Hub community today</p>
        </div>

        <form class="mt-8 space-y-6" [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label for="firstName">First Name</label>
              <input id="firstName" formControlName="firstName" type="text" placeholder="John" 
                [ngClass]="{'border-red-500': form.get('firstName')?.invalid && form.get('firstName')?.touched}" />
              @if (form.get('firstName')?.hasError('required') && form.get('firstName')?.touched) {
                <p class="mt-1 text-sm text-red-500">กรุณากรอกชื่อของคุณ</p>
              }
            </div>
            <div>
              <label for="lastName">Last Name (Optional)</label>
              <input id="lastName" formControlName="lastName" type="text" placeholder="Doe" />
            </div>
          </div>

          <div>
            <label for="email">Email Address</label>
            <input id="email" formControlName="email" type="email" placeholder="john@example.com" 
                [ngClass]="{'border-red-500': form.get('email')?.invalid && form.get('email')?.touched}" />
            @if (form.get('email')?.invalid && form.get('email')?.touched) {
              <p class="mt-1 text-sm text-red-500">กรุณากรอกอีเมลให้ถูกต้อง</p>
            }
          </div>

          <div>
            <label for="phone">Phone (Optional)</label>
            <input id="phone" formControlName="phone" type="tel" placeholder="08xxxxxxxx" />
          </div>

          <div>
            <label for="password">Password</label>
            <input id="password" formControlName="password" type="password" placeholder="••••••••" 
                [ngClass]="{'border-red-500': form.get('password')?.invalid && form.get('password')?.touched}" />
            @if (form.get('password')?.hasError('pattern') && form.get('password')?.touched) {
              <p class="mt-1 text-sm text-red-500">รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร ประกอบด้วยพิมพ์เล็ก พิมพ์ใหญ่ และตัวเลข</p>
            }
            @if (form.get('password')?.hasError('required') && form.get('password')?.touched) {
              <p class="mt-1 text-sm text-red-500">กรุณากรอกรหัสผ่าน</p>
            }
          </div>

          <div>
            <label for="confirmPassword">Confirm Password</label>
            <input id="confirmPassword" formControlName="confirmPassword" type="password" placeholder="••••••••"
                [ngClass]="{'border-red-500': (form.hasError('mismatch') || form.get('confirmPassword')?.invalid) && form.get('confirmPassword')?.touched}" />
            @if (form.hasError('mismatch') && form.get('confirmPassword')?.touched) {
              <p class="mt-1 text-sm text-red-500 font-bold">รหัสผ่านไม่ตรงกัน</p>
            }
            @if (form.get('confirmPassword')?.hasError('required') && !form.hasError('mismatch') && form.get('confirmPassword')?.touched) {
              <p class="mt-1 text-sm text-red-500">กรุณายืนยันรหัสผ่าน</p>
            }
          </div>

          <div>
            <button type="submit" class="primary-button w-full" [disabled]="form.invalid || loading()">
              {{ loading() ? 'Creating Account...' : 'Join Now' }}
            </button>
          </div>
        </form>

        <div class="text-center pt-4 border-t border-slate-800">
          <p class="text-sm text-slate-400">
            Already have an account? 
            <a routerLink="/login" class="font-bold text-blue-500 hover:text-blue-400">Sign In</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected loading = signal(false);

  // Regex string for pattern validator (must contain lowercase, uppercase, digit, min 8 chars)
  private readonly passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

  protected form = this.fb.group({
    firstName: ["", Validators.required],
    lastName: [""],
    email: ["", [Validators.required, Validators.email]],
    phone: [""],
    password: ["", [Validators.required, Validators.pattern(this.passwordRegex)]],
    confirmPassword: ["", Validators.required]
  }, { validators: this.passwordMatchValidator });

  // Custom Form Validator for matching passwords
  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  protected async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      // Mark all as touched to display errors immediately
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    try {
      const formValue = this.form.value;
      
      // ส่งเฉพาะฟิลด์ที่ Backend ต้องการ ไม่รวม confirmPassword
      const payload: any = {
        firstName: formValue.firstName?.trim(),
        email: formValue.email?.trim(),
        password: formValue.password
      };

      if (formValue.lastName?.trim()) payload.lastName = formValue.lastName.trim();
      if (formValue.phone?.trim()) payload.phone = formValue.phone.trim();

      await this.auth.register(payload);
      await this.router.navigateByUrl("/");
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || "Registration failed", "error");
    } finally {
      this.loading.set(false);
    }
  }
}
