export const COSMIC_LOADING_PUNS: readonly string[] = [
  'Aligning your planets (Mercury is taking its time)...',
  'Asking the Moon for a quick vibe check...',
  'Polishing your crystal ball—almost crystal clear...',
  'Untangling retrogrades and cosmic traffic...',
  'Consulting Saturn’s calendar (it’s a tight schedule)...',
  'Reading between the star-lines...',
  'Charging your solar battery with good vibes...',
  'Checking if Jupiter is in a generous mood...',
  'Connecting to the Milky Way Wi-Fi...',
  'Translating starlight into plain English...',
  'Making sure Venus didn’t leave you on read...',
  'Dusting off your birth chart constellations...',
  'Asking Mars to chill for a second...',
  'Brewing a fresh pot of cosmic tea...',
  'Waiting for the stars to get their act together...',
  'Syncing your aura with the cosmos...',
];

export function getCosmicLoadingPun(seed = 0): string {
  const bucket = Math.floor(Date.now() / 5000);
  const index = Math.abs(Math.floor(seed) + bucket) % COSMIC_LOADING_PUNS.length;
  return COSMIC_LOADING_PUNS[index];
}
