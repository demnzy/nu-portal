// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/subscription.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

export async function getPlansConfig<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_plans_config(token)
  const url = `/subscription/plans/config`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getSubscriptionStatus<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_subscription_status(token)
  const url = `/subscription/status`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}
