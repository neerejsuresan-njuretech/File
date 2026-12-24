// True City settings you can change when you host the game yourself.
export const CONFIG = {
  // Google Maps Embed API key. With a key Street View opens inside the in-game phone.
  // Without one, the game links out to the official Google Street View page for the same coordinates.
  googleMapsKey: '',
  // Mapillary client access token (free, from mapillary.com/dashboard/developers). With it, Real view shows real street
  // photos inside the game at the player's own coordinates. Use a client token only, never a client secret: visitors can read this file.
  mapillaryToken: '',
  // Photos from Wikimedia Commons need no key: the Real streets app lists openly licensed photos taken near the player.
  // Live weather. Open-Meteo is free for non-commercial use; if the game starts to earn money, take one of their plans.
  openMeteo: 'https://api.open-meteo.com/v1/forecast',
  startTown: 'Alappuzha',
};
