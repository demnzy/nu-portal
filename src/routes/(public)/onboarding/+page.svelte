<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		Layers,
		GraduationCap,
		MessageSquare,
		Flame,
		Sparkles,
		Target,
		ArrowLeft,
		ArrowRight,
		CheckCircle2
	} from '@lucide/svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { resetRequest } from '$lib/api/auth';

	// 1:1 compact port of ONBOARDING_SCREENS from NU-Front/src/components/onboarding_overlay.py
	let currentSlide = $state(0);
	let goalMinutes = $state<15 | 30 | 60>(30);
	let selectedTopics = $state<string[]>(['STEM & Engineering', 'CBT Exam Prep']);

	const focusTopics = [
		'STEM & Engineering',
		'CBT Exam Prep',
		'Computer Science',
		'Medical Sciences',
		'Business & Finance',
		'Arts & Humanities'
	];

	const slides = [
		{
			stepLabel: 'Self-Study Hub',
			title: 'Notes to Decks & Quizzes',
			desc: 'Turn lecture notes and PDFs into active-recall flashcards and timed mock exams in seconds.',
			bullets: ['Active Recall Decks', 'Practice Quizzes', 'Timed CBT Exams', '1-Tap Launch'],
			image: '/onboarding_1.jpg',
			btnText: 'Explore Courses'
		},
		{
			stepLabel: 'Courses & Spaces',
			title: 'Course Tracks & Spaces',
			desc: 'Structured syllabus roadmaps with interactive drills, code labs, and cohort study spaces.',
			bullets: ['Tracked Modules', 'Course Spaces', 'Interactive Drills', 'Code Labs'],
			image: '/onboarding_2.jpg',
			btnText: 'Discover Nu Chat'
		},
		{
			stepLabel: 'Nu Chat & AI',
			title: 'Peer Chat & Nu Owl AI',
			desc: 'Study in course channels and get 24/7 instant homework explanations from Nu Owl AI.',
			bullets: ['Classmate Channels', '24/7 AI Tutor', 'Encrypted Chat', 'Notes & Code'],
			image: '/nu chat 3.png',
			btnText: 'Meet Study Duos'
		},
		{
			stepLabel: 'Study Network',
			title: 'Accountability & Duo Streaks',
			desc: 'Pair up with coursemates, build daily study streaks together, and duel on exam questions.',
			bullets: ['Duo Study Streaks', 'Campus Matching', 'Peer Quiz Duels', 'Shared Packs'],
			image: '/onboarding_3.jpg',
			btnText: "See What's New"
		},
		{
			stepLabel: "What's New",
			title: "What's New in Nu Age",
			desc: 'Fresh tools to help you stay consistent, study with friends, and learn at your own pace.',
			bullets: ['Duo Streaks & Duels', 'Course Spaces', '5 Themes & Fonts', 'Coins & Ranks'],
			image: '/study_hub_transparent.png',
			btnText: 'Set Your Goal'
		},
		{
			stepLabel: 'Study Goals',
			title: 'Set Your Daily Goal',
			desc: 'Choose how much time you want to spend learning each day.',
			bullets: [],
			image: null,
			btnText: 'Launch Study Hub'
		}
	];

	function toggleTopic(topic: string) {
		selectedTopics = selectedTopics.includes(topic)
			? selectedTopics.filter((t) => t !== topic)
			: [...selectedTopics, topic];
	}

	async function completeOnboarding() {
		localStorage.setItem('app_onboarding_shown_v1', 'true');
		localStorage.setItem('has_seen_onboarding', 'true');
		localStorage.setItem('study_goal_minutes', String(goalMinutes));
		localStorage.setItem('study_focus', JSON.stringify(selectedTopics));
		if (authSession.accessToken) {
			void resetRequest(
				{ study_goal_minutes: goalMinutes, study_focus: selectedTopics },
				authSession.accessToken
			);
		}
		await goto(authSession.accessToken ? '/dashboard' : '/login');
	}
</script>

