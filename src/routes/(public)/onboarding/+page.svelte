<script lang="ts">
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import {
		Layers,
		GraduationCap,
		MessageSquare,
		Flame,
		Zap,
		Target,
		ArrowLeft,
		ArrowRight,
		CheckCircle2,
		Trophy,
		BookOpen,
		Palette,
		Coins
	} from '@lucide/svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { resetRequest } from '$lib/api/auth';

	// 1:1 port of ONBOARDING_SCREENS & 2-column MacBook Presentation Deck from NU-Front/src/components/onboarding_overlay.py
	let currentSlide = $state(0);
	let slideDir = $state<1 | -1>(1);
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
			routeKey: '/self-study',
			title: 'Turn Notes into Study Prep',
			desc: 'Upload your lecture slides or PDFs to generate flashcards, practice quizzes, and timed mock exams.',
			bullets: ['Flashcard Decks', 'Practice Quizzes', 'Timed CBT Exams', 'AI Tutor & Videos'],
			image: '/onboarding_1.jpg',
			accent: '#16A34A',
			btnText: 'Explore Courses'
		},
		{
			stepLabel: 'Courses & Spaces',
			routeKey: '/courses',
			title: 'Courses & Study Spaces',
			desc: 'Follow lessons module by module, listen with audio narration, and revise with your class.',
			bullets: ['Step-by-Step Modules', 'Audio Narration', 'Class Study Spaces', 'Course Certificates'],
			image: '/onboarding_2.jpg',
			accent: '#2563EB',
			btnText: 'Explore Nu Chat'
		},
		{
			stepLabel: 'Nu Chat',
			routeKey: '/nu-chat',
			title: 'Study Chat & Nuru',
			desc: 'Message coursemates in group channels or ask Nuru when you get stuck on a tough question.',
			bullets: ['Course Group Chats', 'Direct Messages', 'Ask Nuru Anytime', 'Polls & File Sharing'],
			image: '/onboarding_3.jpg',
			accent: '#4F46E5',
			btnText: 'See More Tools'
		},
		{
			stepLabel: 'More in Nu Age',
			routeKey: '/dashboard',
			title: 'More Ways to Stay Consistent',
			desc: 'Customize how Nu Age looks, earn Nu Credits as you study, and see how you rank on campus.',
			bullets: ['Study Streaks & Duels', 'Course Study Spaces', 'Themes & Fonts', 'Nu Credits & Rankings'],
			image: null,
			visualType: 'whatsnew',
			accent: '#0D9488',
			btnText: 'Set Your Goal'
		},
		{
			stepLabel: 'Study Goals',
			routeKey: '/profile',
			title: 'Set Your Daily Goal',
			desc: 'Choose how much time you want to spend learning each day.',
			bullets: [],
			image: null,
			accent: '#15803D',
			btnText: 'Open Nu Age'
		}
	];

	function goSlide(nextIdx: number) {
		if (nextIdx < 0 || nextIdx >= slides.length) return;
		slideDir = nextIdx >= currentSlide ? 1 : -1;
		currentSlide = nextIdx;
	}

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

	let slide = $derived(slides[currentSlide]);
</script>

