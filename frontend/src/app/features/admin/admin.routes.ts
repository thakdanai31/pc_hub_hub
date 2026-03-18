import { inject } from "@angular/core";
import { Routes, Router } from "@angular/router";
import { authGuard } from "../../core/guards/auth.guard";
import { roleGuard } from "../../core/guards/role.guard";
import { AuthService } from "../../core/services/auth.service";
import { AdminLayoutComponent } from "./admin-layout.component";
import { BrandsPageComponent } from "./brands-page.component";
import { CategoriesPageComponent } from "./categories-page.component";
import { DashboardPageComponent } from "./dashboard-page.component";
import { UsersPageComponent } from "./users-page.component";

export const ADMIN_ROUTES: Routes = [
  {
    path: "",
    component: AdminLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: {
      roles: ["ADMIN", "STAFF"],
    },
    children: [
      {
        path: "",
        pathMatch: "full",
        canActivate: [
          () => {
            const auth = inject(AuthService);
            const router = inject(Router);
            return auth.isAdmin() ? true : router.parseUrl("/admin/orders");
          }
        ],
        component: DashboardPageComponent,
      },
      {
        path: "products",
        loadComponent: () =>
          import("./products-page.component").then(
            (module) => module.ProductsPageComponent,
          ),
      },
      {
        path: "categories",
        component: CategoriesPageComponent,
      },
      {
        path: "brands",
        component: BrandsPageComponent,
      },
      {
        path: "orders",
        loadComponent: () =>
          import("./orders-page.component").then((module) => module.OrdersPageComponent),
      },
      {
        path: "payments",
        loadComponent: () =>
          import("./payments-page.component").then(
            (module) => module.PaymentsPageComponent,
          ),
      },
      {
        path: "coupons",
        loadComponent: () =>
          import("./coupons-page.component").then(
            (module) => module.CouponsPageComponent,
          ),
      },
      {
        path: "inventory",
        loadComponent: () =>
          import("./inventory-page.component").then(
            (m) => m.InventoryPageComponent,
          ),
      },
      {
        path: "claims",
        loadComponent: () =>
          import("./claims-page.component").then(
            (m) => m.AdminClaimsPageComponent,
          ),
      },
      {
        path: "users",
        component: UsersPageComponent,
        canActivate: [roleGuard],
        data: {
          roles: ["ADMIN"],
        },
      },
    ],
  },
];
