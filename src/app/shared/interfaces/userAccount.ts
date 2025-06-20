import { ProviderId } from '@angular/fire/auth';

export interface UserAccount {
  uid: string | null;
  displayName?: string | null;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phoneNumber?: string | null;
  photoURL?: string | null;
  providerId?: string;
  address?: Address;
  authMethods?: AuthMethod[];
  roles?: UserRole[];
  notificationPreferences?: NotificationPreference[];
  languagePreference?: string;
  themePreference?: string;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  isLoggedIn?: boolean;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export type AuthMethod =
  | { type: 'anonymous' }
  | { type: 'email'; email: string; password: string }
  | { type: 'mobile'; phoneNumber: string }
  | { type: 'google'; googleId: string }
  | { type: 'facebook'; facebookId: string }
  | { type: 'github'; githubId: string };

export type UserRole = 'admin' | 'user';

export type NotificationPreference = 'SMS' | 'email' | 'push';
