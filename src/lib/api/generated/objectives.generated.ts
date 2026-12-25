// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/objectives.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/objectives.py::get_platform_objectives_api", "method": "GET", "path": "/objectives", "transport": "none", "params": ["token"]}
export async function get_platform_objectives_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/objectives`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPlatformObjectivesApi = get_platform_objectives_api;

// @flet-parity: {"source": "src/requests/objectives.py::claim_objective_reward_api", "method": "POST", "path": "/objectives/{objective_code}/claim", "transport": "none", "params": ["token", "objective_code"]}
export async function claim_objective_reward_api<T = any>(token?: string | null, objective_code?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/objectives/${encodeURIComponent(String(objective_code ?? ''))}/claim`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const claimObjectiveRewardApi = claim_objective_reward_api;

// @flet-parity: {"source": "src/requests/objectives.py::get_coin_wallet_ledger_api", "method": "GET", "path": "/objectives/wallet/ledger", "transport": "query", "params": ["token", "limit"]}
export async function get_coin_wallet_ledger_api<T = any>(token?: string | null, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/objectives/wallet/ledger`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getCoinWalletLedgerApi = get_coin_wallet_ledger_api;
