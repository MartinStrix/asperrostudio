import { useState, useCallback, FormEvent } from 'react';
import type { ContactFormData, ContactFormState, ApiResponse } from '../types/contact';
import { getAttribution } from '../utils/attribution';

const initialFormData: ContactFormData = {
  name: '',
  company: '',
  email: '',
  phone: '',
  budget: '',
  budgetOther: '',
  socials: [{ net: 'Instagram', value: '' }],
  services: [],
  serviceOther: '',
  message: '',
  consent: false,
  _honeypot: '',
};

/** Hodnota v nabídce rozpočtu, která otevře políčko pro vlastní text */
export const OWN_BUDGET = 'vlastni';

const initialFormState: ContactFormState = {
  isLoading: false,
  isSuccess: false,
  isError: false,
  errorMessage: null,
};

export const useContactForm = () => {
  const [formData, setFormData] = useState<ContactFormData>(initialFormData);
  const [formState, setFormState] = useState<ContactFormState>(initialFormState);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));

      // chybová hláška i poděkování zmizí, jakmile člověk začne znovu psát
      setFormState((prev) => (prev.isError || prev.isSuccess ? initialFormState : prev));
    },
    []
  );

  /** Změna rozbalovacích výběrů a zaškrtávátka */
  const patch = useCallback((data: Partial<ContactFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setFormState((prev) => (prev.isError || prev.isSuccess ? initialFormState : prev));
  }, []);

  const setMessage = useCallback((message: string) => {
    setFormData((prev) => ({ ...prev, message }));
  }, []);

  /** Předvyplní kontaktní údaje (např. z ceníku), prázdná pole nechá být */
  const prefillContact = useCallback((data: { name?: string; email?: string; phone?: string }) => {
    setFormData((prev) => ({
      ...prev,
      name: prev.name || data.name || '',
      email: prev.email || data.email || '',
      phone: prev.phone || data.phone || '',
    }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData(initialFormData);
    setFormState(initialFormState);
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();

    // Client-side validation
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setFormState({
        isLoading: false,
        isSuccess: false,
        isError: true,
        errorMessage: 'Vyplňte prosím všechna povinná pole.',
      });
      return;
    }

    const fail = (errorMessage: string) =>
      setFormState({ isLoading: false, isSuccess: false, isError: true, errorMessage });

    if (!formData.services.length) return fail('Vyberte prosím, s čím vám můžeme pomoct.');
    if (formData.services.includes('jine') && !formData.serviceOther.trim())
      return fail('Napište prosím pár slov k možnosti „Jiné“.');
    if (!formData.budget) return fail('Vyberte prosím rozpočet (stačí i „Zatím nevím“).');
    if (formData.budget === OWN_BUDGET && !formData.budgetOther.trim())
      return fail('Napište prosím svůj rozpočet, nebo vyberte „Zatím nevím“.');

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setFormState({
        isLoading: false,
        isSuccess: false,
        isError: true,
        errorMessage: 'Zadejte prosím platnou e-mailovou adresu.',
      });
      return;
    }

    if (!formData.consent) return fail('Před odesláním prosím potvrďte zpracování osobních údajů.');

    setFormState({
      isLoading: true,
      isSuccess: false,
      isError: false,
      errorMessage: null,
    });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          company: formData.company,
          email: formData.email,
          phone: formData.phone,
          socials: formData.socials.filter((s) => s.value.trim()),
          services: formData.services,
          serviceOther: formData.services.includes('jine') ? formData.serviceOther : '',
          budget: formData.budget === OWN_BUDGET ? formData.budgetOther : formData.budget,
          message: formData.message,
          consent: formData.consent,
          _honeypot: formData._honeypot,
          attr: getAttribution(),
        }),
      });

      const data: ApiResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Nepodařilo se odeslat zprávu.');
      }

      setFormState({
        isLoading: false,
        isSuccess: true,
        isError: false,
        errorMessage: null,
      });
      setFormData(initialFormData);
    } catch (error) {
      let errorMessage = 'Došlo k neočekávané chybě.';

      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        errorMessage = 'Zkontrolujte své připojení k internetu.';
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      setFormState({
        isLoading: false,
        isSuccess: false,
        isError: true,
        errorMessage,
      });
    }
  }, [formData]);

  return {
    formData,
    formState,
    handleChange,
    handleSubmit,
    resetForm,
    setMessage,
    patch,
    prefillContact,
  };
};
