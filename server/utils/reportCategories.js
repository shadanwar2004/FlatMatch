// severe = one report is enough to put the person at the top of the admin's list
const CATEGORIES = [
  { id: 'sexual_harassment', label: 'Sexual harassment', severe: true },
  { id: 'nude_images', label: 'Sent nude or sexual images', severe: true },
  { id: 'abusive_language', label: 'Abusive or offensive language', severe: false },
  { id: 'spam', label: 'Unnecessary or repeated messages', severe: false },
  { id: 'fake_profile', label: 'Fake profile or scam', severe: false },
  { id: 'other', label: 'Something else', severe: false },
];
const SEVERE = CATEGORIES.filter((c) => c.severe).map((c) => c.id);
const FREQUENT_REPORTS = 5; // this many different people reporting one person
module.exports = { CATEGORIES, SEVERE, FREQUENT_REPORTS };