<svelte:head>
	<title>Welcome | Nu Age</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-[var(--nu-surface)] px-4 py-4 sm:px-6">
	<!-- Top Bar: Logo top-left + Step badge & Skip top-right (1:1 with onboarding_overlay.py) -->
	<header class="mx-auto flex w-full max-w-[920px] items-center justify-between">
		<div class="flex items-center gap-2">
			<img src="/icon.png" alt="Nu Age" width="30" height="30" class="h-7.5 w-7.5 rounded-lg" />
			<span class="nu-heading text-[17px] font-extrabold text-[var(--nu-primary)]">Nu Age</span>
		</div>
		<div class="flex items-center gap-3">
			<span class="hidden rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--nu-muted)] sm:inline-block">
				Step {currentSlide + 1} of {slides.length}
			</span>
			<button
				type="button"
				data-testid="onboarding-skip"
				onclick={completeOnboarding}
				class="nu-tactile rounded-lg px-2.5 py-1 text-[12.5px] font-semibold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
			>
				Skip Tour
			</button>
		</div>
	</header>

	<!-- Adaptive Presentation Deck: 2-column MacBook Deck on Desktop (>= 880px), Vertical Card on Mobile -->
	<main class="mx-auto flex w-full max-w-[920px] flex-1 flex-col justify-center py-5">
		<div class="nu-card overflow-hidden p-5 sm:p-7">
			<!-- Segmented Top Progress -->
			<div class="mb-5 flex items-center gap-1.5">
				{#each slides as s, idx}
					<button
						type="button"
						aria-label="Slide {idx + 1}"
						onclick={() => goSlide(idx)}
						class="h-1.5 flex-1 rounded-full transition-all duration-300"
						style="background: {idx <= currentSlide
							? slide.accent
							: 'var(--nu-surface-container-highest)'};"
					></button>
				{/each}
			</div>

			{#key currentSlide}
				<div in:fly={{ x: slideDir * 36, duration: 240 }}>
					{#if currentSlide < slides.length - 1}
						<!-- Slides 1–4: 2-Column MacBook Frame (Left) + Scannable Highlights & CTAs (Right) -->
						<div class="grid items-center gap-6 md:grid-cols-[1.15fr_1fr]">
							<!-- MacBook App Window Frame -->
							<div class="overflow-hidden rounded-2xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] shadow-lg">
								<!-- Window Chrome -->
								<div class="flex items-center justify-between border-b border-[var(--nu-outline)] bg-[var(--nu-surface-container)] px-3 py-2">
									<div class="flex items-center gap-1.5">
										<span class="h-2.5 w-2.5 rounded-full bg-red-400/90"></span>
										<span class="h-2.5 w-2.5 rounded-full bg-amber-400/90"></span>
										<span class="h-2.5 w-2.5 rounded-full bg-emerald-400/90"></span>
									</div>
									<span class="rounded-md bg-[var(--nu-card)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--nu-muted)]">
										learn.nu-age.com.ng{slide.routeKey}
									</span>
									<span class="w-8"></span>
								</div>

								<!-- Preview Content -->
								<div class="flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[var(--nu-card)] {slide.image ? 'p-0' : 'p-2'}">
									{#if slide.image}
										<img
											src={slide.image}
											alt={slide.title}
											class="h-full w-full object-cover object-center"
										/>
									{:else}
										<!-- 1:1 port of _build_whats_new_view() from NU-Front/src/components/onboarding_overlay.py:1191 -->
										<div class="flex h-full w-full flex-col justify-between gap-2 p-3 text-left">
											<div>
												<div class="flex items-center justify-between">
													<div class="flex items-center gap-1.5">
														<Zap size={14} class="text-teal-500" />
														<span class="text-[13px] font-extrabold">Built for Daily Study</span>
													</div>
													<span class="rounded-md bg-teal-500/15 px-2 py-0.5 text-[8.5px] font-extrabold text-teal-500">Nu Age</span>
												</div>
												<p class="mt-0.5 text-[9px] text-[var(--nu-muted)]">
													Small habits that add up before exam week.
												</p>
											</div>
											<div class="grid grid-cols-2 gap-1.5">
												{#each [
													{ icon: Flame, title: 'Duo Streaks', desc: 'Keep each other consistent', cls: 'bg-amber-500/15 text-amber-500' },
													{ icon: BookOpen, title: 'Course Spaces', desc: 'Notes, drills & live classes', cls: 'bg-blue-500/15 text-blue-500' },
													{ icon: Palette, title: 'Themes & Fonts', desc: 'Pick your reading style', cls: 'bg-purple-500/15 text-purple-500' },
													{ icon: Trophy, title: 'Leaderboards', desc: 'Weekly campus rankings', cls: 'bg-orange-500/15 text-orange-500' },
													{ icon: Coins, title: 'Nu Credits', desc: 'Earn credits as you learn', cls: 'bg-emerald-500/15 text-emerald-500' },
													{ icon: Zap, title: 'Nuru in Chat', desc: 'Quick help in any channel', cls: 'bg-emerald-500/15 text-emerald-500' }
												] as feat}
													{@const FIcon = feat.icon}
													<div class="flex items-center gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-1.5">
														<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg {feat.cls}">
															<FIcon size={12} />
														</span>
														<div class="min-w-0">
															<div class="truncate text-[9.5px] font-extrabold">{feat.title}</div>
															<div class="truncate text-[8px] text-[var(--nu-muted)]">{feat.desc}</div>
														</div>
													</div>
												{/each}
											</div>
										</div>
									{/if}
								</div>
							</div>

							<!-- Right Column: Highlights & Copy -->
							<div class="space-y-4">
								<span
									class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold"
									style="background: color-mix(in srgb, {slide.accent} 14%, transparent); color: {slide.accent};"
								>
									{#if currentSlide === 0}
										<Layers size={13} />
									{:else if currentSlide === 1}
										<GraduationCap size={13} />
									{:else if currentSlide === 2}
										<MessageSquare size={13} />
									{:else}
										<Zap size={13} />
									{/if}
									{slide.stepLabel}
								</span>

								<div class="space-y-1.5">
									<h1 class="nu-heading text-[22px] font-black leading-tight sm:text-[25px]">
										{slide.title}
									</h1>
									<p class="text-[13.5px] leading-relaxed text-[var(--nu-muted)]">
										{slide.desc}
									</p>
								</div>

								<div class="grid grid-cols-2 gap-2">
									{#each slide.bullets as b}
										<div class="flex items-center gap-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-2 text-[11.5px] font-bold">
											<CheckCircle2 size={13} style="color: {slide.accent};" class="shrink-0" />
											<span class="truncate">{b}</span>
										</div>
									{/each}
								</div>

								<div class="flex items-center justify-between gap-2 pt-2">
									{#if currentSlide > 0}
										<button
											type="button"
											onclick={() => goSlide(currentSlide - 1)}
											class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px]"
										>
											<ArrowLeft size={14} /> Back
										</button>
									{:else}
										<div></div>
									{/if}

									<button
										type="button"
										onclick={() => goSlide(currentSlide + 1)}
										class="nu-tactile inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-[13px] font-extrabold text-white shadow-sm"
										style="background: {slide.accent};"
									>
										{slide.btnText} <ArrowRight size={14} />
									</button>
								</div>
							</div>
						</div>
					{:else}
						<!-- Slide 6: Interactive Study Goal Customizer -->
						<div class="mx-auto max-w-[540px] space-y-4">
							<div class="space-y-1 text-center">
								<span
									class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold"
									style="background: color-mix(in srgb, var(--nu-primary) 13%, transparent); color: var(--nu-primary);"
								>
									<Target size={13} /> Study Goals
								</span>
								<h1 class="nu-heading text-[22px] font-black">Set Your Daily Goal</h1>
								<p class="text-[13px] text-[var(--nu-muted)]">
									Choose how much time you want to spend learning each day.
								</p>
							</div>

							<div class="grid grid-cols-3 gap-2.5">
								{#each [
									{ mins: 15 as const, label: 'Casual', sub: '15 min / day' },
									{ mins: 30 as const, label: 'Steady', sub: '30 min / day' },
									{ mins: 60 as const, label: 'Intense', sub: '60 min / day' }
								] as opt}
									{@const active = goalMinutes === opt.mins}
									<button
										type="button"
										onclick={() => (goalMinutes = opt.mins)}
										class="nu-tactile flex flex-col items-center rounded-xl border-2 p-3.5 text-center transition-colors"
										style="border-color: {active ? 'var(--nu-primary)' : 'var(--nu-outline)'}; background: {active
											? 'color-mix(in srgb, var(--nu-primary) 12%, transparent)'
											: 'var(--nu-surface)'};"
									>
										<span class="text-[15px] font-extrabold">{opt.label}</span>
										<span class="text-[11.5px] text-[var(--nu-muted)]">{opt.sub}</span>
									</button>
								{/each}
							</div>

							<div class="space-y-2">
								<div class="text-[12px] font-bold text-[var(--nu-muted)]">Focus Topics</div>
								<div class="flex flex-wrap gap-1.5">
									{#each focusTopics as topic}
										{@const sel = selectedTopics.includes(topic)}
										<button
											type="button"
											onclick={() => toggleTopic(topic)}
											class="nu-tactile inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[12px] font-semibold"
											style="border-color: {sel ? 'var(--nu-primary)' : 'var(--nu-outline)'}; background: {sel
												? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
												: 'var(--nu-surface)'}; color: {sel ? 'var(--nu-primary)' : 'var(--nu-on-surface)'};"
										>
											{#if sel}<CheckCircle2 size={12} />{/if}
											{topic}
										</button>
									{/each}
								</div>
							</div>

							<div class="flex items-center justify-between gap-2 pt-2">
								<button
									type="button"
									onclick={() => goSlide(currentSlide - 1)}
									class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px]"
								>
									<ArrowLeft size={14} /> Back
								</button>
								<button
									type="button"
									onclick={completeOnboarding}
									class="nu-btn-primary nu-tactile h-10 px-6 text-[13px]"
								>
									Open Nu Age <ArrowRight size={14} />
								</button>
							</div>
						</div>
					{/if}
				</div>
			{/key}
		</div>
	</main>
</div>
