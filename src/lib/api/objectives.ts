import { nuRequest } from './client';

export interface PlatformObjective {
	code: string;
	title: string;
	description: string;
	category: string;
	target_value: number;
	reward_coins: number;
	current_value: number;
	is_completed: boolean;
	can_claim: boolean;
}

export const DEFAULT_PRELIM_OBJECTIVES: PlatformObjective[] = [
	{
		code: 'finish_first_course',
		title: 'Course Master',
		description: 'Complete all modules in any registered university course.',
		category: 'course',
		target_value: 1,
		reward_coins: 100,
		current_value: 0,
		is_completed: false,
		can_claim: false
	},
	{
		code: 'streak_5_day',
		title: '5-Day Duo Streak',
		description: 'Maintain an unbroken 5-day study streak with your accountability partner.',
		category: 'streak',
		target_value: 5,
		reward_coins: 60,
		current_value: 0,
		is_completed: false,
		can_claim: false
	},
	{
		code: 'study_time_60m',
		title: 'Deep Focus (60m)',
		description: 'Log at least 60 active study minutes in the Self-Study Hub today.',
		category: 'study_time',
		target_value: 60,
		reward_coins: 40,
		current_value: 0,
		is_completed: false,
		can_claim: false
	},
	{
		code: 'practice_100q',
		title: 'Question Grinder',
		description: 'Complete 100 CBT or practice questions across your courses.',
		category: 'questions',
		target_value: 100,
		reward_coins: 50,
		current_value: 0,
		is_completed: false,
		can_claim: false
	}
];

export async function getPlatformObjectivesApi(token?: string): Promise<{
	status: string;
	coins_balance: number;
	objectives: PlatformObjective[];
}> {
	const res = await nuRequest<{
		status?: string;
		coins_balance?: number;
		objectives?: PlatformObjective[];
	}>('/objectives', { token });
	if (res.ok && res.data) {
		return {
			status: res.data.status ?? 'success',
			coins_balance: res.data.coins_balance ?? 0,
			objectives:
				Array.isArray(res.data.objectives) && res.data.objectives.length > 0
					? res.data.objectives
					: DEFAULT_PRELIM_OBJECTIVES
		};
	}
	return {
		status: 'success',
		coins_balance: 0,
		objectives: DEFAULT_PRELIM_OBJECTIVES
	};
}

export async function claimObjectiveRewardApi(objectiveCode: string, token?: string) {
	const res = await nuRequest(`/objectives/${encodeURIComponent(objectiveCode)}/claim`, {
		method: 'POST',
		token
	});
	return res.ok
		? res.data
		: { status: 'error', message: (res.data as any)?.detail ?? 'Failed to claim reward' };
}

export async function getCoinWalletLedgerApi(limit = 50, token?: string) {
	const res = await nuRequest('/objectives/wallet/ledger', {
		token,
		params: { limit }
	});
	return res.ok ? res.data : { status: 'success', balance: 0, transactions: [] };
}

// 1:1 complete NU-Front parity namespace
export * as raw_objectives from './generated/objectives.generated';
