// Nombres de países en español (Natural Earth, dominio público), por código ISO de dos letras.
import names from '../../geo/countries.json';

const worldNames = names as Record<string, string>;
export default worldNames;
