import { LogtoConfig, UserScope } from '@logto/react';

export const logtoConfig: LogtoConfig = {
    endpoint: 'https://h7ipnk.logto.app',
    appId: '8x8vexvo9mnunlpi0j89v',
    scopes: [
        UserScope.Email,
        UserScope.Profile,
    ],
    resources: [import.meta.env.VITE_SUPABASE_URL || 'https://hptwbovlxogxuhyawddg.supabase.co'],
};
