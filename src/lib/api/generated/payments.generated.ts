// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/payments.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

/** Fetches available payment configuration, active gateway, and public keys. */
// @flet-parity: {"source": "src/requests/payments.py::get_payment_config", "method": "GET", "path": "/payments/config", "transport": "none", "params": []}
export async function get_payment_config<T = any>(options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/config`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const getPaymentConfig = get_payment_config;

/** Initializes a checkout transaction with the backend payment service. */
// @flet-parity: {"source": "src/requests/payments.py::initialize_payment", "method": "POST", "path": "/payments/initialize", "transport": "json", "params": ["token", "amount", "purpose", "organisation_id", "callback_url", "metadata"]}
export async function initialize_payment<T = any>(token?: string | null, amount?: any, purpose?: any, organisation_id?: any, callback_url?: any, metadata?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/initialize`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "amount": amount, "callback_url": callback_url, "metadata": metadata, "organisation_id": organisation_id, "purpose": purpose };
  return nuRequest<T>(url, reqOpts);
}
export const initializePayment = initialize_payment;

/** Verifies transaction status and triggers quota fulfillment on backend. */
// @flet-parity: {"source": "src/requests/payments.py::verify_payment", "method": "GET", "path": "/payments/verify/{reference}", "transport": "none", "params": ["token", "reference"]}
export async function verify_payment<T = any>(token?: string | null, reference?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/verify/${encodeURIComponent(String(reference ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const verifyPayment = verify_payment;

/** Fetches the store catalog containing plans, top-up booster packs, nu-coins, and org products */
// @flet-parity: {"source": "src/requests/payments.py::get_store_catalog", "method": "GET", "path": "/payments/store/catalog", "transport": "none", "params": []}
export async function get_store_catalog<T = any>(options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/store/catalog`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const getStoreCatalog = get_store_catalog;

/** Fetches past transactions, payment receipts, and fulfillment status for the authenticated user. */
// @flet-parity: {"source": "src/requests/payments.py::get_payment_history", "method": "GET", "path": "/payments/history", "transport": "none", "params": ["token"]}
export async function get_payment_history<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/history`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPaymentHistory = get_payment_history;

/** Fetches workspace payment history, tier upgrade receipts, and transaction records for an organization. */
// @flet-parity: {"source": "src/requests/payments.py::get_org_payment_history", "method": "GET", "path": "/payments/organisations/{org_id}/history", "transport": "none", "params": ["token", "org_id"]}
export async function get_org_payment_history<T = any>(token?: string | null, org_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/organisations/${encodeURIComponent(String(org_id ?? ''))}/history`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getOrgPaymentHistory = get_org_payment_history;

/** Fetches all store products (active and inactive) for Super Admin Studio. */
// @flet-parity: {"source": "src/requests/payments.py::get_admin_store_products", "method": "GET", "path": "/payments/admin/products", "transport": "none", "params": ["token"]}
export async function get_admin_store_products<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/admin/products`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAdminStoreProducts = get_admin_store_products;

/** Creates a new product in the store database. */
// @flet-parity: {"source": "src/requests/payments.py::create_admin_store_product", "method": "POST", "path": "/payments/admin/products", "transport": "json", "params": ["token", "payload"]}
export async function create_admin_store_product<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/admin/products`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createAdminStoreProduct = create_admin_store_product;

/** Updates price, badges, perks, or active status of a store product. */
// @flet-parity: {"source": "src/requests/payments.py::update_admin_store_product", "method": "PUT", "path": "/payments/admin/products/{product_id}", "transport": "json", "params": ["token", "product_id", "payload"]}
export async function update_admin_store_product<T = any>(token?: string | null, product_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/admin/products/${encodeURIComponent(String(product_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateAdminStoreProduct = update_admin_store_product;

/** Deletes a store product from the database. */
// @flet-parity: {"source": "src/requests/payments.py::delete_admin_store_product", "method": "DELETE", "path": "/payments/admin/products/{product_id}", "transport": "none", "params": ["token", "product_id"]}
export async function delete_admin_store_product<T = any>(token?: string | null, product_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/admin/products/${encodeURIComponent(String(product_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteAdminStoreProduct = delete_admin_store_product;

/** Fetches all organisation plans from PostgreSQL 'plans' table. */
// @flet-parity: {"source": "src/requests/payments.py::get_admin_org_plans", "method": "GET", "path": "/payments/admin/org-plans", "transport": "none", "params": ["token"]}
export async function get_admin_org_plans<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/admin/org-plans`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAdminOrgPlans = get_admin_org_plans;

/** Creates or updates an organisation plan in the PostgreSQL 'plans' table. */
// @flet-parity: {"source": "src/requests/payments.py::save_admin_org_plan", "method": "POST", "path": "/payments/admin/org-plans", "transport": "json", "params": ["token", "payload"]}
export async function save_admin_org_plan<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/admin/org-plans`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const saveAdminOrgPlan = save_admin_org_plan;

/** Explicitly exchanges user's Nu-Coins for bonus AI Generation credits. */
// @flet-parity: {"source": "src/requests/payments.py::exchange_coins_api", "method": "POST", "path": "/payments/store/exchange-coins", "transport": "json", "params": ["token", "package_id"]}
export async function exchange_coins_api<T = any>(token?: string | null, package_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/payments/store/exchange-coins`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "package_id": package_id };
  return nuRequest<T>(url, reqOpts);
}
export const exchangeCoinsApi = exchange_coins_api;
