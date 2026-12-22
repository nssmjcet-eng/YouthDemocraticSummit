import { registrationSchema } from '@/config/registration';
import { createServerFn } from '@tanstack/react-start';

export const getPublicData = createServerFn({ method: 'GET' }).handler(async () => {
  const { fetchPublicData } = await import('@/services/public');
  return fetchPublicData();
});

export const getPublication = createServerFn({ method: 'POST' }).handler(async () => {
  const { fetchPublication } = await import('@/services/public');
  return fetchPublication();
});

export const submitTeamApplication = createServerFn({ method: 'POST' })
  .validator(registrationSchema)
  .handler(async ({ data }) => {
    const { submitRegistration } = await import('@/services/public');
    const { getRequestHeader } = await import('@tanstack/react-start/server');
    const { isIP } = await import('node:net');
    const address = process.env['VERCEL'] === '1' ? getRequestHeader('x-vercel-forwarded-for') : undefined;
    try {
      return await submitRegistration(data, address && isIP(address) ? address : undefined);
    } catch (error) {
      // Return safe error categories even when production masks server exceptions.
      if (error instanceof Error) {
        if (error.message.startsWith('DUPLICATE:')) return { issue: 'DUPLICATE' } as const;
        if (error.message.startsWith('REGISTRATION_')) return { issue: 'REGISTRATION_CLOSED' } as const;
        if (error.message.startsWith('RATE_LIMITED:')) return { issue: 'RATE_LIMITED' } as const;
      }
      throw error;
    }
  });

export const uploadImage = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string; filename: string; contentType: string; base64: string; kind?: 'logo' | 'portrait' }) => data)
  .handler(async ({ data }) => {
    const { processImageUpload } = await import('@/services/public');
    return processImageUpload(data.idToken, data.filename, data.contentType, data.base64, data.kind);
  });

export const getPartyById = createServerFn({ method: 'GET' })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const { fetchPartyById } = await import('@/services/public');
    return fetchPartyById(data.id);
  });


export const getMyRegistrationStatus = createServerFn({ method: 'POST' })
  .validator((data: { idToken: string }) => data)
  .handler(async ({ data }) => {
    const { hasVerifiedRegistration } = await import('@/services/public');
    return hasVerifiedRegistration(data.idToken);
  });
