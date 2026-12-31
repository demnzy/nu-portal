<script lang="ts">
	import { Play, RotateCcw, Terminal, Globe, CheckCircle2, XCircle } from '@lucide/svelte';
	import { runPythonInBrowser } from '$lib/utils/pyodide-runner';

	const LANG_OPTIONS = [
		{ id: 'python', label: 'Python 3', judge0: 71, starter: 'print("Hello from Nu Age Code Lab!")\n' },
		{ id: 'javascript', label: 'JavaScript', judge0: 63, starter: 'console.log("Hello from Nu Age!");\n' },
		{ id: 'html', label: 'HTML / CSS / JS', judge0: 0, starter: '<h2 style="font-family:sans-serif;color:#16a34a">Hello Nu Age!</h2>\n' },
		{ id: 'cpp', label: 'C++ (GCC)', judge0: 54, starter: '#include <iostream>\nint main(){ std::cout << "Hello Nu Age!\\n"; return 0; }\n' },
		{ id: 'c', label: 'C (GCC)', judge0: 50, starter: '#include <stdio.h>\nint main(){ printf("Hello Nu Age!\\n"); return 0; }\n' },
		{ id: 'java', label: 'Java', judge0: 62, starter: 'public class Main { public static void main(String[] args){ System.out.println("Hello Nu Age!"); } }\n' },
		{ id: 'go', label: 'Go', judge0: 60, starter: 'package main\nimport "fmt"\nfunc main(){ fmt.Println("Hello Nu Age!") }\n' }
	];

	let {
		initialLanguage = 'python',
		initialCode = '',
		expectedOutput = '',
		lockLanguage = false,
		onPassed,
		onAttempt
	}: {
		initialLanguage?: string;
		initialCode?: string;
		expectedOutput?: string;
		lockLanguage?: boolean;
		onPassed?: () => void;
		onAttempt?: () => void;
	} = $props();

	let lang = $state('python');
	let code = $state('');
	let stdinVal = $state('');
	let output = $state("Click 'Run Code' to execute in sandbox...");
	let plotImages = $state<string[]>([]);
	let running = $state(false);
	let passedState = $state<'idle' | 'pass' | 'fail'>('idle');
	let htmlPreviewDoc = $state('');

	$effect(() => {
		const norm = (initialLanguage || 'python').toLowerCase();
		const match = LANG_OPTIONS.find((l) => l.id === norm) ?? LANG_OPTIONS[0];
		lang = match.id;
		code = initialCode || match.starter;
		passedState = 'idle';
		htmlPreviewDoc = lang === 'html' ? code : '';
	});

	function resetCode() {
		const match = LANG_OPTIONS.find((l) => l.id === lang) ?? LANG_OPTIONS[0];
		code = initialCode || match.starter;
		output = "Click 'Run Code' to execute in sandbox...";
		passedState = 'idle';
	}

	async function runCode() {
		if (running) return;
		onAttempt?.();
		running = true;
		passedState = 'idle';
		plotImages = [];
		output = 'Running...';

		try {
			if (lang === 'html') {
				htmlPreviewDoc = code;
				output = 'Live HTML preview updated.';
				return;
			}

			if (lang === 'python') {
				const pyRes = await runPythonInBrowser(code, stdinVal, (status) => {
					output = status;
				});
				output = pyRes.output;
				plotImages = pyRes.images;
			} else if (lang === 'javascript') {
				const logs: string[] = [];
				const sandboxConsole = {
					log: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
					error: (...args: unknown[]) => logs.push('ERROR: ' + args.map((a) => String(a)).join(' '))
				};
				try {
					const fn = new Function('console', code);
					fn(sandboxConsole);
					output = logs.join('\n') || '(No stdout output)';
				} catch (err: any) {
					output = `Runtime Error: ${err?.message ?? err}`;
				}
			} else {
				// Server-side proxy for compiled languages (C/C++/Java/Go) — zero browser CORS issues
				const spec = LANG_OPTIONS.find((l) => l.id === lang) ?? LANG_OPTIONS[0];
				const res = await fetch('/api/code-exec', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						source_code: code,
						language_id: spec.judge0,
						stdin: stdinVal
					})
				});
				const data = await res.json().catch(() => ({}));
				if (res.ok) {
					output =
						data.stdout ||
						data.stderr ||
						data.compile_output ||
						data.message ||
						'(Program exited with no output)';
				} else {
					output = `Sandbox returned error: ${data.error || `HTTP ${res.status}`}. Try again in a moment.`;
				}
			}

			if (expectedOutput.trim()) {
				if (output.trim() === expectedOutput.trim()) {
					passedState = 'pass';
					onPassed?.();
				} else {
					passedState = 'fail';
				}
			}
		} catch (ex: any) {
			output = `Execution error: ${ex?.message ?? ex}`;
		} finally {
			running = false;
		}
	}
