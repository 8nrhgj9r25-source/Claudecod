// Rinde — pushed screens by name.
import { RecipeScreen, CookScreen, CollectionScreen } from './recipe.js';
import { ProductScreen } from './product.js';
import { PurchaseScreen, PurchaseEditScreen, TicketScreen } from './purchase.js';
import { ShoppingScreen, PantryReviewScreen } from './shopping.js';
import { SettingsScreen, NoticesScreen, CreditsScreen, AboutScreen, CompanionScreen, AccountScreen, PlansScreen } from './settings.js';
import { SpaceScreen, ChallengeScreen } from './retos.js';
import { AhorroScreen } from './ahorro.js';
import { CookTodayScreen } from './hoy.js';
import { PantryItemScreen } from './despensa.js';
import { CompareScreen } from './tracce.js';
export const SCREENS = {
  recipe: RecipeScreen, cook: CookScreen, collection: CollectionScreen, product: ProductScreen,
  purchase: PurchaseScreen, 'purchase-edit': PurchaseEditScreen, ticket: TicketScreen,
  shopping: ShoppingScreen, 'pantry-review': PantryReviewScreen,
  settings: SettingsScreen, notices: NoticesScreen, credits: CreditsScreen, about: AboutScreen,
  space: SpaceScreen, challenge: ChallengeScreen, ahorro: AhorroScreen,
  companion: CompanionScreen, account: AccountScreen, plans: PlansScreen, 'cook-today': CookTodayScreen, 'pantry-item': PantryItemScreen, comparar: CompareScreen,
};
