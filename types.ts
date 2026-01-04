export interface Ingredient {
  name: string;
  type: string;
}

export interface Macros {
  vegetables: number;
  fruit: number;
  protein: number;
  carbs: number;
}

export interface RecipeResult {
  recipeName?: string;
  title?: string;
  score: number;
  description?: string;
  analysis?: string;
  fix?: string;
  ingredients?: string[];
  instructions?: string[];
  pniNote?: string;
  childAdvice?: string;
  macros: Macros;
}

export interface InfusionResult {
  name: string;
  benefits: string;
}

export interface ShoppingCategory {
  name: string;
  items: string[];
}

export interface ShoppingList {
  categories: ShoppingCategory[];
}

export interface Theme {
  color: string;
  bg: string;
  border: string;
  text: string;
  icon: string;
  label: string;
}

export interface FoodGroup {
  label: string;
  items: string[];
}

// Added types required by ChatMessage component
export enum MessageRole {
  User = 'user',
  Model = 'model',
}

export interface Message {
  role: MessageRole;
  text: string;
  timestamp: number | string | Date;
  isError?: boolean;
}