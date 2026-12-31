export interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  budget: string;
  budgetOther: string; // vlastní rozpočet (když je vybráno „Napsat vlastní“)
  socialNet: string; // síť: Instagram, TikTok…
  social: string; // profil nebo odkaz (nepovinné)
  services: string[]; // zkratky služeb z src/data/services.ts
  serviceOther: string; // vlastní popis služby (když je vybráno „Jiné“)
  message: string;
  consent: boolean; // potvrzení zásad zpracování osobních údajů
  _honeypot?: string;
}

export interface ContactFormState {
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  errorMessage: string | null;
}

export interface ApiResponse {
  success: boolean;
  message: string;
}
