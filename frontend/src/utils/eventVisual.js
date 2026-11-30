// Purely visual helper: picks a cover gradient + emoji for an event (we have no event photos).
// The choice is based on keywords in the title, otherwise on a hash of the title,
// so the same event always gets the same look.
const GRADIENTS = [
  'linear-gradient(135deg, #6d28d9 0%, #db2777 100%)', // violet -> pink
  'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)', // sky -> indigo
  'linear-gradient(135deg, #f97316 0%, #e11d48 100%)', // orange -> rose
  'linear-gradient(135deg, #059669 0%, #0891b2 100%)', // emerald -> cyan
  'linear-gradient(135deg, #7c3aed 0%, #2563eb 100%)', // purple -> blue
  'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)', // amber -> red
];

const THEMES = [
  { match: /music|festival|concert|dj|band|live|sunburn|gig/i, emoji: '🎵', gradient: GRADIENTS[0] },
  { match: /tech|code|coding|mern|developer|hack|startup|ai\b|summit|conference|talk|workshop/i, emoji: '💻', gradient: GRADIENTS[1] },
  { match: /comedy|stand-?up|laugh|improv/i, emoji: '🎤', gradient: GRADIENTS[2] },
  { match: /food|wine|cook|chef|brew|taste/i, emoji: '🍜', gradient: GRADIENTS[5] },
  { match: /sport|run|marathon|cricket|football|match|league/i, emoji: '🏆', gradient: GRADIENTS[3] },
  { match: /art|exhibit|gallery|paint|photo|design/i, emoji: '🎨', gradient: GRADIENTS[4] },
];

const hash = (text) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

export const getEventVisual = (event) => {
  const title = event?.title || '';
  const theme = THEMES.find((t) => t.match.test(title));
  if (theme) return { emoji: theme.emoji, gradient: theme.gradient };
  return { emoji: '🎟', gradient: GRADIENTS[hash(title) % GRADIENTS.length] };
};