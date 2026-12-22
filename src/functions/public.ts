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
    return submitRegistration(data);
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
