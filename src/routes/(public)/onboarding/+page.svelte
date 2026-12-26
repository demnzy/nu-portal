<script lang="ts">
	import { fly } from 'svelte/transition';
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
		CheckCircle2,
		Trophy,
		Users,
		BookOpen,
		Palette,
		Coins,
		Swords,
		Bell,
		FolderUp,
		History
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
			title: 'Notes to Decks & Quizzes',
			desc: 'Turn lecture notes and PDFs into active-recall flashcards and timed mock exams in seconds.',
			bullets: ['Active Recall Decks', 'Practice Quizzes', 'Timed CBT Exams', '1-Tap Dashboard Launch'],
			image: '/onboarding_1.jpg',
			accent: '#16A34A',
			btnText: 'Explore Courses'
		},
		{
			stepLabel: 'Courses & Spaces',
			routeKey: '/courses',
			title: 'Course Tracks & Spaces',
			desc: 'Structured syllabus roadmaps with interactive drills, flashcards, and cohort study spaces.',
			bullets: ['Tracked Modules', 'Course Spaces', 'Interactive Drills', 'Verified Certificates'],
			image: '/onboarding_2.jpg',
			accent: '#2563EB',
			btnText: 'Discover Nu Chat'
		},
		{
			stepLabel: 'Nu Chat & AI',
			routeKey: '/nu-chat',
			title: 'Peer Chat & Nu Owl AI',
			desc: 'Study in course channels and get 24/7 instant homework explanations from Nu Owl AI.',
			bullets: ['Classmate Channels', '24/7 AI Homework Tutor', 'Encrypted Messaging', 'Notes & Code Sharing'],
			image: '/onboarding_3.jpg',
			accent: '#4F46E5',
			btnText: 'Meet Study Duos'
		},
		{
			stepLabel: 'Study Duos',
			routeKey: '/self-study',
			title: 'Accountability & Duo Streaks',
			desc: 'Pair up with coursemates, track dual daily study minutes, and challenge each other in head-to-head CBT duels.',
			bullets: ['Duo Study Streaks', 'Dual Daily Goal Meters', 'Peer CBT & Quiz Duels', 'Shared Study Packs'],
			image: null,
			visualType: 'duo',
			accent: '#D97706',
			btnText: "See What's New"
		},
		{
			stepLabel: "What's New",
			routeKey: '/dashboard',
			title: "What's New in Nu Age",
			desc: 'Fresh tools to help you stay consistent, study with friends, and learn at your own pace.',
			bullets: ['Duo Streaks & Duels', 'Course Spaces & Vaults', 'Custom Themes & Fonts', 'Coins & Leaderboards'],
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
	<title>Welcome — Nu Age</title>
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
					{#if currentSlide < 5}
						<!-- Slides 1–5: 2-Column MacBook Frame (Left) + Scannable Highlights & CTAs (Right) -->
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
									{:else if slide.visualType === 'duo'}
										<!-- 1:1 faithful mockup of study_partner_cockpit.py (Duo Cockpit in Self-Study Hub) -->
										<div class="flex h-full w-full flex-col justify-between gap-2 p-3 text-left">
											<!-- Partner Switcher Row -->
											<div class="flex items-center gap-1.5 overflow-hidden">
												<span class="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold text-[var(--nu-muted)]">
													<Users size={11} class="text-[var(--nu-primary)]" /> Duos (2):
												</span>
												<span class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--nu-primary)] px-2 py-0.5 text-[9px] font-extrabold text-white">
													<span class="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white/25 text-[7.5px]">A</span>
													🔥 @amina_y <span class="opacity-75">12d</span>
												</span>
												<span class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-0.5 text-[9px] font-semibold text-[var(--nu-muted)]">
													<span class="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--nu-primary)]/15 text-[7.5px] font-bold text-[var(--nu-primary)]">D</span>
													🔥 @david_e <span>5d</span>
												</span>
											</div>

											<!-- Main Active Duo Cockpit Card -->
											<div class="flex flex-1 flex-col justify-between gap-2 rounded-2xl border border-[var(--nu-primary)]/25 bg-[var(--nu-surface)] p-2.5 shadow-xs">
												<!-- Header Row: Partner Profile + Gradient Duo Streak Pill -->
												<div class="flex items-center justify-between gap-2">
													<div class="flex min-w-0 items-center gap-2">
														<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/15 text-[10.5px] font-black text-[var(--nu-primary)]">
															AY
														</span>
														<div class="min-w-0">
															<div class="truncate text-[11px] font-extrabold leading-tight">Amina Yusuf (@amina_y)</div>
															<div class="flex items-center gap-1 text-[8.5px] text-[var(--nu-muted)]">
																<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
																Studied today
															</div>
														</div>
													</div>
													<span
														class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[9.5px] font-extrabold text-white shadow-xs"
														style="background: linear-gradient(135deg, #D97706, #EA580C);"
													>
														<Flame size={11} /> 12d Duo Streak
													</span>
												</div>

												<!-- Action Pills Row: Nudge · Duel · Share Pack -->
												<div class="flex flex-wrap items-center gap-1.5">
													<span class="inline-flex items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2 py-1 text-[8.5px] font-bold text-[var(--nu-primary)]">
														<Bell size={10} /> Nudge
													</span>
													<span class="inline-flex items-center gap-1 rounded-lg bg-[var(--nu-primary)] px-2.5 py-1 text-[8.5px] font-bold text-white">
														<Swords size={10} /> Duel
													</span>
													<span class="inline-flex items-center gap-1 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2 py-1 text-[8.5px] font-bold">
														<FolderUp size={10} class="text-[var(--nu-primary)]" /> Share Pack
													</span>
												</div>

												<!-- Dual Daily Study Progress Meters (You vs Partner) -->
												<div class="space-y-1.5 rounded-xl bg-[var(--nu-card)] px-2.5 py-2">
													<div class="space-y-0.5">
														<div class="flex items-center justify-between text-[8.5px]">
															<span class="inline-flex items-center gap-1 font-bold">
																<CheckCircle2 size={10} class="text-emerald-500" /> You
															</span>
															<span class="font-semibold text-[var(--nu-muted)]">45 / 45 mins</span>
														</div>
														<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-primary)]/15">
															<div class="h-full w-full rounded-full bg-[var(--nu-primary)]"></div>
														</div>
													</div>
													<div class="space-y-0.5">
														<div class="flex items-center justify-between text-[8.5px]">
															<span class="inline-flex items-center gap-1 font-bold">
																<CheckCircle2 size={10} class="text-emerald-500" /> Amina (@amina_y)
															</span>
															<span class="font-semibold text-[var(--nu-muted)]">38 / 45 mins</span>
														</div>
														<div class="h-1.5 w-full overflow-hidden rounded-full bg-teal-500/15">
															<div class="h-full w-[84%] rounded-full bg-teal-500"></div>
														</div>
													</div>
												</div>

												<!-- Streak Qualification Status Banner -->
												<div class="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2 py-1 text-[8.5px] font-bold text-emerald-500">
													<CheckCircle2 size={11} class="shrink-0" />
													<span class="truncate">Both qualified today — 12d Duo Streak secured!</span>
												</div>

												<!-- Milestone & Quick Nav Toolbar -->
												<div class="flex flex-wrap items-center justify-between gap-1 text-[8px] font-bold">
													<span class="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-amber-500">
														<Sparkles size={9} /> Next: 14d (+250 🪙)
													</span>
													<div class="flex items-center gap-1.5 text-[var(--nu-muted)]">
														<span class="inline-flex items-center gap-0.5 text-amber-500"><Coins size={9} /> Objectives</span>
														<span class="inline-flex items-center gap-0.5 text-[var(--nu-primary)]"><Trophy size={9} /> Ranks</span>
														<span class="inline-flex items-center gap-0.5 text-sky-500"><History size={9} /> History</span>
													</div>
												</div>
											</div>
										</div>
									{:else}
										<!-- 1:1 port of _build_whats_new_view() from NU-Front/src/components/onboarding_overlay.py:1191 -->
										<div class="flex h-full w-full flex-col justify-between gap-2 p-3 text-left">
											<div>
												<div class="flex items-center justify-between">
													<div class="flex items-center gap-1.5">
														<Sparkles size={14} class="text-teal-500" />
														<span class="text-[13px] font-extrabold">Nu Age 2.0 Highlights</span>
													</div>
													<span class="rounded-md bg-teal-500/15 px-2 py-0.5 text-[8.5px] font-extrabold text-teal-500">Latest</span>
												</div>
												<p class="mt-0.5 text-[9px] text-[var(--nu-muted)]">
													Everything you need for study routines and exam preparation.
												</p>
											</div>
											<div class="grid grid-cols-2 gap-1.5">
												{#each [
													{ icon: Flame, title: 'Duo Streaks', desc: 'Study habits with a partner', cls: 'bg-amber-500/15 text-amber-500' },
													{ icon: BookOpen, title: 'Course Spaces', desc: 'Lecture notes & live classes', cls: 'bg-blue-500/15 text-blue-500' },
													{ icon: Palette, title: 'Themes & Fonts', desc: 'Custom colors & clean text', cls: 'bg-purple-500/15 text-purple-500' },
													{ icon: Trophy, title: 'Leaderboards', desc: 'Weekly rank among peers', cls: 'bg-orange-500/15 text-orange-500' },
													{ icon: Coins, title: 'Nu-Coins', desc: 'Earn rewards from quizzes', cls: 'bg-amber-500/15 text-amber-400' },
													{ icon: Sparkles, title: 'In-Chat AI', desc: 'Nu Owl answers in channels', cls: 'bg-emerald-500/15 text-emerald-500' }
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
									{:else if currentSlide === 3}
										<Flame size={13} />
									{:else}
										<Sparkles size={13} />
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