<svelte:head>
	<title>Welcome — Nu Age</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-[var(--nu-surface)] px-4 py-3">
	<header class="mx-auto flex w-full max-w-[600px] items-center justify-between">
		<div class="flex items-center gap-2">
			<img src="/icon.png" alt="Nu Age" width="28" height="28" class="h-7 w-7 rounded-lg" />
			<span class="nu-heading text-[16px] font-extrabold text-[var(--nu-primary)]">Nu Age</span>
		</div>
		<button
			type="button"
			data-testid="onboarding-skip"
			onclick={completeOnboarding}
			class="nu-tactile rounded-lg px-2.5 py-1 text-[12px] font-semibold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
		>
			Skip Tour
		</button>
	</header>

	<main class="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center py-4">
		<div class="nu-card nu-fade-up space-y-4 p-5">
			<div class="flex items-center gap-1.5">
				{#each slides as _, idx}
					<button
						type="button"
						aria-label="Slide {idx + 1}"
						onclick={() => (currentSlide = idx)}
						class="h-1 flex-1 rounded-full transition-all"
						style="background: {idx <= currentSlide
							? 'var(--nu-primary)'
							: 'var(--nu-surface-container-highest)'};"
					></button>
				{/each}
			</div>

			{#if currentSlide < 5}
				<div class="space-y-3">
					<span
						class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
						style="background: color-mix(in srgb, var(--nu-primary) 13%, transparent); color: var(--nu-primary);"
					>
						{#if currentSlide === 0}
							<Layers size={12} />
						{:else if currentSlide === 1}
							<GraduationCap size={12} />
						{:else if currentSlide === 2}
							<MessageSquare size={12} />
						{:else if currentSlide === 3}
							<Flame size={12} />
						{:else}
							<Sparkles size={12} />
						{/if}
						{slides[currentSlide].stepLabel}
					</span>

					{#if slides[currentSlide].image}
						<div
							class="flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]"
						>
							<img
								src={slides[currentSlide].image}
								alt={slides[currentSlide].title}
								class="h-full w-full object-cover"
							/>
						</div>
					{/if}

					<div class="space-y-1">
						<h1 class="nu-heading text-[19px] font-extrabold">{slides[currentSlide].title}</h1>
						<p class="text-[12.5px] leading-snug text-[var(--nu-muted)]">
							{slides[currentSlide].desc}
						</p>
					</div>

					<div class="flex flex-wrap gap-1.5">
						{#each slides[currentSlide].bullets as b}
							<span
								class="rounded-lg px-2 py-1 text-[11px] font-semibold"
								style="background: color-mix(in srgb, var(--nu-on-surface) 6%, transparent);"
							>
								{b}
							</span>
						{/each}
					</div>
				</div>
			{:else}
				<div class="space-y-3.5">
					<span
						class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
						style="background: color-mix(in srgb, var(--nu-primary) 13%, transparent); color: var(--nu-primary);"
					>
						<Target size={12} />
						Study Goals
					</span>

					<div>
						<h1 class="nu-heading text-[19px] font-extrabold">Set Your Daily Goal</h1>
						<p class="text-[12.5px] text-[var(--nu-muted)]">
							Choose how much time you want to spend learning each day.
						</p>
					</div>

					<div class="grid grid-cols-3 gap-2">
						{#each [{ m: 15, label: '15 mins', tag: 'Casual' }, { m: 30, label: '30 mins', tag: 'Steady' }, { m: 60, label: '60 mins', tag: 'Intense' }] as opt}
							<button
								type="button"
								data-testid="goal-{opt.m}"
								onclick={() => (goalMinutes = opt.m as 15 | 30 | 60)}
								class="nu-tactile rounded-xl border p-2.5 text-center"
								style="border-color: {goalMinutes === opt.m
									? 'var(--nu-primary)'
									: 'var(--nu-outline)'}; background: {goalMinutes === opt.m
									? 'color-mix(in srgb, var(--nu-primary) 12%, transparent)'
									: 'transparent'};"
							>
								<div class="nu-heading text-[15px] font-extrabold">{opt.label}</div>
								<div class="text-[10.5px] text-[var(--nu-muted)]">{opt.tag}</div>
							</button>
						{/each}
					</div>

					<div class="flex flex-wrap gap-1.5">
						{#each focusTopics as topic}
							<button
								type="button"
								onclick={() => toggleTopic(topic)}
								class="nu-tactile inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold"
								style="border-color: {selectedTopics.includes(topic)
									? 'var(--nu-primary)'
									: 'var(--nu-outline)'}; background: {selectedTopics.includes(topic)
									? 'color-mix(in srgb, var(--nu-primary) 12%, transparent)'
									: 'transparent'}; color: {selectedTopics.includes(topic)
									? 'var(--nu-primary)'
									: 'var(--nu-on-surface)'};"
							>
								{#if selectedTopics.includes(topic)}
									<CheckCircle2 size={12} />
								{/if}
								<span>{topic}</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			<div class="flex items-center justify-between gap-2 pt-1">
				{#if currentSlide > 0}
					<button
						type="button"
						onclick={() => (currentSlide -= 1)}
						class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12.5px]"
					>
						<ArrowLeft size={14} /> Back
					</button>
				{:else}
					<div></div>
				{/if}

				{#if currentSlide < 5}
					<button
						type="button"
						data-testid="onboarding-next"
						onclick={() => (currentSlide += 1)}
						class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
					>
						<span>{slides[currentSlide].btnText}</span>
						<ArrowRight size={14} />
					</button>
				{:else}
					<button
						type="button"
						data-testid="onboarding-finish"
						onclick={completeOnboarding}
						class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
					>
						<span>Launch Study Hub</span>
						<ArrowRight size={14} />
					</button>
				{/if}
			</div>
		</div>
	</main>
</div>
