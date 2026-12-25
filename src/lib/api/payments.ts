// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/payments.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

/** Fetches available payment configuration, active gateway, and public keys. */
export async function getPaymentConfig<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_payment_config()
  const url = `/payments/config`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Initializes a checkout transaction with the backend payment service. */
export async function initializePayment<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: initialize_payment(token, amount, purpose, organisation_id, callback_url, metadata)
  const url = `/payments/initialize`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Verifies transaction status and triggers quota fulfillment on backend. */
export async function verifyPayment<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: verify_payment(token, reference)
  const url = `/payments/verify/${encodeURIComponent(String(params.reference ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches the store catalog containing plans, top-up booster packs, nu-coins, and org products */
export async function getStoreCatalog<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_store_catalog()
  const url = `/payments/store/catalog`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches past transactions, payment receipts, and fulfillment status for the authenticated user. */
export async function getPaymentHistory<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_payment_history(token)
  const url = `/payments/history`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches workspace payment history, tier upgrade receipts, and transaction records for an organization. */
export async function getOrgPaymentHistory<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_org_payment_history(token, org_id)
  const url = `/payments/organisations/${encodeURIComponent(String(params.org_id ?? ''))}/history`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches all store products (active and inactive) for Super Admin Studio. */
export async function getAdminStoreProducts<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_store_products(token)
  const url = `/payments/admin/products`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Creates a new product in the store database. */
export async function createAdminStoreProduct<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_admin_store_product(token, payload)
  const url = `/payments/admin/products`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Updates price, badges, perks, or active status of a store product. */
export async function updateAdminStoreProduct<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_admin_store_product(token, product_id, payload)
  const url = `/payments/admin/products/${encodeURIComponent(String(params.product_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Deletes a store product from the database. */
export async function deleteAdminStoreProduct<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_admin_store_product(token, product_id)
  const url = `/payments/admin/products/${encodeURIComponent(String(params.product_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches all organisation plans from PostgreSQL 'plans' table. */
export async function getAdminOrgPlans<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_org_plans(token)
  const url = `/payments/admin/org-plans`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Creates or updates an organisation plan in the PostgreSQL 'plans' table. */
export async function saveAdminOrgPlan<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: save_admin_org_plan(token, payload)
  const url = `/payments/admin/org-plans`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Explicitly exchanges user's Nu-Coins for bonus AI Generation credits. */
export async function exchangeCoinsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: exchange_coins_api(token, package_id)
  const url = `/payments/store/exchange-coins`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}
