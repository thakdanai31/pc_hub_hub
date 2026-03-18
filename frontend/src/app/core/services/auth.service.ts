import { HttpErrorResponse } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { firstValueFrom } from "rxjs";
import type { AuthTokens, AuthSession, UserProfile } from "../models/domain.models";
import { ApiClientService } from "./api-client.service";
import { ToastService } from "./toast.service";

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload extends LoginPayload {
  firstName: string;
  lastName?: string;
  phone?: string;
}

interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

interface CreateStaffPayload extends RegisterPayload {
  role: "ADMIN" | "STAFF";
}

const ACCESS_TOKEN_KEY = "pchub.access_token";
const REFRESH_TOKEN_KEY = "pchub.refresh_token";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  private readonly api = inject(ApiClientService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly currentUser = signal<UserProfile | null>(null);
  private readonly accessToken = signal<string | null>(
    localStorage.getItem(ACCESS_TOKEN_KEY),
  );
  private readonly refreshToken = signal<string | null>(
    localStorage.getItem(REFRESH_TOKEN_KEY),
  );
  private refreshPromise: Promise<boolean> | null = null;
  private loginPromise: Promise<AuthSession> | null = null;

  readonly user = this.currentUser.asReadonly();
  readonly token = this.accessToken.asReadonly();
  readonly isAuthenticated = computed(() => !!this.accessToken());
  readonly isAdmin = computed(() => this.currentUser()?.role === "ADMIN");
  readonly isStaff = computed(() => {
    const role = this.currentUser()?.role;
    return role === "ADMIN" || role === "STAFF";
  });

  async initialize(): Promise<void> {
    const accessToken = this.accessToken();
    const refreshToken = this.refreshToken();

    if (!accessToken && !refreshToken) {
      return;
    }

    // If we have an access token, try to load the profile first
    if (accessToken) {
      try {
        await this.loadProfile();
        return;
      } catch (error) {
        if (error instanceof HttpErrorResponse && error.status === 0) {
          this.toast.show("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่ภายหลัง", "error");
          return; // Stop immediately if server is down
        }
        console.warn("[AuthService] Access token invalid, attempting refresh...");
        // Fall through to refresh flow if loadProfile fails
      }
    }

    // Only attempt refresh if we have a refresh token and no valid session
    if (refreshToken) {
      const refreshed = await this.refreshSession();
      if (refreshed) {
        try {
          await this.loadProfile();
          return;
        } catch (error) {
          if (error instanceof HttpErrorResponse && error.status === 0) {
            this.toast.show("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่ภายหลัง", "error");
            return;
          }
          // If loadProfile fails even after refresh, clear everything
        }
      }
    }

    this.clearSession();
  }

  async login(payload: LoginPayload): Promise<AuthSession> {
    if (this.loginPromise) {
      return this.loginPromise;
    }

    this.loginPromise = (async () => {
      try {
        const session = await firstValueFrom(
          this.api.post<AuthSession>("/auth/login", payload),
        );
        this.setSession(session);
        this.toast.show("Signed in successfully", "success");
        return session;
      } catch (error) {
        if (error instanceof HttpErrorResponse && error.status === 0) {
          this.toast.show("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่ภายหลัง", "error");
        }
        throw error;
      } finally {
        this.loginPromise = null;
      }
    })();

    return this.loginPromise;
  }

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const session = await firstValueFrom(
      this.api.post<AuthSession>("/auth/register", payload),
    );
    this.setSession(session);
    this.toast.show("Account created", "success");
    return session;
  }

  async loadProfile(): Promise<UserProfile> {
    try {
      const profile = await firstValueFrom(this.api.get<UserProfile>("/auth/profile"));
      this.currentUser.set(profile);
      return profile;
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 0) {
        // Force logout for safety if server is unreachable
        this.clearSession();
      }
      throw error;
    }
  }

  async updateProfile(payload: {
    firstName?: string;
    lastName?: string | null;
    phone?: string | null;
  }): Promise<UserProfile> {
    const profile = await firstValueFrom(
      this.api.put<UserProfile>("/users/profile", payload),
    );
    this.currentUser.set(profile);
    this.toast.show("Profile updated", "success");
    return profile;
  }

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    await firstValueFrom(
      this.api.post<{ message: string }>("/auth/change-password", payload),
    );
    this.toast.show("Password changed", "success");
  }

  async logout(): Promise<void> {
    const refreshToken = this.refreshToken();

    try {
      if (refreshToken) {
        await firstValueFrom(
          this.api.post<{ message: string }>("/auth/logout", {
            refreshToken,
          }),
        );
      }
    } finally {
      this.clearSession();
      await this.router.navigateByUrl("/login");
    }
  }

  async logoutAll(): Promise<void> {
    try {
      await firstValueFrom(
        this.api.post<{ message: string }>("/auth/logout-all", {}),
      );
    } finally {
      this.clearSession();
      await this.router.navigateByUrl("/login");
    }
  }

  async refreshSession(): Promise<boolean> {
    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      this.clearSession();
      return false;
    }

    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.performRefresh(refreshToken);

    try {
      const success = await this.refreshPromise;
      return success;
    } finally {
      this.refreshPromise = null;
    }
  }

  getAccessToken(): string | null {
    return this.accessToken();
  }

  getRefreshToken(): string | null {
    return this.refreshToken();
  }

  async createStaffUser(payload: CreateStaffPayload): Promise<UserProfile> {
    const profile = await firstValueFrom(
      this.api.post<UserProfile>("/auth/staff", payload),
    );
    this.toast.show("Staff account created", "success");
    return profile;
  }

  private async performRefresh(refreshToken: string): Promise<boolean> {
    try {
      // Use a dedicated refresh call that won't be intercepted or cause recursion
      const tokens = await firstValueFrom(
        this.api.post<AuthTokens>("/auth/refresh", {
          refreshToken,
        }),
      );

      if (!tokens || !tokens.accessToken) {
        throw new Error("Invalid refresh response");
      }

      this.persistTokens(tokens);
      return true;
    } catch (error) {
      console.error("[AuthService] Refresh failed:", error);
      
      if (error instanceof HttpErrorResponse) {
        if (error.status === 0) {
          this.toast.show("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่ภายหลัง", "error");
          return false; // Stop refresh but don't clear session yet if it's just a network error? 
          // Actually, the requirement said stop working immediately.
        } else if (error.status === 401 || error.status === 403 || error.status === 400) {
          this.toast.show("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่", "error");
        } else if (error.status === 429) {
          this.toast.show("มีการเรียกใช้งานบ่อยเกินไป กรุณารอสักครู่", "error");
        }
      }
      
      this.clearSession();
      // Ensure we stop any further processing and go to login
      void this.router.navigateByUrl("/login");
      return false;
    }
  }

  private setSession(session: AuthSession): void {
    this.currentUser.set(session.user);
    this.persistTokens(session.tokens);
  }

  private persistTokens(tokens: AuthTokens): void {
    this.accessToken.set(tokens.accessToken);
    this.refreshToken.set(tokens.refreshToken);
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  public clearSession(): void {
    this.currentUser.set(null);
    this.accessToken.set(null);
    this.refreshToken.set(null);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  private readHttpErrorMessage(error: HttpErrorResponse): string {
    const body = error.error;
    if (body && typeof body === "object" && "error" in body) {
      const errorBody = body.error;
      if (
        errorBody &&
        typeof errorBody === "object" &&
        "message" in errorBody &&
        typeof errorBody.message === "string"
      ) {
        return errorBody.message;
      }
    }

    return "Session expired";
  }
}
