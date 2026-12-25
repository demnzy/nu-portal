/**
 * 1:1 port of NU-Front/src/utils/quotes.py (Curated Quotes, Multilingual Greetings & Study Tips)
 */
export const QUOTES: string[] = [
	'The beautiful thing about learning is that no one can take it away from you. — B.B. King',
	'Education is the most powerful weapon which you can use to change the world. — Nelson Mandela',
	'Live as if you were to die tomorrow. Learn as if you were to live forever. — Mahatma Gandhi',
	'An investment in knowledge pays the best interest. — Benjamin Franklin',
	'Learning never exhausts the mind. — Leonardo da Vinci',
	"Develop a passion for learning. If you do, you will never cease to grow. — Anthony J. D'Angelo",
	'Education is not the filling of a pail, but the lighting of a fire. — W.B. Yeats',
	'A person who never made a mistake never tried anything new. — Albert Einstein',
	'Education is the passport to the future, for tomorrow belongs to those who prepare for it today. — Malcolm X',
	'Knowledge is power. Information is liberating. Education is the premise of progress. — Kofi Annan',
	'The expert in anything was once a beginner. — Helen Hayes',
	'Curiosity is the wick in the candle of learning. — William Arthur Ward',
	'Tell me and I forget. Teach me and I remember. Involve me and I learn. — Benjamin Franklin',
	'The mind is not a vessel to be filled, but a fire to be kindled. — Plutarch',
	'Formal education will make you a living; self-education will make you a fortune. — Jim Rohn',
	'Success is not final, failure is not fatal: it is the courage to continue that counts. — Winston Churchill',
	'The future belongs to those who learn more skills and combine them in creative ways. — Robert Greene'
];

const PREFIXES = [
	'Hello',
	'Welcome back',
	'Great to see you',
	'Ready to learn',
	'Good to have you back',
	"Let's get started",
	'Hey there',
	'Welcome'
];

const LANGS = [
	'Kedu',
	'Bawo ni',
	'Sannu',
	'Jambo',
	'Habari',
	'Sawubona',
	'Hola',
	'Bonjour',
	'Ciao',
	'Konnichiwa',
	'Namaste',
	'Salaam'
];

export const GREETINGS: string[] = [
	...PREFIXES.map((p) => `${p},`),
	...LANGS.flatMap((l) => [`${l}! Welcome back,`, `${l}! Ready to learn,`])
];

export const TIPS: string[] = [
	'Tip: Stay consistent! Learning a little bit every day is better than cramming.',
	'Pro Tip: Use the Self-Study Hub to turn PDF handouts into smart flashcards and CBT drills.',
	'Try setting a daily learning goal to keep your streak alive!',
	'Engage in course chats to connect with your coursemates and instructors.',
	'Need zero-data study? Install the Nu Age Android or Windows app for full offline course downloads!',
	'Check out the Activity chart to visualize your weekly study momentum.',
	'Pro Tip: Pair up with a Duo Study Partner to maintain a shared accountability streak.',
	"Use 'Continue Learning' on your dashboard to jump right back into your active module."
];

export function getRandomQuote(): string {
	return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}

export function getRandomGreeting(): string {
	return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
}

export function getRandomTip(): string {
	return TIPS[Math.floor(Math.random() * TIPS.length)];
}
