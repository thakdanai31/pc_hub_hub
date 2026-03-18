import { CommonModule } from "@angular/common";
import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import type { UserProfile } from "../../core/models/domain.models";
import { AdminService } from "../../core/services/admin.service";
import { AuthService } from "../../core/services/auth.service";
import { ToastService } from "../../core/services/toast.service";
import { roleLabel } from "../../core/utils/status";

@Component({
  selector: "app-users-page",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-10">
      <header>
        <h2 class="text-3xl font-display font-bold text-white mb-2">User Management</h2>
        <p class="text-slate-500 text-sm">Control personnel access levels and system authentication.</p>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <!-- Personnel Onboarding -->
        <div class="lg:col-span-4">
          <div class="bg-slate-900 border border-slate-800 rounded-[32px] p-8 shadow-xl sticky top-28">
            <h3 class="text-lg font-bold text-white mb-8 flex items-center gap-3">
              <span class="w-8 h-8 bg-blue-600/20 text-blue-500 rounded-lg flex items-center justify-center text-xs">ADD</span>
              Personnel Onboarding
            </h3>

            <form class="space-y-6" (ngSubmit)="createStaff()">
              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                  <label>First Name</label>
                  <input name="firstName" [(ngModel)]="model.firstName" required placeholder="John" />
                </div>
                <div class="space-y-2">
                  <label>Last Name</label>
                  <input name="lastName" [(ngModel)]="model.lastName" placeholder="Doe" />
                </div>
              </div>

              <div class="space-y-2">
                <label>Corporate Email</label>
                <input type="email" name="email" [(ngModel)]="model.email" required placeholder="name@pchub.com" />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-2">
                  <label>Access Level</label>
                  <select name="role" [(ngModel)]="model.role">
                    <option value="STAFF">Staff</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div class="space-y-2">
                  <label>Auth Password</label>
                  <input type="password" name="password" [(ngModel)]="model.password" required placeholder="••••••••" />
                </div>
              </div>

              <div class="pt-4">
                <button type="submit" class="primary-button w-full !py-4 shadow-blue-900/40">
                  Provision Account
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Directory Table -->
        <div class="lg:col-span-8">
          <div class="bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl">
            <div class="p-8 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
              <h3 class="text-white font-bold uppercase text-xs tracking-widest">User Directory</h3>
              <span class="text-[10px] font-bold text-slate-500">{{ users().length }} Active Identities</span>
            </div>
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-950/50 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                <tr>
                  <th class="px-8 py-5">Identity & Metadata</th>
                  <th class="px-8 py-5">Role</th>
                  <th class="px-8 py-5">Security Status</th>
                  <th class="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/50">
                @for (user of users(); track user.id) {
                  <tr class="group hover:bg-slate-800/30 transition-colors">
                    <td class="px-8 py-6">
                      <div class="flex flex-col">
                        <span class="text-white font-bold text-sm mb-1 group-hover:text-blue-400 transition-colors">{{ user.firstName }} {{ user.lastName }}</span>
                        <p class="text-[10px] text-slate-500 font-mono">{{ user.email }}</p>
                      </div>
                    </td>
                    <td class="px-8 py-6">
                      <span class="text-xs font-bold text-slate-300">{{ roleLabel(user.role) }}</span>
                    </td>
                    <td class="px-8 py-6">
                      <span class="px-3 py-1 rounded-full text-[10px] font-bold border" 
                            [class]="user.isActive ? 'bg-emerald-500/5 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/5 text-rose-500 border-rose-500/20'">
                        {{ user.isActive ? 'AUTHORIZED' : 'LOCKED' }}
                      </span>
                    </td>
                    <td class="px-8 py-6 text-right">
                      <div class="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        @if (canToggle(user)) {
                          <button (click)="toggleUser(user)" 
                                  [class]="user.isActive ? 'bg-slate-800 text-rose-400 hover:bg-rose-600 hover:text-white' : 'bg-slate-800 text-emerald-400 hover:bg-emerald-600 hover:text-white'"
                                  class="px-4 py-2 rounded-lg text-[10px] font-bold uppercase transition-all">
                            {{ user.isActive ? 'Revoke' : 'Restore' }}
                          </button>
                        } @else {
                          <span class="text-[10px] font-bold text-slate-600 uppercase tracking-tighter italic">Self Record</span>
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
  `,
})
export class UsersPageComponent {
  private readonly adminService = inject(AdminService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly users = signal<UserProfile[]>([]);
  protected readonly roleLabel = roleLabel;
  protected readonly model: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    role: "STAFF" | "ADMIN";
  } = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    role: "STAFF",
  };

  constructor() {
    void this.loadUsers();
  }

  protected canToggle(user: UserProfile): boolean {
    return user.id !== this.authService.user()?.id;
  }

  protected async createStaff(): Promise<void> {
    if (!this.model.firstName || !this.model.email || !this.model.password) return;

    try {
      await this.authService.createStaffUser({
        firstName: this.model.firstName,
        lastName: this.model.lastName || undefined,
        email: this.model.email,
        phone: this.model.phone || undefined,
        password: this.model.password,
        role: this.model.role,
      });
      this.toast.show("User profile provisioned", "success");
      this.model.firstName = "";
      this.model.lastName = "";
      this.model.email = "";
      this.model.phone = "";
      this.model.password = "";
      this.model.role = "STAFF";
      await this.loadUsers();
    } catch (e: any) {
      this.toast.show(e?.error?.error?.message || "Failed to provision user.", "error");
    }
  }

  protected async toggleUser(user: UserProfile): Promise<void> {
    try {
      await firstValueFrom(
        this.adminService.toggleUserActive(user.id, !user.isActive),
      );
      this.toast.show(`Identity ${!user.isActive ? 'Restored' : 'Locked'}`, "success");
      await this.loadUsers();
    } catch {
      this.toast.show("Protocol error: Access control failed.", "error");
    }
  }

  private async loadUsers(): Promise<void> {
    try {
      const result = await firstValueFrom(this.adminService.getUsers({ limit: 100 }));
      this.users.set(result.items);
    } catch {
      this.toast.show("Directory offline.", "error");
    }
  }
}
