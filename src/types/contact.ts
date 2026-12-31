export interface SocialProfile {
  net: string; // síť: Instagram, TikTok…
  value: string; // profil nebo odkaz
}

export interface ContactFormData {
  name: string;
  company: string; // značka / firma (nepovinné)
  email: string;
  phone: string;
  budget: string;
  budgetOther: string; // vlastní rozpočet (když je vybráno „Napsat vlastní“)
  socials: SocialProfile[]; // sociální sítě (nepovinné, může jich být víc)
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
