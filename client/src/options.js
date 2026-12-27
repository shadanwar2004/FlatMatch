export const options = {
  gender: ['male', 'female', 'other'],
  preferredGender: ['any', 'male', 'female', 'other'],
  smoking: ['never', 'occasionally', 'regularly'],
  drinking: ['never', 'occasionally', 'regularly'],
  food: ['veg', 'non-veg', 'eggetarian', 'vegan', 'jain'],
  sleep: ['9 PM', '10 PM', '11 PM', '12 AM', '1 AM', '2 AM or later'],
  cleanliness: ['relaxed', 'moderate', 'very clean'],
  guests: ['rarely', 'sometimes', 'often'],
  workMode: ['office', 'hybrid', 'wfh', 'student'],
  cooking: ['never', 'sometimes', 'daily'],
  pets: ['no pets, fine with pets', 'have pets', 'no pets, not ok with pets'],
};
export const labels = {
  gender: 'I am', preferredGender: 'Flatmate gender', smoking: '🚬 Smoking', drinking: '🍻 Drinking',
  food: '🍽️ Food', sleep: '😴 Sleeps at', cleanliness: '🧹 Cleanliness', guests: '🎉 Guests at home',
  workMode: '💼 Work', cooking: '🍳 Cooking', pets: '🐾 Pets',
};
export const situations = [
  ['have-flat', '🏠 I have a flat', 'I need someone to share it with.'],
  ['need-flat', '🔑 I need a flat', 'I’m looking to join an existing flat.'],
  ['find-together', '🤝 Let’s find a flat together', 'Neither of us has a flat yet.'],
];
export const situationShort = { 'have-flat': '🏠 Has a flat', 'need-flat': '🔑 Looking for a flat', 'find-together': '🤝 Wants to find a flat together' };
export const flatTypes = [['1bhk', '1 BHK'], ['2bhk', '2 BHK'], ['3bhk', '3 BHK'], ['4bhk-plus', '4 BHK or larger'], ['no-preference', 'No preference']];
export const furnishings = [['fully', 'Fully Furnished'], ['semi', 'Semi-Furnished'], ['unfurnished', 'Unfurnished'], ['no-preference', 'No preference']];
export const flatTypeLabel = Object.fromEntries(flatTypes);
export const furnishingLabel = Object.fromEntries(furnishings);

export const reportCategories = [
  ['sexual_harassment', 'Sexual harassment'],
  ['nude_images', 'Sent nude or sexual images'],
  ['abusive_language', 'Abusive or offensive language'],
  ['spam', 'Unnecessary or repeated messages'],
  ['fake_profile', 'Fake profile or scam'],
  ['other', 'Something else'],
];
