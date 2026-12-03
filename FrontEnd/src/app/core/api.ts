import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import { Product, ProductColor } from './models';
import { loadJson, saveJson } from './storage';

/* ================================================================== Types */
export type Role = 'Admin' | 'Customer';
export type OrderStatus = 'Placed' | 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentMethod = 'COD' | 'UPI';

export interface AppUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

interface AuthResponse {
  token: string;
  expiresAt: string;
  user: AppUser;
}

export interface ShippingAddress {
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItem {
  productId: number;
  productName: string;
  image: string;
  crop?: string | null;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon?: string | null;
  shippingAddress: ShippingAddress;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  customerName?: string | null;
  customerEmail?: string | null;
}

export interface PlaceOrderRequest {
  items: { productId: number; size: string; color: string; qty: number }[];
  shipping: ShippingAddress;
  paymentMethod: PaymentMethod;
  coupon?: string | null;
  notes?: string | null;
}

export interface ProductUpsert {
  name: string;
  category: string;
  occasions: string[];
  fabricType: string;
  price: number;
  mrp: number;
  image: string;
  crop?: string | null;
  colors: ProductColor[];
  sizes: string[];
  tags: string[];
  description: string;
  fabric: string;
  stock: number;
  isActive: boolean;
}

export interface AdminUser extends AppUser {
  orders: number;
  spent: number;
}

export interface DashboardStats {
  totalRevenue: number;
  ordersToday: number;
  totalOrders: number;
  pendingOrders: number;
  customers: number;
  products: number;
  lowStock: number;
  recentOrders: Order[];
  lowStockProducts: Product[];
  last7Days: { day: string; revenue: number; orders: number }[];
  salesByCategory: { category: string; revenue: number; units: number }[];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const ORDER_STEPS: OrderStatus[] = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

/** Turns an API error into a friendly message. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Is the API running?';
    if (err.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    const body = err.error;
    if (body?.errors) {
      const first = Object.values(body.errors as Record<string, string[]>)[0];
      if (first?.length) return first[0];
    }
    if (body?.title) return body.title;
  }
  return fallback;
}

/* =================================================================== Auth */
interface Session {
  token: string;
  expiresAt: string;
  user: AppUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly session = signal<Session | null>(this.restore());
  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isLoggedIn = computed(() => !!this.session());
  readonly isAdmin = computed(() => this.user()?.role === 'Admin');

  private restore(): Session | null {
    const s = loadJson<Session | null>('mf-session', null);
    return s && new Date(s.expiresAt) > new Date() ? s : null;
  }

  private store(s: Session | null): void {
    this.session.set(s);
    saveJson('mf-session', s);
  }

  async login(email: string, password: string): Promise<AppUser> {
    const res = await firstValueFrom(this.http.post<AuthResponse>('/api/auth/login', { email, password }));
    this.store(res);
    return res.user;
  }

  async register(data: { name: string; email: string; phone?: string; password: string }): Promise<AppUser> {
    const res = await firstValueFrom(this.http.post<AuthResponse>('/api/auth/register', data));
    this.store(res);
    return res.user;
  }

  async updateProfile(data: { name: string; phone?: string | null }): Promise<void> {
    const user = await firstValueFrom(this.http.put<AppUser>('/api/auth/me', data));
    const s = this.session();
    if (s) this.store({ ...s, user });
  }

  changePassword(currentPassword: string, newPassword: string): Promise<void> {
    return firstValueFrom(this.http.post<void>('/api/auth/change-password', { currentPassword, newPassword }));
  }

  logout(redirect = true): void {
    this.store(null);
    if (redirect) this.router.navigateByUrl('/');
  }
}

/** Adds the JWT to API calls and signs the user out if the token is rejected. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const request = token && req.url.startsWith('/api/') ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(
    catchError((e: unknown) => {
      if (e instanceof HttpErrorResponse && e.status === 401 && token && !req.url.includes('/auth/login')) auth.logout(false);
      return throwError(() => e);
    }),
  );
};

/** Only signed-in users. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Only company employees (Admin role). */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  return auth.isAdmin() || router.createUrlTree(['/']);
};

/** Signed-in users don't need the login/register pages. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.isLoggedIn() || inject(Router).createUrlTree([auth.isAdmin() ? '/admin' : '/account']);
};

/* ================================================================= Orders */
@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);

  place(req: PlaceOrderRequest): Promise<Order> {
    return firstValueFrom(this.http.post<Order>('/api/orders', req));
  }
  mine(): Promise<Order[]> {
    return firstValueFrom(this.http.get<Order[]>('/api/orders/mine'));
  }
  get(number: string): Promise<Order> {
    return firstValueFrom(this.http.get<Order>(`/api/orders/${number}`));
  }
  cancel(number: string): Promise<Order> {
    return firstValueFrom(this.http.post<Order>(`/api/orders/${number}/cancel`, {}));
  }
}

/* ================================================================== Admin */
@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  stats(): Promise<DashboardStats> {
    return firstValueFrom(this.http.get<DashboardStats>('/api/admin/stats'));
  }
  products(): Promise<Product[]> {
    return firstValueFrom(this.http.get<Product[]>('/api/admin/products'));
  }
  createProduct(p: ProductUpsert): Promise<Product> {
    return firstValueFrom(this.http.post<Product>('/api/admin/products', p));
  }
  updateProduct(id: number, p: ProductUpsert): Promise<Product> {
    return firstValueFrom(this.http.put<Product>(`/api/admin/products/${id}`, p));
  }
  deleteProduct(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`/api/admin/products/${id}`));
  }
  upload(file: File): Promise<{ url: string }> {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<{ url: string }>('/api/admin/uploads', form));
  }
  orders(params: { status?: string; q?: string; page?: number; pageSize?: number }): Promise<Paged<Order>> {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));
    return firstValueFrom(this.http.get<Paged<Order>>('/api/admin/orders', { params: clean as Record<string, string> }));
  }
  setOrderStatus(id: number, status: OrderStatus): Promise<Order> {
    return firstValueFrom(this.http.patch<Order>(`/api/admin/orders/${id}/status`, { status }));
  }
  users(role?: Role): Promise<AdminUser[]> {
    return firstValueFrom(this.http.get<AdminUser[]>('/api/admin/users', { params: role ? { role } : {} }));
  }
  createUser(u: { name: string; email: string; phone?: string; password: string; role: Role }): Promise<AppUser> {
    return firstValueFrom(this.http.post<AppUser>('/api/admin/users', u));
  }
  updateUser(id: number, patch: { isActive?: boolean; role?: Role }): Promise<AppUser> {
    return firstValueFrom(this.http.patch<AppUser>(`/api/admin/users/${id}`, patch));
  }
}
