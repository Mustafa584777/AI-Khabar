import React from 'react';

export const SEOContentSection = () => {
  const websiteSchemaJsonLD = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Zeena Prompt',
    alternateName: 'Trending Copy Paste Photo Prompts',
    url: 'https://zeenaprompt.com',
    description:
      'Copy-paste AI photo editing prompts, multi-variation portrait hubs, and browser-native AI tools for Gemini, ChatGPT, and Midjourney.',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://zeenaprompt.com/?q={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const organizationSchemaJsonLD = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Zeena Prompt',
    url: 'https://zeenaprompt.com',
    logo: {
      '@type': 'ImageObject',
      url: 'https://zeenaprompt.com/logo.png',
    },
    sameAs: ['https://whatsapp.com/channel/0029VbDqL9i3AzNKsnn2pb2V'],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchemaJsonLD) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchemaJsonLD) }}
      />
    </>
  );
};
