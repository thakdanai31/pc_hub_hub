import { Injectable, signal } from "@angular/core";
import Swal from 'sweetalert2';

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  label: string;
  message: string;
}

@Injectable({
  providedIn: "root",
})
export class ToastService {
  // Keep signal for backwards compatibility so existing references don't break
  readonly toastItems = signal<ToastItem[]>([]);

  private Toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3500,
    timerProgressBar: true,
    customClass: {
      popup: 'swal2-glass-toast'
    },
    showClass: {
      popup: 'animate__animated animate__bounceInDown'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOutUp'
    }
  });

  show(message: string, type: ToastType = "info"): void {
    const iconMap: Record<ToastType, 'success' | 'error' | 'info'> = {
      success: 'success',
      error: 'error',
      info: 'info'
    };

    this.Toast.fire({
      icon: iconMap[type],
      title: message
    });
  }

  dismiss(id: string): void {
    Swal.close();
  }
}
