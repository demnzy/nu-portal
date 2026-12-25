<script lang="ts">
	let { size = 18, className = '' }: { size?: number; className?: string } = $props();
</script>

<img
	src="/nu_coin.svg"
	alt="Nu Coin"
	width={size}
	height={size}
	class="inline-block shrink-0 select-none {className}"
/>
