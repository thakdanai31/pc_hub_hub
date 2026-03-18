import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, EMPTY, finalize, tap } from 'rxjs';
import { Cart, CartItem, ProductCard } from '../models/domain.models';
import { CustomerService } from './customer.service';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly customerService = inject(CustomerService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  // Core State
  private readonly cartState = signal<Cart | null>(null);
  private isRefreshing = false;
  
  // Computed Properties (Real-time updates)
  readonly cart = this.cartState.asReadonly();
  readonly itemCount = computed(() => {
    return this.cartState()?.items.reduce((acc, item) => acc + item.quantity, 0) ?? 0;
  });
  readonly subTotal = computed(() => {
    return this.cartState()?.items.reduce((acc, item) => {
      const price = typeof item.unitPrice === 'string' ? parseFloat(item.unitPrice) : item.unitPrice;
      return acc + (price * item.quantity);
    }, 0) ?? 0;
  });

  // UI State
  readonly isDrawerOpen = signal(false);
  private isAdding = false;

  constructor() {
    // Load cart when user is authenticated
    if (this.auth.isAuthenticated()) {
      this.refreshCart();
    }
  }

  toggleDrawer(open?: boolean): void {
    this.isDrawerOpen.set(open ?? !this.isDrawerOpen());
  }

  refreshCart(): void {
    if (!this.auth.isAuthenticated() || this.isRefreshing) return;
    
    this.isRefreshing = true;
    this.customerService.getCart().pipe(
      catchError((error) => {
        if (error.status === 0) {
          this.toast.show('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
        }
        return EMPTY;
      })
    ).subscribe({
      next: (cart) => {
        this.cartState.set(cart);
        this.isRefreshing = false;
      },
      error: (err) => {
        console.error('Failed to load cart', err);
        this.isRefreshing = false;
      }
    });
  }

  addItem(productId: string, quantity: number = 1): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Please sign in to add items to cart', 'info');
      return;
    }

    if (this.isAdding) return;

    this.isAdding = true;
    this.customerService.addToCart(productId, quantity).pipe(
      tap((updatedCart) => {
        this.cartState.set(updatedCart);
        console.log('[Cart] Added item ID:', productId);
        this.toast.show('Added to hardware matrix', 'success');
        this.toggleDrawer(true); // Auto-open drawer when adding
      }),
      catchError((error) => {
        if (error.status === 0) {
          this.toast.show('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
        } else {
          this.toast.show(error?.error?.error?.message || 'Failed to add item', 'error');
        }
        return EMPTY;
      }),
      finalize(() => { this.isAdding = false; })
    ).subscribe();
  }

  updateQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }

    this.customerService.updateCartItem(productId, quantity).subscribe({
      next: (updatedCart) => this.cartState.set(updatedCart),
      error: () => this.toast.show('Failed to update quantity', 'error')
    });
  }

  removeItem(productId: string): void {
    this.customerService.removeCartItem(productId).subscribe({
      next: (updatedCart) => {
        this.cartState.set(updatedCart);
        this.toast.show('Item decommissioned from cart', 'info');
      }
    });
  }

  clearCart(): void {
    this.customerService.clearCart().subscribe({
      next: () => {
        this.cartState.set(null);
        this.toast.show('Cart sanitized', 'success');
      }
    });
  }
}
