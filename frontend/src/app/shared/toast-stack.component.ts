import { Component, inject } from "@angular/core";
import { ToastService } from "../core/services/toast.service";

@Component({
  selector: "app-toast-stack",
  standalone: true,
  template: `<!-- Retained empty component to not break existing app imports -->`,
})
export class ToastStackComponent {
  protected readonly toastService = inject(ToastService);
}
