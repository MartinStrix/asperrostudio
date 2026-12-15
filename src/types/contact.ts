export interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  budget: string;
  services: string[]; // zkratky služeb z src/data/services.ts
  message: string;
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
