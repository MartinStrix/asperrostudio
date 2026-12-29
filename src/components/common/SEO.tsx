import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOProps {
  title: string;
  description: string;
  /** true = stránka nemá být ve vyhledávačích (např. 404) */
  noindex?: boolean;
}

// Google ukazuje zhruba 160 znaků – delší popis zkrátíme na celé slovo
const short = (t: string) =>
  t.length <= 160 ? t : `${t.slice(0, 158).replace(/[\s,;–—-]+\S*$/, '')}…`;

export const SEO = ({ title, description: fullDescription, noindex = false }: SEOProps) => {
  const location = useLocation();
  const description = short(fullDescription);
  // „AsperroStudio“ nepřidáváme dvakrát (hlavní stránka ho má už v názvu)
  const fullTitle = title.includes('AsperroStudio') ? title : `${title} | AsperroStudio`;
  const fullUrl = `https://www.asperrostudio.cz${location.pathname.replace(/(.)\/+$/, '$1')}`;

  useEffect(() => {
    document.title = fullTitle;

    const metaTags = [
      { name: 'description', content: description },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      { property: 'og:url', content: fullUrl },
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: description },
    ];

    metaTags.forEach(({ name, property, content }) => {
      const selector = name ? `meta[name="${name}"]` : `meta[property="${property}"]`;
      let element = document.querySelector(selector);

      if (!element) {
        element = document.createElement('meta');
        if (name) element.setAttribute('name', name);
        if (property) element.setAttribute('property', property);
        document.head.appendChild(element);
      }

      element.setAttribute('content', content);
    });

    const robots = document.querySelector('meta[name="robots"]');
    robots?.setAttribute('content', noindex ? 'noindex, follow' : 'index, follow');

    // kanonická adresa: Google ví, která verze stránky je ta hlavní (bez ?utm… apod.)
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (noindex) {
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = fullUrl;
    }

    return () => {
      document.title = 'AsperroStudio – videa, která prodávají';
    };
  }, [fullTitle, description, fullUrl, noindex]);

  return null;
};
