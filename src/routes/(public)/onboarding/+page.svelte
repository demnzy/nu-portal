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
	import ThemeSwitcherButton from '$lib/components/ui/ThemeSwitcherButton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';

	// 1:1 port of the 6-screen interactive presentation deck in onboarding.py & onboarding_overlay.py
	let currentSlide = $state(0);
	let goalMinutes = $state<15 | 30 | 60>(30);
	let selectedTopics = $state<string[]>(['Engineering & STEM', 'CBT Exam Prep']);

	const focusTopics = [
		'Engineering & STEM',
		'CBT Exam Prep',
		'Computer Science & Code Labs',
		'Medical & Life Sciences',
		'Business & Economics',
		'Arts & Humanities'
	];

	const slides = [
		{
			badge: 'Self-Study Hub',
			title: 'Turn Handouts into Flashcards & Timed CBT Simulators',
			subtitle:
				'Upload lecture PDFs or notes to generate spaced-repetition flashcards, adaptive quizzes, and realistic university exam drills.',
			image: '/onboarding_1.jpg'
		},
		{
			badge: 'Courses & Spaces',
			title: 'Structured University Syllabi & Interactive Code Labs',
			subtitle:
				'Learn through bite-sized video & audio lessons, async Course Spaces, and built-in Python, SQLite & C++ code playgrounds.',
			image: '/onboarding_2.jpg'
		},
		{
			badge: 'Nu Chat & Nu Owl AI',
			title: 'Coursemate Messaging & In-Lesson AI Study Companion',
			subtitle:
				'Collaborate in course channels or ask the docked Nu Owl AI sidebar to break down tough formulas right beside your lesson.',
			image: '/nu chat 3.png'
		},
		{
			badge: 'Study Network & Duo Streaks',
			title: 'Pair Up for Accountability & Quickfire Quiz Duels',
			subtitle:
				'Match with coursemates who share your academic targets, keep a joint Duo Streak alive, and wager Nu-Coins in 15-question duels.',
			image: '/onboarding_3.jpg'
		},
		{
			badge: 'Nu Age 2.0 Highlights',
			title: 'Everything You Need for Daily Academic Momentum',
			subtitle:
				'5 reading & AMOLED theme modes, monitored cohort assessments, shareable milestone cards, and instant sync across Web & Mobile.',
			image: '/study_hub_transparent.png'
		},
		{
			badge: 'Personalize Workspace',
			title: 'Set your study goal',
			subtitle: 'Choose how much time you want to spend learning each day.',
			image: null
		}
	];

	function toggleTopic(topic: string) {
		if (selectedTopics.includes(topic)) {
			selectedTopics = selectedTopics.filter((t) => t !== topic);
		} else {
			selectedTopics = [...selectedTopics, topic];
		}
	}

	async function completeOnboarding() {
		localStorage.setItem('app_onboarding_shown_v1', 'true');
		localStorage.setItem('has_seen_onboarding', 'true');
		localStorage.setItem('study_goal_minutes', String(goalMinutes));
		localStorage.setItem('study_focus', JSON.stringify(selectedTopics));

		const target = authSession.accessToken ? '/dashboard' : '/login';
		await goto(target);
	}
</script>

