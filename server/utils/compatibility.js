// Returns a 0-100 score + the things two people have in common.
const scales = {
  smoking: ['never', 'occasionally', 'regularly'],
  drinking: ['never', 'occasionally', 'regularly'],
  sleep: ['9 PM', '10 PM', '11 PM', '12 AM', '1 AM', '2 AM or later'],
  cleanliness: ['relaxed', 'moderate', 'very clean'],
  guests: ['rarely', 'sometimes', 'often'],
  cooking: ['never', 'sometimes', 'daily'],
};
const weights = { smoking: 15, drinking: 8, sleep: 15, cleanliness: 15, guests: 7, cooking: 3 };
const labels = {
  smoking: 'Smoking', drinking: 'Drinking', sleep: 'Sleeps at',
  cleanliness: 'Cleanliness', guests: 'Guests', cooking: 'Cooking',
};

function foodScore(a, b) {
  if (a === b) return 1;
  if (![a, b].includes('non-veg')) return 0.7;
  return [a, b].includes('eggetarian') ? 0.6 : 0.2;
}
function petScore(a, b) {
  const no = 'no pets, not ok with pets', has = 'have pets';
  if ((a === no && b === has) || (b === no && a === has)) return 0;
  return 1;
}
function budgetScore(a, b) {
  const gap = Math.max(a.budgetMin, b.budgetMin) - Math.min(a.budgetMax, b.budgetMax);
  return gap <= 0 ? 1 : Math.max(0, 1 - gap / 10000);
}

module.exports = function compatibility(a, b) {
  let score = 0;
  const common = [];
  for (const [k, scale] of Object.entries(scales)) {
    const diff = Math.abs(scale.indexOf(a[k]) - scale.indexOf(b[k]));
    score += weights[k] * ((k === 'sleep' ? [1, 0.75, 0.4, 0.15] : [1, 0.5, 0])[diff] ?? 0);
    if (diff === 0) common.push(`${labels[k]}: ${a[k]}`);
  }
  score += 12 * foodScore(a.food, b.food);
  if (a.food === b.food) common.push(`Food: ${a.food}`);
  score += 10 * petScore(a.pets, b.pets);
  const budget = budgetScore(a, b);
  score += 15 * budget;
  if (budget === 1) common.push('Budget overlaps');
  return { score: Math.round(score), common };
};
