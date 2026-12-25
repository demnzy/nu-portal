// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/subscription.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/subscription.py::get_plans_config", "method": "GET", "path": "/subscription/plans/config", "transport": "none", "params": ["token"]}
export async function get_plans_config<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/subscription/plans/config`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPlansConfig = get_plans_config;

// @flet-parity: {"source": "src/requests/subscription.py::get_subscription_status", "method": "GET", "path": "/subscription/status", "transport": "none", "params": ["token"]}
export async function get_subscription_status<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/subscription/status`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSubscriptionStatus = get_subscription_status;
