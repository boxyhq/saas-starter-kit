/**
 * Mockatoo (https://mockatoo.globalunderdog.com) is a hosted mock of GitHub's
 * and Google's OAuth endpoints. Outside production, providers without a client
 * ID sign in through it, so a fresh clone and the e2e suite need no OAuth app.
 * MOCK_OAUTH=true forces it on, for the e2e suite which runs a production build.
 */
import type { OAuthUserConfig } from 'next-auth/providers/oauth';
import type { GithubProfile } from 'next-auth/providers/github';
import type { GoogleProfile } from 'next-auth/providers/google';
import type { Profile } from 'next-auth';

const origin = 'https://app.mockatoo.globalunderdog.com';

const api = `${origin}/github/api/v3`;

export function isMockOAuth(clientId: string | undefined): boolean {
  return (
    process.env.MOCK_OAUTH === 'true' ||
    (process.env.NODE_ENV !== 'production' && !clientId)
  );
}

export const mockGitHub = {
  clientId: 'mockatoo',
  clientSecret: 'mockatoo-secret',
  authorization: `${origin}/github/login/oauth/authorize`,
  token: `${origin}/github/login/oauth/access_token`,
  userinfo: {
    url: `${api}/user`,
    async request({ client, tokens }) {
      const profile = (await client.userinfo(
        tokens.access_token ?? ''
      )) as Profile;

      // next-auth's /user/emails fallback for a private email is hard-coded to api.github.com.
      if (!profile.email) {
        const res = await fetch(`${api}/user/emails`, {
          headers: {
            Authorization: `token ${tokens.access_token ?? ''}`,
          },
        });

        if (res.ok) {
          const emails = await res.json();
          const primary = emails.find((email) => email.primary);
          profile.email = (primary ?? emails[0])?.email;
        }
      }

      return profile;
    },
  },
} satisfies Partial<OAuthUserConfig<GithubProfile>>;

export const mockGoogle = {
  clientId: 'mockatoo',
  clientSecret: 'mockatoo-secret',
  wellKnown: `${origin}/google/.well-known/openid-configuration`,
} satisfies Partial<OAuthUserConfig<GoogleProfile>>;