</script>

<div class="nu-card space-y-3 p-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<Terminal size={16} class="text-[var(--nu-primary)]" />
			<span class="text-[13.5px] font-bold">Interactive Code Lab</span>
		</div>

		<div class="flex items-center gap-2">
			<select
				bind:value={lang}
				disabled={lockLanguage}
				onchange={() => {
					if (!initialCode) resetCode();
				}}
				class="nu-input h-8 w-auto py-1 text-[12px]"
			>
				{#each LANG_OPTIONS as opt}
					<option value={opt.id}>{opt.label}</option>
				{/each}
			</select>

			<button
				type="button"
				onclick={resetCode}
				class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px]"
			>
				<RotateCcw size={13} /> Reset Code
			</button>

			<button
				type="button"
				disabled={running}
				onclick={runCode}
				class="nu-btn-primary nu-tactile h-8 px-3 text-[12px]"
			>
				<Play size={13} /> {running ? 'Running...' : 'Run Code'}
			</button>
		</div>
	</div>

	<textarea
		bind:value={code}
		rows="10"
		spellcheck="false"
		class="nu-input nu-mono w-full resize-y bg-black/85 p-3 text-[12.5px] leading-relaxed text-emerald-300"
	></textarea>

	{#if lang !== 'html'}
		<div class="space-y-1">
			<label for="code-stdin" class="block text-[11px] font-semibold text-[var(--nu-muted)]">
				Program Input (stdin)
			</label>
			<input
				id="code-stdin"
				type="text"
				bind:value={stdinVal}
				placeholder="Enter responses before clicking Run (e.g. Alice)..."
				class="nu-input nu-mono h-8.5 text-[12px]"
			/>
		</div>
	{/if}

	{#if lang === 'html' && htmlPreviewDoc}
		<div class="space-y-1">
			<div class="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--nu-muted)]">
				<Globe size={13} /> Preview in Browser
			</div>
			<iframe
				title="HTML Live Preview"
				srcdoc={htmlPreviewDoc}
				sandbox="allow-scripts"
				class="h-52 w-full rounded-xl border border-[var(--nu-outline)] bg-white"
			></iframe>
		</div>
	{:else}
		<div class="space-y-1">
			<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Execution Console Output:</div>
			<pre
				class="nu-mono max-h-44 overflow-auto rounded-xl border border-[var(--nu-outline)] bg-black/80 p-3 text-[12px] text-neutral-200">{output}</pre>
		</div>

		{#if plotImages.length > 0}
			<div class="space-y-2">
				<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Rendered Plot Output:</div>
				<div class="grid gap-2">
					{#each plotImages as imgSrc, i}
						<div class="overflow-hidden rounded-xl border border-[var(--nu-outline)] bg-white p-2">
							<img src={imgSrc} alt="Matplotlib figure {i + 1}" class="mx-auto max-h-80 object-contain" />
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/if}

	{#if passedState === 'pass'}
		<div class="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-[12px] font-semibold text-emerald-500">
			<CheckCircle2 size={15} />
			<span>All verification tests passed successfully! Challenge complete.</span>
		</div>
	{:else if passedState === 'fail'}
		<div class="flex items-center gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-500">
			<XCircle size={15} />
			<span>Some test cases failed. Inspect the console output and try again.</span>
		</div>
	{/if}
</div>
