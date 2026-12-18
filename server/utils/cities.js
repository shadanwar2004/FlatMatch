// "Bangalore" and "Bengaluru" are the same place, so they must match each other
const groups = [
  ['bengaluru', 'bangalore', 'bengaluru urban', 'bangalore urban', 'bengaluru rural'],
  ['mumbai', 'bombay', 'mumbai suburban', 'mumbai city'],
  ['delhi', 'new delhi', 'south delhi', 'north delhi', 'east delhi', 'west delhi', 'central delhi'],
  ['gurugram', 'gurgaon'], ['kolkata', 'calcutta'], ['chennai', 'madras'], ['pune', 'poona'],
  ['kochi', 'cochin'], ['thiruvananthapuram', 'trivandrum'], ['mysuru', 'mysore'],
  ['vadodara', 'baroda'], ['puducherry', 'pondicherry'],
];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const variants = (city) => {
  const k = String(city || '').trim().toLowerCase();
  return groups.find((g) => g.includes(k)) || [k];
};
exports.variants = variants;
exports.cityRegex = (city) => new RegExp('^(' + variants(city).map(esc).join('|') + ')$', 'i');
