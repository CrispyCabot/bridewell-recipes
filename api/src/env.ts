function required(name: string): string {
  const value = process.env[name] ?? '';
  if (value === '') throw new Error(`${name} is not set`);
  return value;
}

const stripSlash = (url: string) => (url.endsWith('/') ? url.slice(0, -1) : url);

export const env = {
  tableName: () => required('TABLE_NAME'),
  photosBucket: () => required('PHOTOS_BUCKET'),
  webOrigin: () => stripSlash(required('WEB_ORIGIN')),
  apiOrigin: () => stripSlash(required('API_ORIGIN')),
  mailDomain: () => process.env.MAIL_DOMAIN ?? '',
  bookExportFunction: () => process.env.BOOK_EXPORT_FUNCTION ?? '',
  photosBaseUrl: () => stripSlash(process.env.PHOTOS_BASE_URL ?? required('WEB_ORIGIN')),
  siteId: () => process.env.SITE_ID ?? 'bridewell-recipes',
  siteName: () => process.env.SITE_NAME ?? 'Bridewell Family Recipes',
  familyName: () => process.env.FAMILY_NAME ?? 'Bridewell',
  firebaseSecretArn: () => process.env.FIREBASE_SERVICE_ACCOUNT_SECRET_ARN ?? '',
};