<svelte:head>
	<title>Welcome to Nu Age — Interactive Setup</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-[var(--nu-surface)] px-4 py-4 sm:px-6">
	<!-- Top bar matching onboarding.py: top-left icon.png + Skip Tour -->
	<header class="mx-auto flex w-full max-w-3xl items-center justify-between">
		<div class="flex items-center gap-2.5">
			<img src="/icon.png" alt="Nu Age" width="32" height="32" class="h-8 w-8 rounded-xl" />
			<span class="nu-heading text-[16px] font-extrabold">Nu Age</span>
		</div>

		<div class="flex items-center gap-2">
			<ThemeSwitcherButton compact={true} />
			<button
				type="button"
				data-testid="onboarding-skip"
				onclick={completeOnboarding}
				class="nu-tactile rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
			>
				Skip Tour
			</button>
		</div>
	</header>

	<main class="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-6">
		<div class="nu-card nu-fade-up space-y-5 p-6 sm:p-8">
			<!-- Progress indicator -->
			<div class="flex items-center gap-1.5">
				{#each slides as _, idx}
					<button
						type="button"
						aria-label="Go to slide {idx + 1}"
						onclick={() => (currentSlide = idx)}
						class="h-1.5 flex-1 rounded-full transition-all"
						style="background: {idx <= currentSlide
							? 'var(--nu-primary)'
							: 'var(--nu-surface-container-highest)'};"
					></button>
				{/each}
			</div>

			{#if currentSlide < 5}
				{@const slide = slides[currentSlide]}
				<div class="space-y-4">
					<span
						class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
						style="background: color-mix(in srgb, var(--nu-primary) 13%, transparent); color: var(--nu-primary);"
					>
						{#if currentSlide === 0}
							<Layers size={13} />
						{:else if currentSlide === 1}
							<GraduationCap size={13} />
						{:else if currentSlide === 2}
							<MessageSquare size={13} />
						{:else if currentSlide === 3}
							<Flame size={13} />
						{:else}
							<Sparkles size={13} />
						{/if}
						{slide.badge}
					</span>

					{#if slide.image}
						<div
							class="flex h-52 w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] sm:h-60"
						>
							<img src={slide.image} alt={slide.title} class="h-full w-full object-cover" />
						</div>
					{/if}

					<div class="space-y-1.5">
						<h1 class="nu-heading text-[21px] leading-snug font-extrabold sm:text-[24px]">
							{slide.title}
						</h1>
						<p class="text-[13.5px] leading-relaxed text-[var(--nu-muted)]">
							{slide.subtitle}
						</p>
					</div>
				</div>
			{:else}
				<!-- Slide 6: Interactive Goal Customizer (15m / 30m / 60m & Focus Topics) -->
				<div class="space-y-4">
					<span
						class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
						style="background: color-mix(in srgb, var(--nu-primary) 13%, transparent); color: var(--nu-primary);"
					>
						<Target size={13} />
						Daily Study Goal
					</span>

					<div class="space-y-1">
						<h1 class="nu-heading text-[22px] font-extrabold">Set your study goal</h1>
						<p class="text-[13px] text-[var(--nu-muted)]">
							Choose how much time you want to spend learning each day.
						</p>
					</div>

					<div class="space-y-2">
						<span class="block text-[12px] font-bold">Daily study time</span>
						<div class="grid grid-cols-3 gap-2.5">
							{#each [{ m: 15, label: '15 mins', tag: 'Casual' }, { m: 30, label: '30 mins', tag: 'Consistent' }, { m: 60, label: '60 mins', tag: 'Exam Mode' }] as opt}
								{@const active = goalMinutes === opt.m}
								<button
									type="button"
									data-testid="goal-{opt.m}"
									onclick={() => (goalMinutes = opt.m as 15 | 30 | 60)}
									class="nu-tactile rounded-xl border p-3 text-center"
									style="border-color: {active
										? 'var(--nu-primary)'
										: 'var(--nu-outline)'}; background: {active
										? 'color-mix(in srgb, var(--nu-primary) 12%, transparent)'
										: 'transparent'};"
								>
									<div class="nu-heading text-[16px] font-extrabold">{opt.label}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">{opt.tag}</div>
								</button>
							{/each}
						</div>
					</div>

					<div class="space-y-2">
						<span class="block text-[12px] font-bold">What are you studying?</span>
						<div class="flex flex-wrap gap-2">
							{#each focusTopics as topic}
								{@const picked = selectedTopics.includes(topic)}
								<button
									type="button"
									onclick={() => toggleTopic(topic)}
									class="nu-tactile inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold"
									style="border-color: {picked
										? 'var(--nu-primary)'
										: 'var(--nu-outline)'}; background: {picked
										? 'color-mix(in srgb, var(--nu-primary) 12%, transparent)'
										: 'transparent'}; color: {picked
										? 'var(--nu-primary)'
										: 'var(--nu-on-surface)'};"
								>
									{#if picked}
										<CheckCircle2 size={13} />
									{/if}
									<span>{topic}</span>
								</button>
							{/each}
						</div>
					</div>
				</div>
			{/if}

			<!-- Navigation Controls -->
			<div class="flex items-center justify-between gap-3 pt-2">
				{#if currentSlide > 0}
					<button
						type="button"
						onclick={() => (currentSlide -= 1)}
						class="nu-btn-outline nu-tactile px-4"
					>
						<ArrowLeft size={16} />
						<span>Back</span>
					</button>
				{:else}
					<div></div>
				{/if}

				{#if currentSlide < 5}
					<button
						type="button"
						data-testid="onboarding-next"
						onclick={() => (currentSlide += 1)}
						class="nu-btn-primary nu-tactile px-6"
					>
						<span>Continue</span>
						<ArrowRight size={16} />
					</button>
				{:else}
					<button
						type="button"
						data-testid="onboarding-finish"
						onclick={completeOnboarding}
						class="nu-btn-primary nu-tactile px-6"
					>
						<span>Launch Study Hub</span>
						<ArrowRight size={16} />
					</button>
				{/if}
			</div>
		</div>
	</main>
</div>
