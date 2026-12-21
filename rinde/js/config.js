// Rinde — settings fixed when the app is built. Nothing secret ever goes here.
// TRACCE_ENDPOINT: public address of the person's price server (rinde-proxy). Empty in the repository;
// the iPhone build fills it from the RINDE_TRACCE_ENDPOINT environment variable (tools/build.mjs --app),
// so testers only type their access code and postal code. It can always be changed in Ajustes › Precios.
export const TRACCE_ENDPOINT = '';
